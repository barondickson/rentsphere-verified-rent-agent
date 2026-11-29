import {
  AccountAddress, CcdAmount, DataBlob, SequenceNumber, TransactionExpiry, buildAccountSigner, parseWallet, type AccountSigner,
} from '@concordium/web-sdk';
import { Transaction } from '@concordium/web-sdk/transactions';

/**
 * Fee-free rent payment (x402 v2 "exact" on Concordium, sponsored transaction, Protocol 10).
 *
 * The tenant SIGNS ONLY, as sender. The sponsor slot is left for the Concordium x402 facilitator
 * (extra.feePayer), which adds its signature, submits and pays the network fee.
 *
 * Why the key file: no Concordium wallet offers "sign without sending" today (Browser Wallet only has
 * sponsor-first sendSponsoredTransaction; WalletConnect only sign_and_send). So, TESTNET ONLY, the tenant
 * can load their own wallet key export in this tab. It is parsed in memory, never uploaded, never stored.
 */
export interface X402Requirements {
  scheme: string;
  network: string;
  amount: string;
  asset?: string;
  payTo: string;
  maxTimeoutSeconds: number;
  resource?: string;
  description?: string;
  mimeType?: string;
  extra: { feePayer: string; memoCborHex: string; [k: string]: unknown };
}

export const WALLET_PROXY = 'https://wallet-proxy.testnet.concordium.com';

const hexToBuffer = (hex: string) => {
  if (!/^([0-9a-f]{2})*$/i.test(hex)) throw new Error('memoCborHex is not hex');
  return Uint8Array.from((hex.match(/../g) ?? []).map((h) => parseInt(h, 16))).buffer;
};
const jsonSafe = (_k: string, v: unknown) =>
  typeof v === 'bigint' ? (v > BigInt(Number.MAX_SAFE_INTEGER) ? v.toString() : Number(v)) : v;

/** Reads a Concordium wallet key export (JSON text). Refuses anything that is not a testnet export. */
export const NOT_A_KEY_EXPORT = "That file isn't a Concordium wallet key export. In the Concordium Wallet, export your testnet account key and pick that file.";

export function loadTestnetSigner(exportJson: string): { address: string; signer: AccountSigner } {
  let wallet;
  try { wallet = parseWallet(exportJson); } catch { throw new Error(NOT_A_KEY_EXPORT); }
  if (wallet.environment !== 'testnet') throw new Error(`This key export is for "${wallet.environment}". Only TESTNET exports are accepted here.`);
  return { address: wallet.value.address, signer: buildAccountSigner(wallet) };
}

/** Next account nonce from the testnet wallet-proxy (CORS open). Always fetched fresh, right before signing. */
export async function fetchNextNonce(address: string, fetchImpl: typeof fetch = fetch): Promise<bigint> {
  const res = await fetchImpl(`${WALLET_PROXY}/v0/accNonce/${address}`);
  if (!res.ok) throw new Error(`Could not read your account nonce (HTTP ${res.status})`);
  const body = (await res.json()) as { nonce: number | string };
  return BigInt(body.nonce);
}

/** Builds and sender-signs the sponsored TransferWithMemo; returns the x402 v2 PaymentPayload. */
export async function buildSponsoredRentPayment(
  requirements: X402Requirements,
  tenant: { address: string; signer: AccountSigner },
  nonce: bigint,
  now = new Date(),
) {
  if (!requirements.extra?.feePayer) throw new Error('Payment terms have no fee payer (facilitator not configured)');
  if (typeof requirements.extra.memoCborHex !== 'string') throw new Error('Payment terms have no memo');
  const expiry = Math.floor(now.getTime() / 1000) + requirements.maxTimeoutSeconds - 5;
  const signable = Transaction.transfer(
    { toAddress: AccountAddress.fromBase58(requirements.payTo), amount: CcdAmount.fromMicroCcd(BigInt(requirements.amount)) },
    new DataBlob(hexToBuffer(requirements.extra.memoCborHex)),
  )
    .addMetadata({ sender: AccountAddress.fromBase58(tenant.address), nonce: SequenceNumber.create(nonce), expiry: TransactionExpiry.fromEpochSeconds(expiry) })
    .addSponsor(AccountAddress.fromBase58(requirements.extra.feePayer))
    .build();
  const signed = await Transaction.sign(signable, tenant.signer);
  const signedTransaction = JSON.parse(JSON.stringify(Transaction.toJSON(signed), jsonSafe));
  return {
    x402Version: 2 as const,
    resource: requirements.resource ? { url: requirements.resource, description: requirements.description, mimeType: requirements.mimeType } : undefined,
    accepted: requirements,
    payload: { signedTransaction, sender: tenant.address },
  };
}

/** base64(JSON) for the PAYMENT-SIGNATURE header (ASCII-safe: the payload is plain JSON). */
export const encodePaymentHeader = (p: unknown) => btoa(JSON.stringify(p));

/** Plain-words help for facilitator errors the tenant can act on. */
export function explainFacilitatorError(reason: string): string {
  if (/previously_failed/i.test(reason)) {
    return `${reason}. The facilitator remembers a failed settlement for this account nonce and will not retry it. `
      + 'Your nonce moves on only after another transaction from your account lands (for example the "Pay with Concordium Wallet" option). Then try again.';
  }
  if (/nonce/i.test(reason)) return `${reason}. Reload the page and pay again: a fresh nonce is read right before signing.`;
  if (/insufficient|balance|funds/i.test(reason)) return `${reason}. You need the rent amount in test CCD (the fee is paid by the facilitator).`;
  return reason;
}

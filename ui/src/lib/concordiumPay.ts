import { detectConcordiumProvider, type WalletApi } from '@concordium/browser-wallet-api-helpers';
import { AccountAddress, AccountTransactionType, CcdAmount, DataBlob } from '@concordium/web-sdk';
import {
  buildSponsoredRentPayment, encodePaymentHeader, explainFacilitatorError, fetchNextNonce, loadTestnetSigner, type X402Requirements,
} from './sponsoredPayment';

/** Concordium testnet genesis hash; the wallet must be on this chain. */
export const TESTNET_GENESIS = '4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796';
export const EXPLORER_TX = 'https://ccdexplorer.io/testnet/transaction/';
const API = (import.meta.env?.VITE_RENT_API as string | undefined) ?? '/api';

export interface WalletTransaction {
  accountAddress: string;
  type: 'TransferWithMemo';
  payload: { amount: string; toAddress: string; memoCborHex: string };
}
export interface RentRequirements {
  maxAmountRequired: string;
  payTo: string;
  resource: string;
  description: string;
  extra: { requestId: string; tenantAccount: string; flat: string; period: string; memo: string; expiresAt: string };
}
export interface PaymentTerms {
  x402Version: number;
  legacy: RentRequirements;
  walletTransaction: WalletTransaction;
  accepts: X402Requirements[];
  reasons?: string[];
}
export interface RentReceipt {
  receiptId: string; requestId: string; txHash: string; tenantAccount: string; landlordAccount: string;
  amount: string; flat: string; period: string; memo: string; paidAt: string; explorerUrl: string; auditEntryHash: string; settledBy?: string; feePayer?: string;
}

let provider: WalletApi | undefined;

/** Error text the Concordium Wallet returns when the site is not allowed for the account, or when the wallet is locked. */
const NOT_WHITELISTED = /not whitelisted|not allowlisted/i;

/** Plain message for the wallet's "Site is not whitelisted" rejection. */
export function explainWalletRejection(message: string, account?: string): string {
  if (!NOT_WHITELISTED.test(message)) return message;
  return `Your Concordium Wallet blocked this request ("Site is not whitelisted"). This happens when the wallet has locked itself `
    + `or this site is not connected to ${account ? `account ${account.slice(0, 6)}…${account.slice(-6)}` : 'your account'}. `
    + 'Open the wallet and unlock it, then check Accounts, Connected sites: this site must be listed for that account. '
    + 'Then click Pay again and approve the wallet popups.';
}

async function getProvider(): Promise<WalletApi> {
  if (provider) return provider;
  provider = await detectConcordiumProvider(3000).catch(() => {
    throw new Error('Concordium Browser Wallet not found. Install it (Chrome Web Store: "Concordium Wallet"), switch it to Testnet, then reload.');
  });
  return provider;
}

/**
 * Asks the wallet for the accounts this site may use. Opens the wallet popup when the wallet is locked or the site is not
 * connected yet (the user unlocks and approves); returns at once when the site is already allowed.
 */
async function requestAllowedAccounts(p: WalletApi): Promise<string[]> {
  try {
    return (await p.requestAccounts()) ?? [];
  } catch (e) {
    const msg = (e as Error)?.message ?? String(e);
    if (/rejected/i.test(msg)) throw new Error('You declined the connection in the wallet. Click Connect again and approve this site in the wallet popup.');
    throw new Error(explainWalletRejection(msg));
  }
}

export async function connectWallet(): Promise<{ account: string; chainOk: boolean; chain?: string }> {
  const p = await getProvider();
  const accounts = await requestAllowedAccounts(p);
  const selected = await p.getMostRecentlySelectedAccount().catch(() => undefined);
  const account = selected && accounts.includes(selected) ? selected : accounts[0];
  if (!account) throw new Error('No account was shared by the wallet. Approve this site for your testnet account in the wallet popup.');
  const chain = await p.getSelectedChain();
  return { account, chain, chainOk: chain === TESTNET_GENESIS };
}

export function onWalletChange(cb: (account?: string) => void) {
  provider?.on('accountChanged', (a: string) => cb(a));
  provider?.on('accountDisconnected', () => cb(undefined));
}

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  return body as T;
}

export async function createRentRequest(input: { tenant: string; landlord: string; ccd: number; flat: string; period: string }) {
  const res = await fetch(`${API}/rent`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
  const body = await json<{ ok?: boolean; request?: { requirements: RentRequirements }; token?: string; reasons?: string[]; error?: string }>(res);
  if (!res.ok || !body.request) throw new Error(body.reasons?.join('; ') ?? body.error ?? `HTTP ${res.status}`);
  return { requestId: body.request.requirements.extra.requestId, token: body.token };
}

const rentUrl = (id: string, token?: string) => `${API}/rent/${id}${token ? `?t=${encodeURIComponent(token)}` : ''}`;

/** GET the x402 endpoint: 402 + payment terms (or 200 if already paid). */
export async function getPaymentTerms(id: string, token?: string): Promise<{ terms?: PaymentTerms; receipt?: RentReceipt }> {
  const res = await fetch(rentUrl(id, token));
  if (res.status === 200) return { receipt: (await json<{ receipt: RentReceipt }>(res)).receipt };
  if (res.status !== 402) throw new Error((await json<{ error?: string }>(res)).error ?? `HTTP ${res.status}`);
  return { terms: await json<PaymentTerms>(res) };
}

const hexToBuffer = (hex: string) => Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16))).buffer;

/** Opens the wallet popup: the tenant reviews and signs the TransferWithMemo; the wallet submits it. */
export async function payWithWallet(tx: WalletTransaction): Promise<string> {
  const p = await getProvider();
  // The wallet only signs for accounts that have approved this site, and it answers "Site is not whitelisted" (without
  // asking to unlock) when it has locked itself since Connect. Re-check first: this opens the wallet to unlock/approve if needed.
  const allowed = await requestAllowedAccounts(p);
  if (!allowed.includes(tx.accountAddress)) {
    throw new Error(`The account on this rent request (${tx.accountAddress.slice(0, 6)}…${tx.accountAddress.slice(-6)}) is not connected to this site in your wallet. `
      + 'In the wallet open Accounts, Connected sites and allow this site for that account (or get new payment terms with the connected account), then click Pay again.');
  }
  try {
    return await p.sendTransaction(AccountAddress.fromBase58(tx.accountAddress), AccountTransactionType.TransferWithMemo, {
      amount: CcdAmount.fromMicroCcd(BigInt(tx.payload.amount)),
      toAddress: AccountAddress.fromBase58(tx.payload.toAddress),
      memo: new DataBlob(hexToBuffer(tx.payload.memoCborHex)),
    });
  } catch (e) {
    throw new Error(explainWalletRejection((e as Error)?.message ?? String(e), tx.accountAddress));
  }
}

/** Sends the payment proof (X-PAYMENT) until the agent sees the transfer finalized and issues the receipt. */
export async function submitPaymentProof(id: string, token: string | undefined, txHash: string, payer: string, onStatus: (s: string) => void, email?: string): Promise<{ receipt: RentReceipt; email?: { sent: boolean; reason?: string } }> {
  const xPayment = btoa(JSON.stringify({ x402Version: 1, scheme: 'exact', network: 'concordium:testnet', payload: { requestId: id, txHash, payer } }));
  const headers: Record<string, string> = { 'x-payment': xPayment };
  if (email?.trim()) headers['x-receipt-email'] = email.trim();
  for (let i = 0; i < 40; i++) {
    const res = await fetch(rentUrl(id, token), { headers });
    const body = await json<{ receipt?: RentReceipt; email?: { sent: boolean; reason?: string }; reasons?: string[]; error?: string }>(res);
    if (res.status === 200 && body.receipt) return { receipt: body.receipt, email: body.email };
    const reasons = body.reasons ?? [body.error ?? `HTTP ${res.status}`];
    const pending = reasons.length === 1 && /not finalized|absent|received|committed/.test(reasons[0]);
    if (!pending) throw new Error(reasons.join('; '));
    onStatus(reasons[0]);
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error('Timed out waiting for finalization. Your transfer may still finalize; reopen this page to check.');
}

/**
 * Fee-free payment (testnet): signs the sponsored transfer in THIS TAB with the tenant's own testnet key export,
 * then sends it as PAYMENT-SIGNATURE. The Rent Agent checks it and the Concordium x402 facilitator co-signs as
 * sponsor, submits it and pays the network fee. The key text is only held in memory for this call.
 */
export async function paySponsored(id: string, token: string | undefined, terms: PaymentTerms, keyExportJson: string, onStatus: (s: string) => void, email?: string): Promise<{ receipt: RentReceipt; email?: { sent: boolean; reason?: string } }> {
  const requirements = terms.accepts?.[0];
  if (terms.x402Version !== 2 || !requirements?.extra?.feePayer) throw new Error('Fee-free payment is not available: the Rent Agent has no x402 facilitator configured.');
  const tenant = loadTestnetSigner(keyExportJson);
  if (tenant.address !== terms.legacy.extra.tenantAccount) {
    throw new Error(`This key export is for ${tenant.address}, but the rent request is from ${terms.legacy.extra.tenantAccount}.`);
  }
  onStatus('Reading your account nonce…');
  const nonce = await fetchNextNonce(tenant.address);
  onStatus('Signing in this browser (sender only; the facilitator adds the sponsor signature)…');
  const payment = await buildSponsoredRentPayment(requirements, tenant, nonce);
  onStatus('Facilitator is verifying, co-signing and settling on Concordium testnet…');
  const headers: Record<string, string> = { 'payment-signature': encodePaymentHeader(payment) };
  if (email?.trim()) headers['x-receipt-email'] = email.trim();
  const res = await fetch(rentUrl(id, token), { headers });
  const body = await json<{ receipt?: RentReceipt; email?: { sent: boolean; reason?: string }; reasons?: string[]; error?: string }>(res);
  if (res.status === 200 && body.receipt) return { receipt: body.receipt, email: body.email };
  throw new Error((body.reasons ?? [body.error ?? `HTTP ${res.status}`]).map(explainFacilitatorError).join(' '));
}

export async function health(): Promise<{ ok: boolean; x402Facilitator: boolean; feePayer: string | null; receiptEmail?: boolean } | undefined> {
  try { const r = await fetch(`${API}/health`); return r.ok ? await r.json() : undefined; } catch { return undefined; }
}

/** Recovers a receipt for an already-finalized RentSphere transfer (no new payment). Optional email. */
export async function recoverPayment(txHash: string, email?: string): Promise<{ receipt: RentReceipt; email?: { sent: boolean; reason?: string } }> {
  const res = await fetch(`${API}/receipt/verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ txHash: txHash.trim(), email: email?.trim() || undefined }),
  });
  const body = await json<{ receipt?: RentReceipt; email?: { sent: boolean; reason?: string }; reasons?: string[]; error?: string }>(res);
  if (!res.ok || !body.receipt) throw new Error(body.reasons?.join('; ') ?? body.error ?? `HTTP ${res.status}`);
  return { receipt: body.receipt, email: body.email };
}

export interface ReceivedPayment { txHash: string; payer: string; amount: string; memo: string; requestId: string; flat: string; period: string; paidAt: string; explorerUrl: string }
export interface ReceivedPayments { landlord: string; payments: ReceivedPayment[]; totalMicroCcd: string; scanned: number }

/** Public chain data only: finalized rent payments received by a landlord testnet account. */
export async function listReceived(account: string): Promise<ReceivedPayments> {
  const res = await fetch(`${API}/landlord/${encodeURIComponent(account.trim())}/payments`);
  const body = await json<ReceivedPayments & { error?: string }>(res);
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body;
}

import { AccountAddress, CcdAmount, DataBlob, SequenceNumber, TransactionExpiry, type AccountSigner } from '@concordium/web-sdk';
import { Transaction } from '@concordium/web-sdk/transactions';
import type { SignedTransactionJson, X402PaymentPayload, X402Requirements } from './facilitator.js';

const jsonSafe = (_k: string, v: unknown) =>
    typeof v === 'bigint' ? (v > BigInt(Number.MAX_SAFE_INTEGER) ? v.toString() : Number(v)) : v;

/**
 * TENANT SIDE. Builds and sender-signs the sponsored rent transfer and returns the x402 PaymentPayload.
 * Runs where the tenant's key is (their wallet, or a testnet demo tenant). The Rent Agent never calls this
 * with a key of its own. `nonce` is the tenant's next account nonce (wallet-proxy /v0/accNonce).
 */
export async function buildTenantRentPayment(
    requirements: X402Requirements,
    tenant: { address: string; signer: AccountSigner },
    nonce: bigint | number,
    now = new Date(),
): Promise<X402PaymentPayload> {
    const memoHex = requirements.extra.memoCborHex;
    if (typeof memoHex !== 'string') throw new Error('requirements.extra.memoCborHex missing');
    const expiry = Math.floor(now.getTime() / 1000) + requirements.maxTimeoutSeconds - 5;
    const signable = Transaction.transfer(
        { toAddress: AccountAddress.fromBase58(requirements.payTo), amount: CcdAmount.fromMicroCcd(BigInt(requirements.amount)) },
        new DataBlob(Uint8Array.from(Buffer.from(memoHex, 'hex')).buffer),
    )
        .addMetadata({ sender: AccountAddress.fromBase58(tenant.address), nonce: SequenceNumber.create(BigInt(nonce)), expiry: TransactionExpiry.fromEpochSeconds(expiry) })
        .addSponsor(AccountAddress.fromBase58(requirements.extra.feePayer))
        .build();
    const signed = await Transaction.sign(signable, tenant.signer);
    const signedTransaction = JSON.parse(JSON.stringify(Transaction.toJSON(signed), jsonSafe)) as SignedTransactionJson;
    return {
        x402Version: 2,
        resource: requirements.resource ? { url: requirements.resource, description: requirements.description, mimeType: requirements.mimeType } : undefined,
        accepted: requirements,
        payload: { signedTransaction, sender: tenant.address },
    };
}

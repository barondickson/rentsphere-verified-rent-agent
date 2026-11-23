import { AccountAddress, CcdAmount, DataBlob, SequenceNumber, TransactionExpiry, type AccountSigner } from '@concordium/web-sdk';
import { Transaction } from '@concordium/web-sdk/transactions';
import { decodeMemo } from './memo.js';
import type { SignedTransactionJson, X402PaymentPayload, X402Requirements } from './facilitator.js';
import type { RentPaymentRequest } from './types.js';

/**
 * x402 v2 `exact` on Concordium, applied to rent:
 *   the tenant signs a SPONSORED TransferWithMemo (account transaction v1) of exactly the rent
 *   to the landlord, naming the facilitator as sponsor (fee payer). The agent checks it, the
 *   hosted facilitator verifies it, co-signs as sponsor, submits and waits for finality.
 *   The tenant pays no CCD fee; the agent still holds no key.
 */

/** Builds the `accepts[]` entry for a rent request. The rent memo travels in `extra`. */
export function rentX402Requirements(req: RentPaymentRequest, feePayer: string, network: string, maxTimeoutSeconds: number): X402Requirements {
    const r = req.requirements;
    return {
        scheme: 'exact',
        network,
        amount: r.maxAmountRequired,
        asset: 'CCD',
        payTo: r.payTo,
        maxTimeoutSeconds,
        resource: r.resource,
        description: r.description,
        mimeType: 'application/json',
        extra: {
            feePayer,
            requestId: r.extra.requestId,
            tenantAccount: r.extra.tenantAccount,
            memo: r.extra.memo,
            memoCborHex: req.walletTransaction.payload.memoCborHex,
            flat: r.extra.flat,
            period: r.extra.period,
            expiresAt: r.extra.expiresAt,
        },
    };
}

/** In the v1 transaction JSON the memo is hex of a 2-byte big-endian length + bytes. Returns the decoded text. */
export function decodeTxJsonMemo(hex: string | undefined): string | null {
    if (!hex) return null;
    const b = Buffer.from(hex, 'hex');
    const body = b.length >= 2 && b.readUInt16BE(0) === b.length - 2 ? b.subarray(2) : b;
    return decodeMemo(body.toString('hex'));
}

/**
 * RentSphere's own checks on the tenant's partially-signed transaction, before we spend a facilitator
 * call. The facilitator checks signature, nonce, balance, amount, payee and sponsor; it does NOT check our
 * memo or that the sender is the tenant on the request, so we do.
 */
export function checkSignedRentTransfer(tx: SignedTransactionJson | undefined, req: RentPaymentRequest, feePayer: string, now = new Date()): string[] {
    const r = req.requirements;
    const reasons: string[] = [];
    if (!tx || typeof tx !== 'object' || !tx.header || !tx.payload) return ['payload.signedTransaction is missing'];
    if (tx.version !== 1) reasons.push('transaction must be a v1 sponsored transaction');
    if (tx.header.sender !== r.extra.tenantAccount) reasons.push('sender is not the tenant on the request');
    if (tx.header.sponsor?.account !== feePayer) reasons.push('sponsor is not the facilitator fee payer');
    if (tx.payload.type !== 'transferWithMemo') reasons.push('rent must be a transferWithMemo (memo binds it to the request)');
    if (tx.payload.toAddress !== r.payTo) reasons.push('recipient is not the landlord on the request');
    if (tx.payload.amount !== r.maxAmountRequired) reasons.push('amount is not exactly the rent requested');
    if (tx.payload.type === 'transferWithMemo' && decodeTxJsonMemo(tx.payload.memo) !== r.extra.memo) reasons.push('memo does not match the request reference');
    if (!tx.signatures?.sender || Object.keys(tx.signatures.sender).length === 0) reasons.push('tenant signature is missing');
    if (new Date(r.extra.expiresAt) < now) reasons.push('rent request has expired');
    return reasons;
}

/** Encodes / decodes the x402 payment header (base64 JSON), used for both PAYMENT-SIGNATURE and X-PAYMENT. */
export const encodePaymentHeader = (p: unknown) => Buffer.from(JSON.stringify(p)).toString('base64');
export function decodePaymentHeader(h: string): unknown {
    return JSON.parse(Buffer.from(h, 'base64').toString('utf8'));
}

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

import { decodeMemoField } from './memo.js';
import type { RentPaymentRequest, VerificationResult } from './types.js';
import type { AccountTransaction, SubmissionStatus } from '../walletProxy.js';

export interface ChainReader {
    submissionStatus(txHash: string): Promise<SubmissionStatus>;
    findAccountTransaction(address: string, txHash: string): Promise<AccountTransaction | undefined>;
    /** Optional: next account nonce. Used to refuse stale sponsored transactions before /settle ('previously_failed'). */
    nextNonce?(address: string): Promise<{ nonce: number | string }>;
}

/**
 * Checks that txHash is a FINALIZED, successful CCD transfer from the tenant to the landlord
 * for at least the requested amount, carrying our memo. This is what an x402 facilitator's
 * /verify step does; we do it ourselves over the wallet-proxy until we have Concordium's
 * hosted facilitator key.
 */
export async function verifyRentPayment(req: RentPaymentRequest, txHash: string, chain: ChainReader): Promise<VerificationResult> {
    const reasons: string[] = [];
    if (!/^[0-9a-f]{64}$/.test(txHash)) return { ok: false, reasons: ['txHash must be 64 hex characters'], txHash };
    const r = req.requirements;

    const st = await chain.submissionStatus(txHash);
    if (st.status !== 'finalized') {
        return { ok: false, reasons: [`transaction is ${st.status}, not finalized yet`], txHash, status: st.status };
    }
    if (st.outcome !== 'success') reasons.push(`transaction outcome is ${st.outcome}`);
    if (st.sender !== r.extra.tenantAccount) reasons.push('sender is not the tenant on the request');
    if (st.to !== r.payTo) reasons.push('recipient is not the landlord on the request');
    if (!st.amount || BigInt(st.amount) < BigInt(r.maxAmountRequired)) reasons.push('amount is less than the rent requested');

    // /v0/accTransactions omits the memo (and even reports type "transfer"). The memo is on
    // /v0/submissionStatus as CBOR hex. Fall back to history if a given chain reader puts it there.
    const tx = await chain.findAccountTransaction(r.extra.tenantAccount, txHash);
    const memo = decodeMemoField(st.memo) ?? decodeMemoField(tx?.details.memo);
    if (!tx && st.memo == null) reasons.push('transaction not found in the tenant account history');
    else if (memo !== r.extra.memo) reasons.push('memo does not match the request reference');

    return {
        ok: reasons.length === 0,
        reasons,
        txHash,
        status: st.status,
        observed: { sender: st.sender, to: st.to, amount: st.amount, memo, blockHash: st.blockHashes?.[0] },
    };
}

import { decodeMemoField, parseRentMemo } from './memo.js';
import { EXPLORER_TX } from './flow.js';
import type { SubmissionStatus } from '../walletProxy.js';

export const ACCOUNT_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{50}$/;

/** Read-only chain access for the landlord view. Public chain data only. */
export interface ReceivedReader {
    accountTransactions(address: string, limit: number): Promise<Array<{
        transactionHash: string; blockTime: number;
        details: { type: string; outcome: string; transferSource?: string; transferDestination?: string; transferAmount?: string };
    }>>;
    submissionStatus(txHash: string): Promise<SubmissionStatus>;
}

export interface ReceivedPayment {
    txHash: string; payer: string; amount: string; memo: string; requestId: string; flat: string; period: string;
    paidAt: string; explorerUrl: string;
}

/**
 * Lists finalized, successful incoming CCD transfers to `landlord` whose memo is a RentSphere rent memo
 * (`RentSphere rent <flat> <period> ref <requestId>`). Everything comes from the public chain via the wallet-proxy;
 * nothing is read from RentSphere's own store, so it works on stateless hosting. Account history omits memos, so each
 * incoming transfer is checked with submissionStatus (bounded by `scan`).
 */
export async function listReceivedPayments(chain: ReceivedReader, landlord: string, opts: { limit?: number; scan?: number } = {}) {
    if (!ACCOUNT_ADDRESS.test(landlord)) throw new Error('landlord is not a Concordium account address');
    const limit = Math.min(Math.max(opts.limit ?? 20, 1), 50);
    const scan = Math.min(Math.max(opts.scan ?? 40, 1), 100);
    const history = await chain.accountTransactions(landlord, 100);
    const incoming = history
        .filter((t) => t.details.transferDestination === landlord && t.details.outcome === 'success' && /^transfer/i.test(t.details.type) && t.details.transferAmount)
        .slice(0, scan);
    const out: Array<ReceivedPayment | undefined> = new Array(incoming.length);
    let next = 0;
    const worker = async () => {
        while (next < incoming.length) {
            const i = next++;
            const t = incoming[i];
            try {
                const st = await chain.submissionStatus(t.transactionHash);
                if (st.status !== 'finalized' || st.outcome !== 'success' || st.to !== landlord) continue;
                const memo = decodeMemoField(st.memo);
                const ref = parseRentMemo(memo);
                if (!ref || !memo) continue;
                out[i] = {
                    txHash: t.transactionHash, payer: st.sender ?? t.details.transferSource ?? '', amount: st.amount ?? t.details.transferAmount!,
                    memo, requestId: ref.requestId, flat: ref.flat, period: ref.period,
                    paidAt: new Date(t.blockTime * 1000).toISOString(), explorerUrl: `${EXPLORER_TX}${t.transactionHash}`,
                };
            } catch { /* one unreadable transaction must not hide the others */ }
        }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    const payments = out.filter((p): p is ReceivedPayment => Boolean(p)).slice(0, limit);
    const total = payments.reduce((s, p) => s + BigInt(p.amount), 0n);
    return { landlord, payments, totalMicroCcd: total.toString(), scanned: incoming.length };
}

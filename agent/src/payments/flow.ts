import crypto from 'node:crypto';
import { AuditLog } from './audit.js';
import { checkLimits, type RentLimits } from './limits.js';
import { buildRentPaymentRequest, type NewRentRequest } from './request.js';
import { decodeMemoField, parseRentMemo } from './memo.js';
import { RentStore } from './store.js';
import { verifyRentPayment, type ChainReader } from './verify.js';
import type { RentPaymentRequest, RentReceipt, VerificationResult } from './types.js';
import type { Facilitator, X402PaymentPayload, X402Requirements } from './facilitator.js';
import { checkSignedRentTransfer, rentX402Requirements } from './x402.js';

/** Hosted x402 facilitator settings. Present only when CONCORDIUM_X402_FACILITATOR_KEY is configured. */
export interface X402Settings { facilitator: Facilitator; network: string; maxTimeoutSeconds: number }

export const EXPLORER_TX = 'https://ccdexplorer.io/testnet/transaction/';

/** Minimal shape of the hosted MCP check_badge verdict that we rely on. */
export interface BadgeVerdict {
    badge_valid: boolean;
    issues?: unknown[];
    on_chain?: { owner_account?: string; status?: string };
    checks?: { status_active?: boolean; hash_matches_on_chain?: boolean };
}
export interface BadgeChecker { checkBadge(id: string): Promise<BadgeVerdict> }

export class RentFlow {
    constructor(
        private readonly store: RentStore,
        private readonly audit: AuditLog,
        private readonly limits: RentLimits,
        private readonly chain: ChainReader,
        private readonly badges?: BadgeChecker,
        readonly x402?: X402Settings,
    ) {}

    /** x402 v2 `accepts[]` entry for a stored request, with the facilitator's current fee payer. */
    async x402Requirements(requestId: string): Promise<X402Requirements> {
        if (!this.x402) throw new Error('x402 facilitator is not configured');
        const req = this.store.getRequest(requestId);
        if (!req) throw new Error(`unknown request ${requestId}`);
        const feePayer = await this.x402.facilitator.feePayer(this.x402.network);
        return rentX402Requirements(req, feePayer, this.x402.network, this.x402.maxTimeoutSeconds);
    }

    /**
     * Step 3 (x402 v2): the tenant sent a sponsored, sender-signed transfer. We check it against the
     * request, the hosted facilitator verifies it, then settles it (co-signs as sponsor, submits, waits
     * for finality). Receipt + audit as in `settle`.
     */
    async settleX402(requestId: string, payment: X402PaymentPayload, now = new Date()): Promise<{ verification: VerificationResult; receipt?: RentReceipt }> {
        if (!this.x402) throw new Error('x402 facilitator is not configured');
        const req = this.store.getRequest(requestId);
        if (!req) throw new Error(`unknown request ${requestId}`);
        const tenant = req.requirements.extra.tenantAccount;
        const existing = this.store.getReceipt(requestId);
        if (existing) return { verification: { ok: false, reasons: ['request already paid'], txHash: existing.txHash }, receipt: existing };

        const requirements = await this.x402Requirements(requestId);
        const fail = (reasons: string[], details: Record<string, unknown> = {}) => {
            this.audit.append('payment_rejected', tenant, { via: 'x402-facilitator', reasons, ...details }, requestId);
            return { verification: { ok: false, reasons, txHash: '' } };
        };
        if (payment?.x402Version !== 2) return fail(['x402Version must be 2']);
        const local = checkSignedRentTransfer(payment.payload?.signedTransaction, req, requirements.extra.feePayer, now);
        if (local.length) return fail(local);

        // Nonce guard: the facilitator remembers a failed settlement per sender + nonce ('previously_failed') and
        // never retries it. A stale nonce is certain to fail, so refuse it here, before any /verify or /settle.
        if (this.chain.nextNonce) {
            const next = BigInt((await this.chain.nextNonce(tenant)).nonce);
            const got = BigInt(payment.payload.signedTransaction.header.nonce);
            if (got !== next) return fail([`stale nonce: transaction uses nonce ${got}, the tenant account's next nonce is ${next}; sign again`]);
        }

        // Always send OUR requirements (not the client's copy in `accepted`) to the facilitator.
        const body: X402PaymentPayload = { ...payment, accepted: requirements };
        const v = await this.x402.facilitator.verify(body, requirements);
        this.audit.append('facilitator_verify', tenant, { isValid: v.isValid, invalidReason: v.invalidReason ?? null, payer: v.payer ?? null }, requestId);
        if (!v.isValid) return fail([`facilitator verify: ${v.invalidReason ?? 'invalid'}`]);

        const st = await this.x402.facilitator.settle(body, requirements);
        if (!st.success || !/^[0-9a-f]{64}$/.test(st.transaction ?? '')) {
            return fail([`facilitator settle: ${st.errorReason ?? 'failed'}`], { transaction: st.transaction || null });
        }
        const txHash = st.transaction;
        const verified = this.audit.append('payment_verified', tenant, {
            via: 'x402-facilitator', txHash, network: st.network, payer: st.payer ?? tenant, feePayer: requirements.extra.feePayer,
            late: new Date(req.requirements.extra.expiresAt) < now,
        }, requestId);
        const receipt: RentReceipt = {
            receiptId: `rcpt_${crypto.randomBytes(6).toString('hex')}`,
            requestId,
            txHash,
            tenantAccount: tenant,
            landlordAccount: req.requirements.payTo,
            amount: req.requirements.maxAmountRequired,
            flat: req.requirements.extra.flat,
            period: req.requirements.extra.period,
            memo: req.requirements.extra.memo,
            paidAt: now.toISOString(),
            explorerUrl: `${EXPLORER_TX}${txHash}`,
            auditEntryHash: verified.hash,
            settledBy: 'facilitator',
            feePayer: requirements.extra.feePayer,
        };
        this.store.saveReceipt(receipt);
        this.store.saveRequest({ ...req, status: 'paid' });
        this.audit.append('receipt_issued', tenant, { receiptId: receipt.receiptId, txHash, explorerUrl: receipt.explorerUrl }, requestId);
        return { verification: { ok: true, reasons: [], txHash, status: 'finalized' }, receipt };
    }

    /**
     * Recover a receipt for an already-finalized rent transfer when the original request state is gone
     * (page reload, stateless hosting). Everything comes from the chain: sender, landlord and amount are
     * the on-chain values, the memo must be a RentSphere rent memo, and the landlord/amount must pass the
     * same RentSphere limits as a new request. Nothing caller-supplied ends up on the receipt.
     */
    async recoverFromChain(txHash: string, now = new Date()): Promise<{ verification: VerificationResult; receipt?: RentReceipt }> {
        if (!/^[0-9a-f]{64}$/.test(txHash)) return { verification: { ok: false, reasons: ['txHash must be 64 hex characters'], txHash } };
        const known = this.store.findReceiptByTxHash(txHash);
        if (known) return { verification: { ok: true, reasons: [], txHash, status: 'finalized' }, receipt: known };

        const st = await this.chain.submissionStatus(txHash);
        if (st.status !== 'finalized') return { verification: { ok: false, reasons: [`transaction is ${st.status}, not finalized yet`], txHash, status: st.status } };
        const reasons: string[] = [];
        if (st.outcome !== 'success') reasons.push(`transaction outcome is ${st.outcome}`);
        const memoText = decodeMemoField(st.memo);
        const ref = parseRentMemo(memoText);
        if (!ref) reasons.push('transaction memo is not a RentSphere rent memo');
        if (!st.sender || !st.to || !st.amount) reasons.push('transaction is not a CCD transfer');
        if (reasons.length) return { verification: { ok: false, reasons, txHash, status: st.status, observed: { sender: st.sender, to: st.to, amount: st.amount, memo: memoText } } };

        const amount = BigInt(st.amount!);
        const lim = checkLimits(this.limits, st.to!, amount, 0n);
        const limitReasons = lim.reasons.filter((r) => !/daily limit/.test(r));
        if (limitReasons.length) return { verification: { ok: false, reasons: limitReasons, txHash, status: st.status } };

        const prior = this.store.getReceipt(ref!.requestId);
        if (prior) {
            return prior.txHash === txHash
                ? { verification: { ok: true, reasons: [], txHash, status: 'finalized' }, receipt: prior }
                : { verification: { ok: false, reasons: ['request already paid by another transaction'], txHash } };
        }

        let req: RentPaymentRequest;
        try {
            req = buildRentPaymentRequest({ tenantAccount: st.sender!, landlordAccount: st.to!, amountMicroCcd: amount, flat: ref!.flat, period: ref!.period, now }, ref!.requestId);
        } catch (e) {
            return { verification: { ok: false, reasons: [(e as Error).message], txHash } };
        }
        const verification = await verifyRentPayment(req, txHash, this.chain);
        const tenant = st.sender!;
        if (!verification.ok) {
            this.audit.append('payment_rejected', tenant, { via: 'chain-recovery', txHash, reasons: verification.reasons }, ref!.requestId);
            return { verification };
        }
        const verified = this.audit.append('payment_verified', tenant, { via: 'chain-recovery', txHash, observed: verification.observed }, ref!.requestId);
        const receipt: RentReceipt = {
            receiptId: `rcpt_${crypto.createHash('sha256').update(txHash).digest('hex').slice(0, 12)}`,
            requestId: ref!.requestId,
            txHash,
            tenantAccount: tenant,
            landlordAccount: st.to!,
            amount: st.amount!,
            flat: ref!.flat,
            period: ref!.period,
            memo: memoText!,
            paidAt: now.toISOString(),
            explorerUrl: `${EXPLORER_TX}${txHash}`,
            auditEntryHash: verified.hash,
            settledBy: 'chain-recovered',
        };
        this.store.saveRequest({ ...req, status: 'paid' });
        this.store.saveReceipt(receipt);
        this.audit.append('receipt_issued', tenant, { receiptId: receipt.receiptId, txHash, explorerUrl: receipt.explorerUrl, via: 'chain-recovery' }, ref!.requestId);
        return { verification, receipt };
    }

    /** Step 1: the agent builds the payment request (after limits + landlord badge gate). */
    async createRequest(input: NewRentRequest): Promise<{ ok: true; request: RentPaymentRequest } | { ok: false; reasons: string[] }> {
        const reasons: string[] = [];
        const lim = checkLimits(this.limits, input.landlordAccount, input.amountMicroCcd, this.store.paidTodayBy(input.tenantAccount));
        reasons.push(...lim.reasons);

        if (input.landlordBadge) {
            if (!this.badges) reasons.push('landlord badge given but no badge checker configured');
            else {
                const v = await this.badges.checkBadge(input.landlordBadge);
                this.audit.append('landlord_badge_checked', input.tenantAccount, {
                    badge: input.landlordBadge, badgeValid: v.badge_valid, status: v.on_chain?.status ?? null,
                    owner: v.on_chain?.owner_account ?? null,
                });
                if (!v.badge_valid) reasons.push('landlord agent badge is not valid');
                if (v.on_chain?.status !== 'Active') reasons.push('landlord agent is not Active');
                if (v.on_chain?.owner_account && v.on_chain.owner_account !== input.landlordAccount) {
                    reasons.push('landlord account does not own the badge');
                }
            }
        }

        if (reasons.length) {
            this.audit.append('rent_request_refused', input.tenantAccount, {
                landlord: input.landlordAccount, amount: input.amountMicroCcd.toString(), flat: input.flat, period: input.period, reasons,
            });
            return { ok: false, reasons };
        }
        const request = buildRentPaymentRequest(input);
        this.store.saveRequest(request);
        this.audit.append('rent_request_created', input.tenantAccount, {
            landlord: input.landlordAccount, amount: request.requirements.maxAmountRequired,
            flat: input.flat, period: input.period, memo: request.requirements.extra.memo,
            expiresAt: request.requirements.extra.expiresAt,
        }, request.requirements.extra.requestId);
        return { ok: true, request };
    }

    /** Step 3: after the tenant signed + submitted in their wallet, verify on chain and issue a receipt. */
    async settle(requestId: string, txHash: string, now = new Date()): Promise<{ verification: VerificationResult; receipt?: RentReceipt }> {
        const req = this.store.getRequest(requestId);
        if (!req) throw new Error(`unknown request ${requestId}`);
        const existing = this.store.getReceipt(requestId);
        if (existing) {
            return { verification: { ok: existing.txHash === txHash, reasons: existing.txHash === txHash ? [] : ['request already paid by another transaction'], txHash }, receipt: existing };
        }
        const late = new Date(req.requirements.extra.expiresAt) < now;
        const verification = await verifyRentPayment(req, txHash, this.chain);
        const tenant = req.requirements.extra.tenantAccount;
        if (!verification.ok && verification.status && verification.status !== 'finalized') {
            return { verification }; // still pending on chain: the client retries; nothing to audit yet
        }
        if (!verification.ok) {
            this.audit.append('payment_rejected', tenant, { txHash, reasons: verification.reasons, observed: verification.observed }, requestId);
            return { verification };
        }
        const verified = this.audit.append('payment_verified', tenant, { txHash, observed: verification.observed, late }, requestId);
        const receipt: RentReceipt = {
            receiptId: `rcpt_${crypto.randomBytes(6).toString('hex')}`,
            requestId,
            txHash,
            tenantAccount: tenant,
            landlordAccount: req.requirements.payTo,
            amount: req.requirements.maxAmountRequired,
            flat: req.requirements.extra.flat,
            period: req.requirements.extra.period,
            memo: req.requirements.extra.memo,
            paidAt: now.toISOString(),
            explorerUrl: `${EXPLORER_TX}${txHash}`,
            auditEntryHash: verified.hash,
            settledBy: 'self-verify',
        };
        this.store.saveReceipt(receipt);
        this.store.saveRequest({ ...req, status: 'paid' });
        this.audit.append('receipt_issued', tenant, { receiptId: receipt.receiptId, txHash, explorerUrl: receipt.explorerUrl }, requestId);
        return { verification, receipt };
    }
}

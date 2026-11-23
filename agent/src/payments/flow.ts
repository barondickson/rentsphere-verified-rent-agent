import crypto from 'node:crypto';
import { AuditLog } from './audit.js';
import { checkLimits, type RentLimits } from './limits.js';
import { buildRentPaymentRequest, type NewRentRequest } from './request.js';
import { RentStore } from './store.js';
import { verifyRentPayment, type ChainReader } from './verify.js';
import type { RentPaymentRequest, RentReceipt, VerificationResult } from './types.js';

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
    ) {}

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
        };
        this.store.saveReceipt(receipt);
        this.store.saveRequest({ ...req, status: 'paid' });
        this.audit.append('receipt_issued', tenant, { receiptId: receipt.receiptId, txHash, explorerUrl: receipt.explorerUrl }, requestId);
        return { verification, receipt };
    }
}

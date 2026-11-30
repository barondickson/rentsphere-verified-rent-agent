import type { RentReceipt } from './types.js';
import { EXPLORER_TX } from './flow.js';

/** Simple RFC-style address check. Rejects header-injection characters. */
export const EMAIL_MAX = 254;
export function isValidEmail(value: string): boolean {
    const s = value.trim();
    if (!s || s.length > EMAIL_MAX) return false;
    if (/[\r\n\0,]/.test(s)) return false;
    return /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(s);
}

export function receiptEmailConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
    return Boolean(env.RESEND_API_KEY?.trim() && env.RECEIPT_FROM_EMAIL?.trim());
}

const WAT = 'Africa/Lagos';

export function formatPaidAtWat(iso: string, now = new Date(iso)): string {
    const fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: WAT,
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });
    return `${fmt.format(now)} WAT (${WAT})`;
}

function ccd(micro: string): string {
    const n = Number(micro) / 1_000_000;
    return Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: 6 }) : micro;
}

/** Builds the fixed receipt email. Only verified receipt fields are used; never caller-supplied prose. */
export function buildReceiptEmail(receipt: RentReceipt): { subject: string; text: string; html: string } {
    const explorer = receipt.explorerUrl || `${EXPLORER_TX}${receipt.txHash}`;
    const paidAt = formatPaidAtWat(receipt.paidAt);
    const amount = `${ccd(receipt.amount)} CCD`;
    const subject = `RentSphere receipt ${receipt.receiptId}`;
    const text = [
        'RentSphere rent receipt (Concordium testnet)',
        '',
        `Receipt: ${receipt.receiptId}`,
        `Paid at: ${paidAt}`,
        `Amount: ${amount}`,
        `Flat / period: ${receipt.flat} / ${receipt.period}`,
        `From (tenant): ${receipt.tenantAccount}`,
        `To (landlord): ${receipt.landlordAccount}`,
        `Memo: ${receipt.memo}`,
        `Transaction: ${receipt.txHash}`,
        `View on CCDExplorer (testnet): ${explorer}`,
        `Audit entry hash: ${receipt.auditEntryHash}`,
    ].join('\n');
    const row = (label: string, value: string) => `<tr><td style="padding:4px 12px 4px 0;color:#555">${escapeHtml(label)}</td><td style="padding:4px 0;font-family:monospace">${escapeHtml(value)}</td></tr>`;
    const html = `<p>RentSphere rent receipt (Concordium testnet)</p>
<table>${row('Receipt', receipt.receiptId)}${row('Paid at', paidAt)}${row('Amount', amount)}${row('Flat / period', `${receipt.flat} / ${receipt.period}`)}${row('From (tenant)', receipt.tenantAccount)}${row('To (landlord)', receipt.landlordAccount)}${row('Memo', receipt.memo)}${row('Transaction', receipt.txHash)}${row('Audit entry hash', receipt.auditEntryHash)}</table>
<p><a href="${escapeHtml(explorer)}">View on CCDExplorer (testnet)</a></p>`;
    return { subject, text, html };
}

function escapeHtml(s: string): string {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

export interface EmailResult { sent: boolean; reason?: string }

const hits = new Map<string, number[]>();

/** Returns true if the key is still under the limit (and records this attempt when allowed). */
export function allowRate(key: string, max: number, windowMs: number, now = Date.now()): boolean {
    const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (arr.length >= max) { hits.set(key, arr); return false; }
    arr.push(now);
    hits.set(key, arr);
    return true;
}

/** Test helper. */
export function resetEmailRateLimits() { hits.clear(); }

export interface SendReceiptOpts {
    fetchImpl?: typeof fetch;
    env?: NodeJS.ProcessEnv;
    now?: number;
}

/**
 * Sends a receipt email via Resend when RESEND_API_KEY and RECEIPT_FROM_EMAIL are set.
 * Rate-limited. Never sends caller-supplied body text. Degrades if email is not configured.
 */
export async function sendReceiptEmail(receipt: RentReceipt, to: string, opts: SendReceiptOpts = {}): Promise<EmailResult> {
    const email = to.trim();
    if (!isValidEmail(email)) return { sent: false, reason: 'email is not a valid address' };

    const now = opts.now ?? Date.now();
    if (!allowRate(`tx:${receipt.txHash}:${email.toLowerCase()}`, 1, 15 * 60 * 1000, now)) {
        return { sent: false, reason: 'this receipt was already emailed to that address recently' };
    }
    if (!allowRate(`email:${email.toLowerCase()}`, 3, 60 * 60 * 1000, now)) {
        return { sent: false, reason: 'too many receipt emails to this address; try again later' };
    }
    if (!allowRate('global', 30, 60 * 60 * 1000, now)) {
        return { sent: false, reason: 'receipt email is temporarily rate-limited; try again later' };
    }

    const env = opts.env ?? process.env;
    const key = env.RESEND_API_KEY?.trim();
    const from = env.RECEIPT_FROM_EMAIL?.trim();
    if (!key || !from) {
        return { sent: false, reason: 'Receipt email is not configured on the server. The receipt is shown on the page.' };
    }

    const { subject, text, html } = buildReceiptEmail(receipt);
    const fetchImpl = opts.fetchImpl ?? fetch;
    try {
        const res = await fetchImpl('https://api.resend.com/emails', {
            method: 'POST',
            headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
            body: JSON.stringify({ from, to: [email], subject, text, html }),
        });
        if (!res.ok) {
            await res.text().catch(() => '');
            // Do not echo the API key or provider internals.
            if (res.status === 403) {
                return { sent: false, reason: 'We could not email that address yet: receipt email is in test mode and only reaches the RentSphere team address for now. Your receipt is shown on this page.' };
            }
            if (res.status === 429) return { sent: false, reason: 'Receipt email is busy right now. Your receipt is shown on this page; try again later.' };
            return { sent: false, reason: 'The receipt could not be emailed right now. Your receipt is shown on this page.' };
        }
        return { sent: true };
    } catch {
        return { sent: false, reason: 'could not reach the email provider' };
    }
}

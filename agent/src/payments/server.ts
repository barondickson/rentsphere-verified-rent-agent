import http from 'node:http';
import type { RentFlow } from './flow.js';
import type { RentStore } from './store.js';
import type { X402PaymentPayload } from './facilitator.js';
import type { RentPaymentPayload } from './types.js';
import { signRequestToken, verifyRequestToken } from './token.js';
import { decodePaymentHeader, encodePaymentHeader } from './x402.js';
import { ACCOUNT_ADDRESS, listReceivedPayments, type ReceivedReader } from './received.js';
import { isValidEmail, receiptEmailConfigured, sendReceiptEmail, allowRate } from './email.js';

/**
 * x402 rent endpoint (testnet). Paths work with or without an `/api` prefix (Vercel functions).
 *   POST /rent  {tenant, landlord, ccd, flat, period, badge?}  -> creates a rent request (limits + badge gate);
 *        returns { request, token } (token = HMAC-signed request for stateless hosting, if RENT_TOKEN_SECRET set)
 *   GET  /rent/:requestId [?t=<token>]
 *       -> 402. With the hosted facilitator configured: x402 v2 body + PAYMENT-REQUIRED header, `accepts[0]` is
 *          a sponsored CCD transfer (extra.feePayer = facilitator). Always includes `walletTransaction`, the plain
 *          TransferWithMemo a Concordium wallet popup can sign and send.
 *   GET  /rent/:requestId + PAYMENT-SIGNATURE (or X-PAYMENT) carrying an x402 v2 payload with `signedTransaction`
 *       -> RentSphere checks, facilitator /verify then /settle; 200 + receipt + PAYMENT-RESPONSE, or 402 with reasons.
 *   GET  /rent/:requestId + X-PAYMENT carrying v1 `{ payload: { requestId, txHash, payer } }`
 *       -> the tenant's wallet already submitted the transfer; the agent verifies it on chain (wallet-proxy).
 *   POST /receipt/verify {txHash, email?} -> recover a receipt for a finalized RentSphere transfer from the chain
 *        alone (sender, landlord, amount, memo ref); optional receipt email. Rate-limited.
 *   GET  /landlord/:account/payments [?limit=20] -> payments received by a landlord testnet account: finalized transfers with a
 *        RentSphere rent memo, from public chain data only (no login, no RentSphere store). Rate-limited.
 *   GET  /health
 */
export interface RentHandlerOptions { tokenSecret?: string; /** chain reader for GET /landlord/:account/payments */ received?: ReceivedReader }

const receivedCache = new Map<string, { at: number; body: unknown }>();
const RECEIVED_TTL_MS = 20_000;

export function createRentHandler(flow: RentFlow, store: RentStore, opts: RentHandlerOptions = {}) {
    return async (req: http.IncomingMessage, res: http.ServerResponse) => {
        const cors = {
            'access-control-allow-origin': '*',
            'access-control-allow-methods': 'GET, POST, OPTIONS',
            'access-control-allow-headers': 'payment-signature, x-payment, x-rent-token, x-receipt-email, content-type',
            'access-control-expose-headers': 'payment-required, payment-response, x-payment-response',
        };
        if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
        const send = (code: number, body: unknown, headers: Record<string, string> = {}) => {
            res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors, ...headers });
            res.end(JSON.stringify(body, null, 2));
        };
        try {
            const url = new URL(req.url ?? '/', 'http://localhost');
            const pathname = url.pathname.replace(/^\/api(?=\/)/, '');
            if (pathname === '/health') {
                return send(200, { ok: true, network: 'testnet', receiptEmail: receiptEmailConfigured(), x402Facilitator: Boolean(flow.x402), feePayer: flow.x402 ? await flow.x402.facilitator.feePayer(flow.x402.network) : null });
            }

            if (pathname === '/rent' && req.method === 'POST') {
                const body = await readJson(req);
                const ccd = Number(body.ccd);
                if (!Number.isFinite(ccd) || ccd <= 0) return send(400, { error: 'ccd must be a positive number' });
                let r;
                try {
                    r = await flow.createRequest({
                        tenantAccount: String(body.tenant ?? ''), landlordAccount: String(body.landlord ?? ''),
                        amountMicroCcd: BigInt(Math.round(ccd * 1_000_000)), flat: String(body.flat ?? ''), period: String(body.period ?? ''),
                        landlordBadge: body.badge ? String(body.badge) : undefined,
                    });
                } catch (err) {
                    return send(400, { error: (err as Error).message });
                }
                if (!r.ok) return send(422, { ok: false, reasons: r.reasons });
                return send(201, { ok: true, request: r.request, token: opts.tokenSecret ? signRequestToken(r.request, opts.tokenSecret) : undefined });
            }

            if (pathname === '/receipt/verify' && req.method === 'POST') {
                const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? 'unknown').split(',')[0].trim();
                if (!allowRate(`verify:${ip}`, 20, 10 * 60 * 1000)) return send(429, { error: 'too many verification requests; wait a few minutes' });
                const body = await readJson(req);
                const txHash = String(body.txHash ?? '').trim().toLowerCase();
                const email = body.email == null || body.email === '' ? undefined : String(body.email);
                if (email !== undefined && !isValidEmail(email)) return send(400, { error: 'email is not a valid address' });
                const { verification, receipt } = await flow.recoverFromChain(txHash);
                if (!verification.ok || !receipt) return send(422, { ok: false, reasons: verification.reasons, status: verification.status ?? null });
                const emailResult = email ? await sendReceiptEmail(receipt, email) : undefined;
                return send(200, { ok: true, status: 'rent paid', receipt, email: emailResult });
            }

            const lm = pathname.match(/^\/landlord\/([^/]+)\/payments$/);
            if (lm && req.method === 'GET') {
                if (!opts.received) return send(501, { error: 'landlord view is not configured' });
                const account = decodeURIComponent(lm[1]);
                if (!ACCOUNT_ADDRESS.test(account)) return send(400, { error: 'account is not a Concordium account address' });
                const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? 'unknown').split(',')[0].trim();
                if (!allowRate(`landlord:${ip}`, 30, 10 * 60 * 1000)) return send(429, { error: 'too many requests; wait a few minutes' });
                const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 20, 1), 50);
                const key = `${account}:${limit}`;
                const hit = receivedCache.get(key);
                if (hit && Date.now() - hit.at < RECEIVED_TTL_MS) return send(200, hit.body);
                const body = { network: 'testnet', ...(await listReceivedPayments(opts.received, account, { limit })) };
                receivedCache.set(key, { at: Date.now(), body });
                if (receivedCache.size > 200) receivedCache.delete(receivedCache.keys().next().value as string);
                return send(200, body);
            }

            const m = pathname.match(/^\/rent\/(rr_[0-9a-f]{12})$/);
            if (!m || req.method !== 'GET') return send(404, { error: 'not found' });
            const requestId = m[1];
            // Stateless hosting: rehydrate the request from its signed token if this instance has not seen it.
            const token = url.searchParams.get('t') ?? (req.headers['x-rent-token'] as string | undefined);
            if (token && opts.tokenSecret && !store.getRequest(requestId)) {
                const fromToken = verifyRequestToken(token, opts.tokenSecret);
                if (!fromToken || fromToken.requirements.extra.requestId !== requestId) return send(400, { error: 'invalid rent request token' });
                store.saveRequest(fromToken);
            }
            const pr = store.getRequest(requestId);
            if (!pr) return send(404, { error: 'unknown rent request' });

            const paymentRequired = async (error: string, extra: Record<string, unknown> = {}) => {
                if (flow.x402) {
                    const accepts = [await flow.x402Requirements(requestId)];
                    const body = { x402Version: 2, error, resource: { url: pr.requirements.resource, description: pr.requirements.description, mimeType: 'application/json' }, accepts, legacy: pr.requirements, walletTransaction: pr.walletTransaction, ...extra };
                    return send(402, body, { 'payment-required': encodePaymentHeader({ x402Version: 2, error, resource: body.resource, accepts }) });
                }
                return send(402, { x402Version: 1, error, accepts: [pr.requirements], legacy: pr.requirements, walletTransaction: pr.walletTransaction, ...extra });
            };

            const receipt0 = store.getReceipt(requestId);
            const header = req.headers['payment-signature'] ?? req.headers['x-payment'];
            if (!header || Array.isArray(header)) {
                if (receipt0) return send(200, { status: 'rent paid', receipt: receipt0 });
                return paymentRequired('Payment required');
            }

            let decoded: unknown;
            try { decoded = decodePaymentHeader(header); } catch { return send(400, { error: 'payment header must be base64 JSON' }); }

            const v2 = decoded as Partial<X402PaymentPayload>;
            if (v2 && v2.x402Version === 2 && v2.payload && 'signedTransaction' in v2.payload) {
                if (!flow.x402) return send(400, { error: 'x402 v2 payments need the facilitator; set CONCORDIUM_X402_FACILITATOR_KEY' });
                const { verification, receipt } = await flow.settleX402(requestId, v2 as X402PaymentPayload);
                if (!verification.ok || !receipt) return paymentRequired('Payment not accepted', { reasons: verification.reasons });
                const pres = encodePaymentHeader({ success: true, transaction: receipt.txHash, network: flow.x402.network, payer: receipt.tenantAccount });
                return send(200, { status: 'rent paid', receipt, email: await maybeEmailReceipt(req, receipt) }, { 'payment-response': pres, 'x-payment-response': pres });
            }

            // Wallet-submitted transfer: the agent verifies it on chain itself.
            const payload = decoded as RentPaymentPayload;
            if (payload.payload?.requestId !== requestId) return send(400, { error: 'X-PAYMENT is for another request' });
            if (payload.payload.payer !== pr.requirements.extra.tenantAccount) return send(400, { error: 'payer is not the tenant on the request' });
            const { verification, receipt } = await flow.settle(requestId, payload.payload.txHash);
            if (!verification.ok || !receipt) {
                return send(402, { x402Version: 1, error: 'Payment not accepted', reasons: verification.reasons, status: verification.status ?? null, accepts: [pr.requirements] });
            }
            const xpr = encodePaymentHeader({ success: true, txHash: receipt.txHash, network: 'concordium:testnet' });
            return send(200, { status: 'rent paid', receipt, email: await maybeEmailReceipt(req, receipt) }, { 'x-payment-response': xpr });
        } catch (err) {
            return send(500, { error: (err as Error).message });
        }
    };
}

async function maybeEmailReceipt(req: http.IncomingMessage, receipt: import('./types.js').RentReceipt) {
    const raw = (req.headers['x-receipt-email'] as string | undefined) ?? new URL(req.url ?? '/', 'http://localhost').searchParams.get('email') ?? undefined;
    if (!raw) return undefined;
    if (!isValidEmail(raw)) return { sent: false as const, reason: 'email is not a valid address' };
    return sendReceiptEmail(receipt, raw);
}

async function readJson(req: http.IncomingMessage): Promise<Record<string, unknown>> {
    const pre = (req as unknown as { body?: unknown }).body; // Vercel may pre-parse the body
    if (pre && typeof pre === 'object') return pre as Record<string, unknown>;
    if (typeof pre === 'string') return JSON.parse(pre || '{}');
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const c of req) { size += (c as Buffer).length; if (size > 16_384) throw new Error('body too large'); chunks.push(c as Buffer); }
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

export function createRentServer(flow: RentFlow, store: RentStore, opts: RentHandlerOptions = {}) {
    const handler = createRentHandler(flow, store, opts);
    return http.createServer((req, res) => { void handler(req, res); });
}

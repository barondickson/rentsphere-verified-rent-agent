import http from 'node:http';
import type { RentFlow } from './flow.js';
import type { RentStore } from './store.js';
import type { X402PaymentPayload } from './facilitator.js';
import type { RentPaymentPayload } from './types.js';
import { decodePaymentHeader, encodePaymentHeader } from './x402.js';

/**
 * x402 rent endpoint (testnet).
 *   GET /rent/:requestId
 *       -> 402. With the hosted facilitator configured: x402 v2 body + PAYMENT-REQUIRED header, `accepts[0]` is
 *          a sponsored CCD transfer (extra.feePayer = facilitator). Also returns the legacy `walletTransaction`.
 *   GET /rent/:requestId + PAYMENT-SIGNATURE (or X-PAYMENT) carrying an x402 v2 payload with `signedTransaction`
 *       -> RentSphere checks, facilitator /verify then /settle; 200 + receipt + PAYMENT-RESPONSE, or 402 with reasons.
 *   GET /rent/:requestId + X-PAYMENT carrying the legacy v1 `{ payload: { requestId, txHash, payer } }`
 *       -> the agent verifies an already-submitted transfer itself over the wallet-proxy (fallback path).
 *   GET /health
 * Requests are created by the agent (CLI `rent-request` or the UI backend), not by this endpoint.
 */
export function createRentServer(flow: RentFlow, store: RentStore) {
    return http.createServer(async (req, res) => {
        const cors = {
            'access-control-allow-origin': '*',
            'access-control-allow-headers': 'payment-signature, x-payment, content-type',
            'access-control-expose-headers': 'payment-required, payment-response, x-payment-response',
        };
        if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
        const send = (code: number, body: unknown, headers: Record<string, string> = {}) => {
            res.writeHead(code, {
                'content-type': 'application/json',
                ...cors,
                ...headers,
            });
            res.end(JSON.stringify(body, null, 2));
        };
        try {
            const url = new URL(req.url ?? '/', 'http://localhost');
            if (url.pathname === '/health') return send(200, { ok: true, network: 'testnet', x402Facilitator: Boolean(flow.x402) });
            const m = url.pathname.match(/^\/rent\/(rr_[0-9a-f]{12})$/);
            if (!m || req.method !== 'GET') return send(404, { error: 'not found' });
            const requestId = m[1];
            const pr = store.getRequest(requestId);
            if (!pr) return send(404, { error: 'unknown rent request' });

            const paymentRequired = async (error: string, extra: Record<string, unknown> = {}) => {
                if (flow.x402) {
                    const accepts = [await flow.x402Requirements(requestId)];
                    const body = { x402Version: 2, error, resource: { url: pr.requirements.resource, description: pr.requirements.description, mimeType: 'application/json' }, accepts, walletTransaction: pr.walletTransaction, ...extra };
                    return send(402, body, { 'payment-required': encodePaymentHeader({ x402Version: 2, error, resource: body.resource, accepts }) });
                }
                return send(402, { x402Version: 1, error, accepts: [pr.requirements], walletTransaction: pr.walletTransaction, ...extra });
            };

            const header = req.headers['payment-signature'] ?? req.headers['x-payment'];
            if (!header || Array.isArray(header)) return paymentRequired('Payment required');

            let decoded: unknown;
            try { decoded = decodePaymentHeader(header); } catch { return send(400, { error: 'payment header must be base64 JSON' }); }

            const v2 = decoded as Partial<X402PaymentPayload>;
            if (v2 && v2.x402Version === 2 && v2.payload && 'signedTransaction' in v2.payload) {
                if (!flow.x402) return send(400, { error: 'x402 v2 payments need the facilitator; set CONCORDIUM_X402_FACILITATOR_KEY' });
                const { verification, receipt } = await flow.settleX402(requestId, v2 as X402PaymentPayload);
                if (!verification.ok || !receipt) return paymentRequired('Payment not accepted', { reasons: verification.reasons });
                const pres = encodePaymentHeader({ success: true, transaction: receipt.txHash, network: flow.x402.network, payer: receipt.tenantAccount });
                return send(200, { status: 'rent paid', receipt }, { 'payment-response': pres, 'x-payment-response': pres });
            }

            // Legacy v1: tenant already submitted the transfer; agent verifies it on chain itself.
            const payload = decoded as RentPaymentPayload;
            if (payload.payload?.requestId !== requestId) return send(400, { error: 'X-PAYMENT is for another request' });
            if (payload.payload.payer !== pr.requirements.extra.tenantAccount) return send(400, { error: 'payer is not the tenant on the request' });
            const { verification, receipt } = await flow.settle(requestId, payload.payload.txHash);
            if (!verification.ok || !receipt) {
                return send(402, { x402Version: 1, error: 'Payment not accepted', reasons: verification.reasons, accepts: [pr.requirements] });
            }
            const xpr = encodePaymentHeader({ success: true, txHash: receipt.txHash, network: 'concordium:testnet' });
            return send(200, { status: 'rent paid', receipt }, { 'x-payment-response': xpr });
        } catch (err) {
            return send(500, { error: (err as Error).message });
        }
    });
}

import http from 'node:http';
import type { RentFlow } from './flow.js';
import type { RentStore } from './store.js';
import type { RentPaymentPayload } from './types.js';

/**
 * x402-style rent endpoint (skeleton, testnet).
 *   GET  /rent/:requestId               -> 402 + payment requirements and the wallet transaction to sign
 *   GET  /rent/:requestId + X-PAYMENT   -> verifies the tenant-signed tx; 200 + receipt (X-PAYMENT-RESPONSE) or 402 with reasons
 *   GET  /health
 * Requests are created by the agent (CLI `rent-request` or the UI backend), not by this endpoint.
 */
export function createRentServer(flow: RentFlow, store: RentStore) {
    return http.createServer(async (req, res) => {
        const send = (code: number, body: unknown, headers: Record<string, string> = {}) => {
            res.writeHead(code, { 'content-type': 'application/json', ...headers });
            res.end(JSON.stringify(body, null, 2));
        };
        try {
            const url = new URL(req.url ?? '/', 'http://localhost');
            if (url.pathname === '/health') return send(200, { ok: true, network: 'testnet' });
            const m = url.pathname.match(/^\/rent\/(rr_[0-9a-f]{12})$/);
            if (!m || req.method !== 'GET') return send(404, { error: 'not found' });
            const requestId = m[1];
            const pr = store.getRequest(requestId);
            if (!pr) return send(404, { error: 'unknown rent request' });

            const header = req.headers['x-payment'];
            if (!header || Array.isArray(header)) {
                return send(402, { x402Version: 1, error: 'Payment required', accepts: [pr.requirements], walletTransaction: pr.walletTransaction });
            }
            let payload: RentPaymentPayload;
            try {
                payload = JSON.parse(Buffer.from(header, 'base64').toString('utf8')) as RentPaymentPayload;
            } catch {
                return send(400, { error: 'X-PAYMENT must be base64 JSON' });
            }
            if (payload.payload?.requestId !== requestId) return send(400, { error: 'X-PAYMENT is for another request' });
            if (payload.payload.payer !== pr.requirements.extra.tenantAccount) return send(400, { error: 'payer is not the tenant on the request' });

            const { verification, receipt } = await flow.settle(requestId, payload.payload.txHash);
            if (!verification.ok || !receipt) {
                return send(402, { x402Version: 1, error: 'Payment not accepted', reasons: verification.reasons, accepts: [pr.requirements] });
            }
            const xpr = Buffer.from(JSON.stringify({ success: true, txHash: receipt.txHash, network: 'concordium:testnet' })).toString('base64');
            return send(200, { status: 'rent paid', receipt }, { 'x-payment-response': xpr });
        } catch (err) {
            return send(500, { error: (err as Error).message });
        }
    });
}

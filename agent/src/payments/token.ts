import crypto from 'node:crypto';
import type { RentPaymentRequest } from './types.js';

/**
 * Stateless rent-request tokens for serverless hosting (Vercel), where each call may land on a fresh
 * instance with an empty disk. The request is carried by the client, HMAC-signed with RENT_TOKEN_SECRET,
 * so it cannot be altered (amount, landlord, memo, tenant are all covered by the MAC).
 */
const b64u = (b: Buffer) => b.toString('base64url');

export function signRequestToken(req: RentPaymentRequest, secret: string): string {
    const body = b64u(Buffer.from(JSON.stringify(req)));
    const mac = b64u(crypto.createHmac('sha256', secret).update(body).digest());
    return `${body}.${mac}`;
}

export function verifyRequestToken(token: string, secret: string): RentPaymentRequest | undefined {
    const [body, mac] = token.split('.');
    if (!body || !mac) return undefined;
    const want = crypto.createHmac('sha256', secret).update(body).digest();
    const got = Buffer.from(mac, 'base64url');
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return undefined;
    try { return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as RentPaymentRequest; } catch { return undefined; }
}

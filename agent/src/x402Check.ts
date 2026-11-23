import crypto from 'node:crypto';
import { AccountAddress, buildBasicAccountSigner } from '@concordium/web-sdk';
import type { AgentConfig } from './config.js';
import { FacilitatorClient } from './payments/facilitator.js';
import { buildRentPaymentRequest } from './payments/request.js';
import { rentX402Requirements } from './payments/x402.js';
import { buildTenantRentPayment } from './payments/x402-tenant.js';
import { WalletProxy } from './walletProxy.js';

/**
 * Live check of the hosted x402 facilitator. Spends nothing and signs with nobody's real key:
 *   1. GET /supported (with X-API-Key) -> fee payer for ccd testnet
 *   2. POST /verify with a rent transfer signed by a THROWAWAY random key on behalf of an existing public
 *      testnet account (X402_PROBE_SENDER, default: a public fixture account, NOT the owner's).
 *      Expected answer: isValid=false, invalid_sender_signature. That proves auth, payload format and
 *      requirements are all accepted up to the cryptographic check. Only /verify is called, never /settle:
 *      the facilitator remembers failed settlements per sender + nonce ('previously_failed').
 */
const PROBE_SENDER_DEFAULT = '3v1JUB1R1JLFtcKvHqD9QFqe2NXeBF53tp69FLPHYipTjNgLrV';
export async function x402Check(cfg: AgentConfig) {
    if (!cfg.x402.facilitatorKey) throw new Error('CONCORDIUM_X402_FACILITATOR_KEY is not set (agent/.env)');
    const f = new FacilitatorClient(cfg.x402.facilitatorUrl, cfg.x402.facilitatorKey);
    console.log(`facilitator: ${cfg.x402.facilitatorUrl} (key: set, ${cfg.x402.facilitatorKey.length} chars, not shown)`);
    const supported = await f.supported();
    console.log('GET /supported:', JSON.stringify(supported));
    const feePayer = await f.feePayer(cfg.x402.network);

    const tenant = process.env.X402_PROBE_SENDER?.trim() || PROBE_SENDER_DEFAULT;
    const landlord = AccountAddress.fromBuffer(Uint8Array.from(crypto.randomBytes(32)).buffer).address; // random valid address, never paid
    const req = buildRentPaymentRequest({ tenantAccount: tenant, landlordAccount: landlord, amountMicroCcd: 10_000n, flat: 'TEST', period: '2026-12' });
    const requirements = rentX402Requirements(req, feePayer, cfg.x402.network, cfg.x402.maxTimeoutSeconds);
    const nonce = (await new WalletProxy(cfg.walletProxyUrl).nextNonce(tenant)).nonce;
    const throwaway = buildBasicAccountSigner(crypto.randomBytes(32).toString('hex'));
    const payment = await buildTenantRentPayment(requirements, { address: tenant, signer: throwaway }, nonce);
    const v = await f.verify(payment, requirements);
    console.log('POST /verify (throwaway signature, expected invalid_sender_signature):', JSON.stringify(v));
    const ok = v.isValid === false && v.invalidReason === 'invalid_sender_signature';
    console.log(ok ? 'x402 wiring OK: facilitator accepted auth + payload and reached the signature check.' : 'UNEXPECTED verify result');
    if (!ok) process.exitCode = 1;
}

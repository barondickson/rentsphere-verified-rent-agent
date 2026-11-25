import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildBasicAccountSigner } from '@concordium/web-sdk';
import { AuditLog } from '../src/payments/audit.js';
import { FacilitatorClient, FacilitatorError, type Facilitator, type SettleResponse, type VerifyResponse } from '../src/payments/facilitator.js';
import { RentFlow } from '../src/payments/flow.js';
import type { RentLimits } from '../src/payments/limits.js';
import { buildRentPaymentRequest } from '../src/payments/request.js';
import { createRentServer } from '../src/payments/server.js';
import { RentStore } from '../src/payments/store.js';
import type { ChainReader } from '../src/payments/verify.js';
import { buildTenantRentPayment } from '../src/payments/x402-tenant.js';
import { checkSignedRentTransfer, decodePaymentHeader, decodeTxJsonMemo, encodePaymentHeader, rentX402Requirements } from '../src/payments/x402.js';

const TENANT = '394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ';
const LANDLORD = '3v1JUB1R1JLFtcKvHqD9QFqe2NXeBF53tp69FLPHYipTjNgLrV';
const FEE_PAYER = '3U1m4EhpixbWB3d4qqNZkTzapzcWFjVobwkV1kEyLjiQFGGrS1';
const NET = 'ccd:4221332d34e1694168c2a0c0b3fd0f27';
const SETTLED_TX = 'ef'.repeat(32);
const FAKE_KEY = 'k'.repeat(64);
const CCD = (n: number) => BigInt(n * 1_000_000);
const limits = (): RentLimits => ({ maxPerPaymentMicroCcd: CCD(1000), maxPerDayMicroCcd: CCD(2000), landlordAllowList: new Set([LANDLORD]) });
const throwaway = () => buildBasicAccountSigner(crypto.randomBytes(32).toString('hex'));
const noChain: ChainReader = { submissionStatus: async () => { throw new Error('not used'); }, findAccountTransaction: async () => undefined };

function fakeFacilitator(verify: VerifyResponse = { isValid: true, payer: TENANT }, settle: SettleResponse = { success: true, transaction: SETTLED_TX, network: NET, payer: TENANT }) {
    const calls: string[] = [];
    const f: Facilitator = {
        supported: async () => ({ kinds: [{ x402Version: 2, scheme: 'exact', network: NET, extra: { feePayer: FEE_PAYER } }] }),
        feePayer: async () => FEE_PAYER,
        verify: async (p, r) => { calls.push('verify'); assert.equal(p.accepted.payTo, r.payTo); return verify; },
        settle: async () => { calls.push('settle'); return settle; },
    };
    return { f, calls };
}

function setup(fac = fakeFacilitator()) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rentsphere-x402-'));
    const store = new RentStore(dir);
    const audit = new AuditLog(path.join(dir, 'audit.jsonl'));
    const flow = new RentFlow(store, audit, limits(), noChain, undefined, { facilitator: fac.f, network: NET, maxTimeoutSeconds: 300 });
    return { store, audit, flow, calls: fac.calls };
}

test('facilitator client: sends X-API-Key (never Bearer), parses /supported, redacts key on errors', async () => {
    const seen: Array<{ url: string; headers: Record<string, string>; body?: string }> = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
        seen.push({ url, headers: init.headers as Record<string, string>, body: init.body as string | undefined });
        if (url.endsWith('/supported')) return new Response(JSON.stringify({ kinds: [{ x402Version: 2, scheme: 'exact', network: NET, extra: { feePayer: FEE_PAYER } }] }), { status: 200 });
        if (url.endsWith('/verify')) return new Response(JSON.stringify({ isValid: false, invalidReason: 'invalid_sender_signature' }), { status: 200 });
        return new Response(`oops ${FAKE_KEY}`, { status: 500 });
    }) as typeof fetch;
    const c = new FacilitatorClient('https://fac.example/', FAKE_KEY, { fetchImpl });
    assert.equal(await c.feePayer(NET), FEE_PAYER);
    for (const s of seen) {
        assert.equal(s.headers['X-API-Key'], FAKE_KEY);
        assert.equal(Object.keys(s.headers).some((h) => h.toLowerCase() === 'authorization'), false);
    }
    assert.equal(seen[0].url, 'https://fac.example/supported');
    const req = buildRentPaymentRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(1), flat: '3B', period: '2026-12' }, 'rr_0123456789ab');
    const r = rentX402Requirements(req, FEE_PAYER, NET, 300);
    const p = await buildTenantRentPayment(r, { address: TENANT, signer: throwaway() }, 1);
    const v = await c.verify(p, r);
    assert.equal(v.invalidReason, 'invalid_sender_signature');
    const sent = JSON.parse(seen.at(-1)!.body!);
    assert.equal(sent.x402Version, 2);
    assert.ok(sent.paymentPayload.payload.signedTransaction);
    assert.equal(sent.paymentRequirements.extra.feePayer, FEE_PAYER);
    await assert.rejects(c.settle(p, r), (e: Error) => e instanceof FacilitatorError && !e.message.includes(FAKE_KEY) && e.message.includes('***'));
    assert.throws(() => new FacilitatorClient('https://fac.example', ''));
});

test('facilitator client: 401 gives a clear key error', async () => {
    const c = new FacilitatorClient('https://fac.example', FAKE_KEY, { fetchImpl: (async () => new Response('{"success":false,"error":"Unauthorized"}', { status: 401 })) as typeof fetch });
    await assert.rejects(c.supported(), /API key rejected/);
});

test('x402: tenant payload is a sponsored transferWithMemo that passes RentSphere checks', async () => {
    const req = buildRentPaymentRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' }, 'rr_0123456789ab');
    const r = rentX402Requirements(req, FEE_PAYER, NET, 300);
    assert.equal(r.amount, '250000000');
    assert.equal(r.extra.feePayer, FEE_PAYER);
    const p = await buildTenantRentPayment(r, { address: TENANT, signer: throwaway() }, 7);
    const tx = p.payload.signedTransaction;
    assert.equal(tx.version, 1);
    assert.equal(tx.header.sponsor?.account, FEE_PAYER);
    assert.equal(tx.payload.type, 'transferWithMemo');
    assert.equal(decodeTxJsonMemo(tx.payload.memo), req.requirements.extra.memo);
    assert.deepEqual(checkSignedRentTransfer(tx, req, FEE_PAYER), []);
    // Tampering is caught locally.
    assert.match(checkSignedRentTransfer({ ...tx, payload: { ...tx.payload, amount: '1' } }, req, FEE_PAYER).join(), /exactly/);
    assert.match(checkSignedRentTransfer({ ...tx, header: { ...tx.header, sender: LANDLORD } }, req, FEE_PAYER).join(), /tenant/);
    assert.match(checkSignedRentTransfer(tx, req, LANDLORD).join(), /sponsor/);
    const other = await buildTenantRentPayment({ ...r, extra: { ...r.extra, memoCborHex: '6474657374' } }, { address: TENANT, signer: throwaway() }, 7);
    assert.match(checkSignedRentTransfer(other.payload.signedTransaction, req, FEE_PAYER).join(), /memo/);
    assert.deepEqual(decodePaymentHeader(encodePaymentHeader(p)), JSON.parse(JSON.stringify(p)));
});

test('flow.settleX402: verify then settle, receipt with facilitator tx, audit chain ok', async () => {
    const { flow, audit, calls, store } = setup();
    const c = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' });
    assert.ok(c.ok);
    const id = c.request.requirements.extra.requestId;
    const p = await buildTenantRentPayment(await flow.x402Requirements(id), { address: TENANT, signer: throwaway() }, 3);
    const s = await flow.settleX402(id, p);
    assert.equal(s.verification.ok, true, s.verification.reasons.join());
    assert.deepEqual(calls, ['verify', 'settle']);
    assert.equal(s.receipt?.txHash, SETTLED_TX);
    assert.equal(s.receipt?.settledBy, 'facilitator');
    assert.equal(s.receipt?.feePayer, FEE_PAYER);
    assert.equal(store.getRequest(id)?.status, 'paid');
    assert.deepEqual(audit.verifyChain(), { ok: true });
    assert.deepEqual(audit.entries().map((e) => e.action), ['rent_request_created', 'facilitator_verify', 'payment_verified', 'receipt_issued']);
    // Second attempt does not settle again.
    const again = await flow.settleX402(id, p);
    assert.equal(again.verification.ok, false);
    assert.deepEqual(calls, ['verify', 'settle']);
});

test('flow.settleX402: facilitator rejection means no settle and no receipt', async () => {
    const { flow, calls, audit } = setup(fakeFacilitator({ isValid: false, invalidReason: 'insufficient_balance' }));
    const c = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' });
    assert.ok(c.ok);
    const id = c.request.requirements.extra.requestId;
    const p = await buildTenantRentPayment(await flow.x402Requirements(id), { address: TENANT, signer: throwaway() }, 3);
    const s = await flow.settleX402(id, p);
    assert.equal(s.verification.ok, false);
    assert.match(s.verification.reasons.join(), /insufficient_balance/);
    assert.deepEqual(calls, ['verify']);
    assert.equal(s.receipt, undefined);
    assert.equal(audit.entries().at(-1)?.action, 'payment_rejected');
});

test('x402 v2 endpoint: 402 with PAYMENT-REQUIRED, then PAYMENT-SIGNATURE -> 200 + PAYMENT-RESPONSE', async () => {
    const { flow, store } = setup();
    const c = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' });
    assert.ok(c.ok);
    const id = c.request.requirements.extra.requestId;
    const srv = createRentServer(flow, store).listen(0);
    try {
        const base = `http://127.0.0.1:${(srv.address() as { port: number }).port}/rent/${id}`;
        const first = await fetch(base);
        assert.equal(first.status, 402);
        const pr = JSON.parse(Buffer.from(first.headers.get('payment-required')!, 'base64').toString('utf8'));
        assert.equal(pr.x402Version, 2);
        assert.equal(pr.accepts[0].extra.feePayer, FEE_PAYER);
        assert.equal(pr.accepts[0].network, NET);
        const p = await buildTenantRentPayment(pr.accepts[0], { address: TENANT, signer: throwaway() }, 3);
        const second = await fetch(base, { headers: { 'payment-signature': encodePaymentHeader(p) } });
        assert.equal(second.status, 200);
        const resp = JSON.parse(Buffer.from(second.headers.get('payment-response')!, 'base64').toString('utf8'));
        assert.deepEqual(resp, { success: true, transaction: SETTLED_TX, network: NET, payer: TENANT });
    } finally {
        srv.close();
    }
});

test('x402 v2 endpoint: wrong memo is refused before calling the facilitator', async () => {
    const { flow, store, calls } = setup();
    const c = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' });
    assert.ok(c.ok);
    const id = c.request.requirements.extra.requestId;
    const r = await flow.x402Requirements(id);
    const p = await buildTenantRentPayment({ ...r, extra: { ...r.extra, memoCborHex: '6474657374' } }, { address: TENANT, signer: throwaway() }, 3);
    const srv = createRentServer(flow, store).listen(0);
    try {
        const res = await fetch(`http://127.0.0.1:${(srv.address() as { port: number }).port}/rent/${id}`, { headers: { 'payment-signature': encodePaymentHeader(p) } });
        assert.equal(res.status, 402);
        assert.match(((await res.json()) as { reasons: string[] }).reasons.join(), /memo/);
        assert.deepEqual(calls, []);
    } finally {
        srv.close();
    }
});

test('flow.settleX402: stale nonce is refused before /verify and /settle (avoids previously_failed)', async () => {
    const fac = fakeFacilitator();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rentsphere-x402-'));
    const store = new RentStore(dir);
    const audit = new AuditLog(path.join(dir, 'audit.jsonl'));
    const chain: ChainReader = { ...noChain, nextNonce: async () => ({ nonce: 5 }) };
    const flow = new RentFlow(store, audit, limits(), chain, undefined, { facilitator: fac.f, network: NET, maxTimeoutSeconds: 300 });
    const c = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' });
    assert.ok(c.ok);
    const id = c.request.requirements.extra.requestId;
    const stale = await buildTenantRentPayment(await flow.x402Requirements(id), { address: TENANT, signer: throwaway() }, 4);
    const s = await flow.settleX402(id, stale);
    assert.match(s.verification.reasons.join(), /stale nonce/);
    assert.deepEqual(fac.calls, []);
    const fresh = await buildTenantRentPayment(await flow.x402Requirements(id), { address: TENANT, signer: throwaway() }, 5);
    const ok = await flow.settleX402(id, fresh);
    assert.equal(ok.verification.ok, true, ok.verification.reasons.join());
    assert.deepEqual(fac.calls, ['verify', 'settle']);
});

test('checkSignedRentTransfer: refuses an already-expired signed transaction', async () => {
    const req = buildRentPaymentRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(1), flat: '3B', period: '2026-12' });
    const r = rentX402Requirements(req, FEE_PAYER, NET, 300);
    const old = await buildTenantRentPayment(r, { address: TENANT, signer: throwaway() }, 1, new Date(Date.now() - 3600_000));
    assert.match(checkSignedRentTransfer(old.payload.signedTransaction, req, FEE_PAYER).join(), /expired/);
});

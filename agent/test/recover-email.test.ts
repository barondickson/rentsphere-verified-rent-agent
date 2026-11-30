import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AuditLog } from '../src/payments/audit.js';
import { RentFlow } from '../src/payments/flow.js';
import { createRentServer } from '../src/payments/server.js';
import { RentStore } from '../src/payments/store.js';
import { parseRentMemo } from '../src/payments/memo.js';
import { buildReceiptEmail, isValidEmail, resetEmailRateLimits, sendReceiptEmail } from '../src/payments/email.js';
import type { ChainReader } from '../src/payments/verify.js';
import type { RentReceipt } from '../src/payments/types.js';

// Real testnet transfer, 30 Nov 2026 (wallet-proxy /v0/submissionStatus shape).
const TX = 'e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f';
const SENDER = '3Um8vaBVzz8vj5srMMMEpnHrLZXYASzbhcCJqFJdDGq7ZLG8Xm';
const LANDLORD = '3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj';
const MEMO_HEX = '782e52656e745370686572652072656e7420334220323032362d3132207265662072725f343430303634366364613830';

function chain(over: Record<string, unknown> = {}): ChainReader {
    return {
        async submissionStatus() {
            return { status: 'finalized', outcome: 'success', sender: SENDER, to: LANDLORD, amount: '100000000', memo: MEMO_HEX, blockHashes: ['14'.repeat(32)], ...over };
        },
        async findAccountTransaction(_a, h) { return { transactionHash: h, blockHash: '14'.repeat(32), blockTime: 0, details: { type: 'transfer', outcome: 'success' } }; },
    };
}
const lim = (allow: string[], max = 100_000_000n) => ({ maxPerPaymentMicroCcd: max, maxPerDayMicroCcd: 200_000_000n, landlordAllowList: new Set(allow) });
function flow(c: ChainReader, allow = ['*'], max?: bigint) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-rec-'));
    const store = new RentStore(dir);
    return { store, flow: new RentFlow(store, new AuditLog(path.join(dir, 'audit.jsonl')), lim(allow, max), c) };
}

test('parseRentMemo: only the exact RentSphere format', () => {
    assert.deepEqual(parseRentMemo('RentSphere rent 3B 2026-12 ref rr_4400646cda80'), { flat: '3B', period: '2026-12', requestId: 'rr_4400646cda80' });
    assert.equal(parseRentMemo('hello'), null);
    assert.equal(parseRentMemo('RentSphere rent 3B 2026-12 ref rr_XYZ'), null);
});

test('recoverFromChain: real tx gives a receipt from on-chain values; idempotent', async () => {
    const { flow: f } = flow(chain());
    const r = await f.recoverFromChain(TX);
    assert.equal(r.verification.ok, true, r.verification.reasons.join());
    assert.equal(r.receipt?.requestId, 'rr_4400646cda80');
    assert.equal(r.receipt?.amount, '100000000');
    assert.equal(r.receipt?.landlordAccount, LANDLORD);
    assert.equal(r.receipt?.tenantAccount, SENDER);
    assert.equal(r.receipt?.settledBy, 'chain-recovered');
    const again = await f.recoverFromChain(TX);
    assert.equal(again.receipt?.receiptId, r.receipt?.receiptId);
});

test('recoverFromChain: refuses non-RentSphere memo, failed tx, unlisted landlord, over limit, pending', async () => {
    const cases: Array<[ChainReader, string[] | undefined, bigint | undefined, RegExp]> = [
        [chain({ memo: '6568656c6c6f' }), undefined, undefined, /not a RentSphere rent memo/],
        [chain({ outcome: 'reject' }), undefined, undefined, /outcome/],
        [chain(), ['3v1JUB1R1JLFtcKvHqD9QFqe2NXeBF53tp69FLPHYipTjNgLrV'], undefined, /allow list/],
        [chain(), undefined, 10_000_000n, /per-payment/],
        [chain({ status: 'committed' }), undefined, undefined, /not finalized/],
    ];
    for (const [c, allow, max, re] of cases) {
        const { flow: f } = flow(c, allow, max);
        const r = await f.recoverFromChain(TX);
        assert.equal(r.verification.ok, false);
        assert.match(r.verification.reasons.join(), re);
        assert.equal(r.receipt, undefined);
    }
    const { flow: f } = flow(chain());
    assert.equal((await f.recoverFromChain('nothex')).verification.ok, false);
});

test('POST /receipt/verify: 200 + receipt; bad email 400; email unconfigured degrades', async () => {
    resetEmailRateLimits();
    const prev = { k: process.env.RESEND_API_KEY, f: process.env.RECEIPT_FROM_EMAIL };
    delete process.env.RESEND_API_KEY; delete process.env.RECEIPT_FROM_EMAIL;
    const { store, flow: f } = flow(chain());
    const srv = createRentServer(f, store).listen(0);
    try {
        const base = `http://127.0.0.1:${(srv.address() as { port: number }).port}`;
        const post = (b: unknown) => fetch(`${base}/api/receipt/verify`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
        const bad = await post({ txHash: TX, email: 'not-an-email\r\nBcc: x@y.z' });
        assert.equal(bad.status, 400);
        const ok = await post({ txHash: TX.toUpperCase(), email: 'tenant@example.com' });
        assert.equal(ok.status, 200);
        const body = await ok.json() as { receipt: { txHash: string }; email: { sent: boolean; reason: string } };
        assert.equal(body.receipt.txHash, TX);
        assert.equal(body.email.sent, false);
        assert.match(body.email.reason, /not configured/);
        const health = await (await fetch(`${base}/api/health`)).json() as { receiptEmail: boolean };
        assert.equal(health.receiptEmail, false);
    } finally {
        srv.close();
        if (prev.k !== undefined) process.env.RESEND_API_KEY = prev.k;
        if (prev.f !== undefined) process.env.RECEIPT_FROM_EMAIL = prev.f;
    }
});

const receipt: RentReceipt = {
    receiptId: 'rcpt_abc', requestId: 'rr_4400646cda80', txHash: TX, tenantAccount: SENDER, landlordAccount: LANDLORD,
    amount: '100000000', flat: '3B', period: '2026-12', memo: 'RentSphere rent 3B 2026-12 ref rr_4400646cda80',
    paidAt: '2026-11-30T14:56:45.000Z', explorerUrl: `https://ccdexplorer.io/testnet/transaction/${TX}`, auditEntryHash: 'ff'.repeat(32),
};

test('receipt email: fixed content, WAT time, sends via Resend, rate-limited, no key leak', async () => {
    resetEmailRateLimits();
    assert.equal(isValidEmail('a@b.co'), true);
    assert.equal(isValidEmail('a@b'), false);
    assert.equal(isValidEmail('a@b.co,c@d.co'), false);
    const e = buildReceiptEmail(receipt);
    assert.match(e.text, /3:56:45 pm WAT/i);
    assert.match(e.text, new RegExp(TX));
    assert.match(e.text, /100 CCD/);
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchImpl = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response('{"id":"x"}', { status: 200 }); }) as unknown as typeof fetch;
    const env = { RESEND_API_KEY: 'test-key', RECEIPT_FROM_EMAIL: 'RentSphere <receipts@example.com>' };
    assert.deepEqual(await sendReceiptEmail(receipt, 'tenant@example.com', { fetchImpl, env }), { sent: true });
    assert.equal(calls[0].url, 'https://api.resend.com/emails');
    const sent = JSON.parse(String(calls[0].init.body));
    assert.deepEqual(sent.to, ['tenant@example.com']);
    const dup = await sendReceiptEmail(receipt, 'tenant@example.com', { fetchImpl, env });
    assert.equal(dup.sent, false);
    assert.equal(calls.length, 1, 'same receipt + address is not re-sent within 15 min');
    const fail = (async () => new Response('bad key test-key', { status: 401 })) as unknown as typeof fetch;
    const r = await sendReceiptEmail(receipt, 'other@example.com', { fetchImpl: fail, env });
    assert.equal(r.sent, false);
    assert.doesNotMatch(r.reason ?? '', /test-key/);
});

test('receipt email: Resend 403 (test-mode recipient) gives a friendly reason', async () => {
    resetEmailRateLimits();
    const env = { RESEND_API_KEY: 'test-key', RECEIPT_FROM_EMAIL: 'RentSphere <onboarding@resend.dev>' };
    const f403 = (async () => new Response('{"statusCode":403,"message":"You can only send testing emails to your own email address"}', { status: 403 })) as unknown as typeof fetch;
    const r = await sendReceiptEmail(receipt, 'someone@example.com', { fetchImpl: f403, env });
    assert.equal(r.sent, false);
    assert.match(r.reason ?? '', /test mode/);
    assert.match(r.reason ?? '', /receipt is shown on this page/);
});

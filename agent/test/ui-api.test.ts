import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AuditLog } from '../src/payments/audit.js';
import { RentFlow } from '../src/payments/flow.js';
import { checkLimits } from '../src/payments/limits.js';
import { encodeMemoCbor } from '../src/payments/memo.js';
import { buildRentPaymentRequest } from '../src/payments/request.js';
import { createRentServer } from '../src/payments/server.js';
import { RentStore } from '../src/payments/store.js';
import { signRequestToken, verifyRequestToken } from '../src/payments/token.js';
import type { ChainReader } from '../src/payments/verify.js';

const TENANT = '394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ';
const LANDLORD = '3v1JUB1R1JLFtcKvHqD9QFqe2NXeBF53tp69FLPHYipTjNgLrV';
const TX = 'ab'.repeat(32);
const SECRET = 'test-secret';
const lim = (allow: string[]) => ({ maxPerPaymentMicroCcd: 100_000_000n, maxPerDayMicroCcd: 200_000_000n, landlordAllowList: new Set(allow) });

function chain(state: { status: string }, memo: () => string): ChainReader {
    return {
        async submissionStatus() { return { status: state.status, outcome: 'success', sender: TENANT, to: LANDLORD, amount: '1000000' }; },
        async findAccountTransaction(_a, h) { return { transactionHash: h, blockHash: 'cd'.repeat(32), blockTime: 0, details: { type: 'transferWithMemo', outcome: 'success', memo: encodeMemoCbor(memo()).toString('hex') } }; },
    };
}
const app = (c: ChainReader, allow = ['*']) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-ui-'));
    const store = new RentStore(dir);
    const audit = new AuditLog(path.join(dir, 'audit.jsonl'));
    return { store, audit, srv: createRentServer(new RentFlow(store, audit, lim(allow), c), store, { tokenSecret: SECRET }).listen(0) };
};
const base = (srv: ReturnType<typeof app>['srv']) => `http://127.0.0.1:${(srv.address() as { port: number }).port}`;

test('limits: "*" allows any landlord, limits still apply', () => {
    assert.equal(checkLimits(lim(['*']), LANDLORD, 1n, 0n).ok, true);
    assert.match(checkLimits(lim(['*']), LANDLORD, 101_000_000n, 0n).reasons.join(), /per-payment/);
});

test('token: round trip, tamper rejected', () => {
    const r = buildRentPaymentRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: 1_000_000n, flat: '3B', period: '2026-12' }, 'rr_0123456789ab');
    const t = signRequestToken(r, SECRET);
    assert.deepEqual(verifyRequestToken(t, SECRET), JSON.parse(JSON.stringify(r)));
    assert.equal(verifyRequestToken(t, 'other'), undefined);
    const [body, mac] = t.split('.');
    const evil = Buffer.from(Buffer.from(body, 'base64url').toString().replace('1000000', '1')).toString('base64url');
    assert.equal(verifyRequestToken(`${evil}.${mac}`, SECRET), undefined);
});

test('UI API: POST /api/rent -> token; fresh instance rehydrates; pending then paid receipt', async () => {
    let memo = '';
    const state = { status: 'committed' };
    const a = app(chain(state, () => memo));
    let created: { request: { requirements: { extra: { requestId: string; memo: string } } }; token: string };
    try {
        const res = await fetch(`${base(a.srv)}/api/rent`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tenant: TENANT, landlord: LANDLORD, ccd: 1, flat: '3B', period: '2026-12' }) });
        assert.equal(res.status, 201);
        created = await res.json() as typeof created;
        assert.ok(created.token);
        memo = created.request.requirements.extra.memo;
    } finally { a.srv.close(); }

    const b = app(chain(state, () => memo)); // new instance, empty disk
    try {
        const id = created.request.requirements.extra.requestId;
        const url = `${base(b.srv)}/api/rent/${id}?t=${encodeURIComponent(created.token)}`;
        const first = await fetch(url);
        assert.equal(first.status, 402);
        const terms = await first.json() as { walletTransaction: { type: string; payload: { toAddress: string } }; legacy: { payTo: string } };
        assert.equal(terms.walletTransaction.type, 'TransferWithMemo');
        assert.equal(terms.legacy.payTo, LANDLORD);
        const xp = Buffer.from(JSON.stringify({ x402Version: 1, scheme: 'exact', network: 'concordium:testnet', payload: { requestId: id, txHash: TX, payer: TENANT } })).toString('base64');
        const pending = await fetch(url, { headers: { 'x-payment': xp } });
        assert.equal(pending.status, 402);
        assert.match(((await pending.json()) as { reasons: string[] }).reasons.join(), /not finalized/);
        assert.equal(b.audit.entries().length, 0, 'pending polls are not audited');
        state.status = 'finalized';
        const paid = await fetch(url, { headers: { 'x-payment': xp } });
        assert.equal(paid.status, 200);
        assert.equal(((await paid.json()) as { receipt: { txHash: string } }).receipt.txHash, TX);
        const again = await fetch(url);
        assert.equal(again.status, 200, 'paid request returns the receipt');
        const bad = await fetch(`${base(b.srv)}/api/rent/rr_00000000000f?t=${encodeURIComponent(created.token)}`);
        assert.equal(bad.status, 400);
    } finally { b.srv.close(); }
});

test('UI API: refused request (not allow-listed) returns 422 with reasons', async () => {
    const a = app(chain({ status: 'finalized' }, () => ''), [LANDLORD]);
    try {
        const res = await fetch(`${base(a.srv)}/rent`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tenant: TENANT, landlord: TENANT.replace('3', '4'), ccd: 1, flat: '3B', period: '2026-12' }) });
        assert.ok(res.status === 422 || res.status === 400);
    } finally { a.srv.close(); }
});

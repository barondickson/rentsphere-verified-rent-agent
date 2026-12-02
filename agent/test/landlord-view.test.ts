import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AuditLog } from '../src/payments/audit.js';
import { RentFlow } from '../src/payments/flow.js';
import { encodeMemoCbor } from '../src/payments/memo.js';
import { listReceivedPayments, type ReceivedReader } from '../src/payments/received.js';
import { createRentServer } from '../src/payments/server.js';
import { RentStore } from '../src/payments/store.js';
import type { ChainReader } from '../src/payments/verify.js';

const LANDLORD = '3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj';
const PAYER = '394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ';
const h = (c: string) => c.repeat(64);
const memoHex = (t: string) => encodeMemoCbor(t).toString('hex');
const tx = (hash: string, over: Record<string, unknown> = {}) => ({
    transactionHash: hash, blockTime: 1_796_052_894,
    details: { type: 'transfer', outcome: 'success', transferSource: PAYER, transferDestination: LANDLORD, transferAmount: '1000000', ...over },
});

function reader(): ReceivedReader {
    const status: Record<string, object> = {
        [h('a')]: { status: 'finalized', outcome: 'success', sender: PAYER, to: LANDLORD, amount: '1000000', memo: memoHex('RentSphere rent 3B 2026-12 ref rr_0123456789ab') },
        [h('b')]: { status: 'finalized', outcome: 'success', sender: PAYER, to: LANDLORD, amount: '5000000', memo: memoHex('hello, not rent') },
        [h('c')]: { status: 'committed', outcome: 'success', sender: PAYER, to: LANDLORD, amount: '1000000', memo: memoHex('RentSphere rent 4A 2026-12 ref rr_aaaaaaaaaaaa') },
        [h('d')]: { status: 'finalized', outcome: 'success', sender: PAYER, to: LANDLORD, amount: '2500000', memo: memoHex('RentSphere rent 2C 2026-11 ref rr_bbbbbbbbbbbb') },
    };
    return {
        async accountTransactions() {
            return [tx(h('a')), tx(h('b')), tx(h('c')), tx(h('e'), { transferDestination: PAYER }), tx(h('f'), { outcome: 'reject' }), tx(h('d'))] as never;
        },
        async submissionStatus(hash) { if (hash === h('9')) throw new Error('boom'); return (status[hash] ?? { status: 'absent' }) as never; },
    };
}

test('landlord view keeps only finalized incoming RentSphere-memo transfers', async () => {
    const r = await listReceivedPayments(reader(), LANDLORD);
    assert.deepEqual(r.payments.map((p) => p.txHash), [h('a'), h('d')]);
    assert.equal(r.payments[0].requestId, 'rr_0123456789ab');
    assert.equal(r.payments[0].flat, '3B');
    assert.equal(r.payments[0].explorerUrl, `https://ccdexplorer.io/testnet/transaction/${h('a')}`);
    assert.equal(r.totalMicroCcd, '3500000');
});

test('landlord view rejects bad addresses', async () => {
    await assert.rejects(() => listReceivedPayments(reader(), 'nope'), /not a Concordium account address/);
});

test('GET /api/landlord/:account/payments', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-ll-'));
    const store = new RentStore(dir);
    const audit = new AuditLog(path.join(dir, 'audit.jsonl'));
    const chain = {} as ChainReader;
    const srv = createRentServer(new RentFlow(store, audit, { maxPerPaymentMicroCcd: 1n, maxPerDayMicroCcd: 1n, landlordAllowList: new Set() }, chain), store, { received: reader() }).listen(0);
    const base = `http://127.0.0.1:${(srv.address() as { port: number }).port}`;
    try {
        const ok = await fetch(`${base}/api/landlord/${LANDLORD}/payments`);
        assert.equal(ok.status, 200);
        const body = await ok.json() as { network: string; payments: unknown[] };
        assert.equal(body.network, 'testnet');
        assert.equal(body.payments.length, 2);
        assert.equal((await fetch(`${base}/api/landlord/not-an-address/payments`)).status, 400);
        assert.equal((await fetch(`${base}/api/landlord/${LANDLORD}/other`)).status, 404);
        assert.equal((await fetch(`${base}/landlord/${LANDLORD}/payments`, { method: 'POST' })).status, 404);
    } finally { srv.close(); }
});

test('landlord endpoint is off when no reader is configured', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-ll-'));
    const store = new RentStore(dir);
    const srv = createRentServer(new RentFlow(store, new AuditLog(path.join(dir, 'a.jsonl')), { maxPerPaymentMicroCcd: 1n, maxPerDayMicroCcd: 1n, landlordAllowList: new Set() }, {} as ChainReader), store).listen(0);
    try {
        assert.equal((await fetch(`http://127.0.0.1:${(srv.address() as { port: number }).port}/landlord/${LANDLORD}/payments`)).status, 501);
    } finally { srv.close(); }
});

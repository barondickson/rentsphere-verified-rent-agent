import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AuditLog } from '../src/payments/audit.js';
import { RentFlow, type BadgeChecker } from '../src/payments/flow.js';
import { checkLimits, type RentLimits } from '../src/payments/limits.js';
import { decodeMemo, decodeMemoField, encodeMemoCbor } from '../src/payments/memo.js';
import { buildRentPaymentRequest } from '../src/payments/request.js';
import { createRentServer } from '../src/payments/server.js';
import { RentStore } from '../src/payments/store.js';
import { verifyRentPayment, type ChainReader } from '../src/payments/verify.js';

// Public testnet addresses used only as fixtures.
const TENANT = '394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ';
const LANDLORD = '3v1JUB1R1JLFtcKvHqD9QFqe2NXeBF53tp69FLPHYipTjNgLrV';
const TX = 'ab'.repeat(32);
const CCD = (n: number) => BigInt(n * 1_000_000);

const limits = (): RentLimits => ({ maxPerPaymentMicroCcd: CCD(1000), maxPerDayMicroCcd: CCD(2000), landlordAllowList: new Set([LANDLORD]) });

function tmp() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rentsphere-'));
    return { store: new RentStore(dir), audit: new AuditLog(path.join(dir, 'audit.jsonl')) };
}

function fakeChain(over: Partial<{ sender: string; to: string; amount: string; status: string; outcome: string; memo: string | null }> = {}, memoFor?: () => string): ChainReader {
    return {
        async submissionStatus() {
            return { status: over.status ?? 'finalized', outcome: over.outcome ?? 'success', sender: over.sender ?? TENANT, to: over.to ?? LANDLORD, amount: over.amount ?? CCD(250).toString(), blockHashes: ['cd'.repeat(32)] };
        },
        async findAccountTransaction(_a, h) {
            const memo = over.memo === null ? undefined : encodeMemoCbor(over.memo ?? memoFor?.() ?? '').toString('hex');
            return { transactionHash: h, blockHash: 'cd'.repeat(32), blockTime: 0, details: { type: 'transferWithMemo', outcome: 'success', memo } };
        },
    };
}

const goodBadge: BadgeChecker = { checkBadge: async () => ({ badge_valid: true, on_chain: { owner_account: LANDLORD, status: 'Active' } }) };

test('memo CBOR round trip, short and long', () => {
    for (const s of ['hi', 'RentSphere rent 3B 2026-12 ref rr_0123456789ab', 'x'.repeat(200)]) {
        assert.equal(decodeMemo(encodeMemoCbor(s).toString('hex')), s);
    }
    assert.throws(() => encodeMemoCbor('x'.repeat(300)));
});

test('limits: allow list, per payment, per day', () => {
    assert.equal(checkLimits(limits(), LANDLORD, CCD(250), 0n).ok, true);
    assert.match(checkLimits(limits(), TENANT, CCD(250), 0n).reasons.join(), /allow list/);
    assert.match(checkLimits(limits(), LANDLORD, CCD(1500), 0n).reasons.join(), /per-payment/);
    assert.match(checkLimits(limits(), LANDLORD, CCD(900), CCD(1500)).reasons.join(), /daily/);
});

test('request: wallet transaction is a tenant-signed TransferWithMemo to the landlord', () => {
    const r = buildRentPaymentRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' }, 'rr_0123456789ab');
    assert.equal(r.walletTransaction.accountAddress, TENANT);
    assert.equal(r.walletTransaction.type, 'TransferWithMemo');
    assert.equal(r.walletTransaction.payload.toAddress, LANDLORD);
    assert.equal(r.walletTransaction.payload.amount, '250000000');
    assert.equal(decodeMemo(r.walletTransaction.payload.memoCborHex), r.requirements.extra.memo);
    assert.equal(r.requirements.network, 'concordium:testnet');
    assert.throws(() => buildRentPaymentRequest({ tenantAccount: TENANT, landlordAccount: TENANT, amountMicroCcd: 1n, flat: '3B', period: '2026-12' }));
});

test('flow: refuses an invalid landlord badge and logs it', async () => {
    const { store, audit } = tmp();
    const bad: BadgeChecker = { checkBadge: async () => ({ badge_valid: false, on_chain: { status: 'Revoked' } }) };
    const flow = new RentFlow(store, audit, limits(), fakeChain(), bad);
    const r = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12', landlordBadge: 'JyP9X4JLSZPkDsRucnqQz' });
    assert.equal(r.ok, false);
    assert.deepEqual(audit.entries().map((e) => e.action), ['landlord_badge_checked', 'rent_request_refused']);
});

test('flow: happy path issues a receipt; audit chain verifies', async () => {
    const { store, audit } = tmp();
    let memo = '';
    const flow = new RentFlow(store, audit, limits(), fakeChain({}, () => memo), goodBadge);
    const r = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12', landlordBadge: 'JyP9X4JLSZPkDsRucnqQz' });
    assert.ok(r.ok);
    memo = r.request.requirements.extra.memo;
    const s = await flow.settle(r.request.requirements.extra.requestId, TX);
    assert.equal(s.verification.ok, true, s.verification.reasons.join());
    assert.equal(s.receipt?.explorerUrl, `https://ccdexplorer.io/testnet/transaction/${TX}`);
    assert.deepEqual(audit.verifyChain(), { ok: true });
    // Daily limit now counts this payment.
    assert.equal(store.paidTodayBy(TENANT), CCD(250));
});

test('flow: rejects wrong recipient, short amount, wrong memo, not finalized', async () => {
    for (const [over, re] of [
        [{ to: TENANT }, /recipient/],
        [{ amount: CCD(10).toString() }, /less than/],
        [{ memo: 'something else' }, /memo/],
        [{ status: 'committed' }, /not finalized/],
    ] as const) {
        const { store, audit } = tmp();
        const flow = new RentFlow(store, audit, limits(), fakeChain(over as never));
        const r = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' });
        assert.ok(r.ok);
        const s = await flow.settle(r.request.requirements.extra.requestId, TX);
        assert.equal(s.verification.ok, false);
        assert.match(s.verification.reasons.join(), re);
        assert.equal(s.receipt, undefined);
    }
});

test('x402 endpoint: 402 first, then 200 + receipt with a valid X-PAYMENT', async () => {
    const { store, audit } = tmp();
    let memo = '';
    const flow = new RentFlow(store, audit, limits(), fakeChain({}, () => memo));
    const r = await flow.createRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: CCD(250), flat: '3B', period: '2026-12' });
    assert.ok(r.ok);
    memo = r.request.requirements.extra.memo;
    const id = r.request.requirements.extra.requestId;
    const srv = createRentServer(flow, store).listen(0);
    try {
        const port = (srv.address() as { port: number }).port;
        const first = await fetch(`http://127.0.0.1:${port}/rent/${id}`);
        assert.equal(first.status, 402);
        const body = (await first.json()) as { accepts: Array<{ payTo: string }> };
        assert.equal(body.accepts[0].payTo, LANDLORD);
        const xp = Buffer.from(JSON.stringify({ x402Version: 1, scheme: 'exact', network: 'concordium:testnet', payload: { requestId: id, txHash: TX, payer: TENANT } })).toString('base64');
        const second = await fetch(`http://127.0.0.1:${port}/rent/${id}`, { headers: { 'x-payment': xp } });
        assert.equal(second.status, 200);
        assert.ok(second.headers.get('x-payment-response'));
    } finally {
        srv.close();
    }
});


// Real testnet TransferWithMemo (30 Nov 2026): 100 CCD from the tenant wallet to the demo landlord.
// On-chain hash e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f.
// wallet-proxy /v0/submissionStatus returns this CBOR-hex memo; /v0/accTransactions omits it.
const REAL_MEMO_HEX = '782e52656e745370686572652072656e7420334220323032362d3132207265662072725f343430303634366364613830';
const REAL_MEMO = 'RentSphere rent 3B 2026-12 ref rr_4400646cda80';
const REAL_TX = 'e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f';
const REAL_TENANT = '3Um8vaBVzz8vj5srMMMEpnHrLZXYASzbhcCJqFJdDGq7ZLG8Xm';
const REAL_LANDLORD = '3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj';

test('decodeMemo: real testnet memo bytes from wallet-proxy submissionStatus', () => {
    assert.equal(decodeMemo(REAL_MEMO_HEX), REAL_MEMO);
    assert.equal(decodeMemoField(REAL_MEMO_HEX), REAL_MEMO);
    const prefixed = Buffer.concat([Buffer.from([0x00, Buffer.from(REAL_MEMO_HEX, 'hex').length]), Buffer.from(REAL_MEMO_HEX, 'hex')]);
    assert.equal(decodeMemoField(prefixed.toString('hex')), REAL_MEMO);
});

test('verify: uses submissionStatus memo when account history omits it (live wallet-proxy shape)', async () => {
    const req = buildRentPaymentRequest(
        { tenantAccount: REAL_TENANT, landlordAccount: REAL_LANDLORD, amountMicroCcd: 100_000_000n, flat: '3B', period: '2026-12' },
        'rr_4400646cda80',
    );
    assert.equal(req.requirements.extra.memo, REAL_MEMO);
    const chain: ChainReader = {
        async submissionStatus() {
            return {
                status: 'finalized',
                outcome: 'success',
                sender: REAL_TENANT,
                to: REAL_LANDLORD,
                amount: '100000000',
                memo: REAL_MEMO_HEX,
                blockHashes: ['14fd3526ae06a70a1a990b100e3dcc73d11b055af8986c1b442b1f428b3a48ee'],
            };
        },
        async findAccountTransaction(_a, h) {
            // Real /v0/accTransactions shape for this tx: type "transfer", no memo field.
            return { transactionHash: h, blockHash: '14fd3526ae06a70a1a990b100e3dcc73d11b055af8986c1b442b1f428b3a48ee', blockTime: 1796050605.653, details: { type: 'transfer', outcome: 'success' } };
        },
    };
    const v = await verifyRentPayment(req, REAL_TX, chain);
    assert.equal(v.ok, true, v.reasons.join());
    assert.equal(v.observed?.memo, REAL_MEMO);

    const wrong = buildRentPaymentRequest(
        { tenantAccount: REAL_TENANT, landlordAccount: REAL_LANDLORD, amountMicroCcd: 100_000_000n, flat: '3B', period: '2026-12' },
        'rr_ffffffffffff',
    );
    const bad = await verifyRentPayment(wrong, REAL_TX, chain);
    assert.equal(bad.ok, false);
    assert.match(bad.reasons.join(), /memo does not match the request reference/);
});

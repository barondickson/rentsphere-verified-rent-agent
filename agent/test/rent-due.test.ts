import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LANDLORD, parseRentDue, rentDuePath, validateRentDue } from '../../ui/src/lib/rentDue.ts';

const d = { landlord: DEFAULT_LANDLORD, amount: '12.5', note: '3B', period: '2026-12' };

test('rent due: link round trip prefills landlord, amount, note and month', () => {
    const path = rentDuePath(d);
    assert.ok(path.startsWith('/pay?'));
    assert.deepEqual(parseRentDue(path.slice(path.indexOf('?'))), { landlord: DEFAULT_LANDLORD, amount: '12.5', note: '3B', period: '2026-12' });
});

test('rent due: validation', () => {
    assert.equal(validateRentDue(d), undefined);
    assert.match(validateRentDue({ ...d, landlord: 'abc' })!, /50-character/);
    assert.match(validateRentDue({ ...d, amount: '0' })!, /positive/);
    assert.match(validateRentDue({ ...d, note: 'a/b<script>' })!, /simple characters/);
    assert.match(validateRentDue({ ...d, period: '' })!, /month/);
});

test('rent due: junk in the query is ignored, not trusted', () => {
    assert.deepEqual(parseRentDue('?landlord=evil&amount=-5&note=%3Cb%3E&period=soon'), {});
    assert.deepEqual(parseRentDue('?flat=2C'), { note: '2C' });
});

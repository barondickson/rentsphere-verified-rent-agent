import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { buildRentPaymentRequest } from '../src/payments/request.js';
import { checkSignedRentTransfer, decodePaymentHeader, rentX402Requirements } from '../src/payments/x402.js';
// The Pay page's in-browser signer (ui/src/lib). Only @concordium/web-sdk, no DOM.
import { buildSponsoredRentPayment, encodePaymentHeader, explainFacilitatorError, loadTestnetSigner } from '../../ui/src/lib/sponsoredPayment.ts';

const TENANT = '394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ';
const LANDLORD = '3v1JUB1R1JLFtcKvHqD9QFqe2NXeBF53tp69FLPHYipTjNgLrV';
const FEE_PAYER = '3U1m4EhpixbWB3d4qqNZkTzapzcWFjVobwkV1kEyLjiQFGGrS1';
const NET = 'ccd:4221332d34e1694168c2a0c0b3fd0f27';

// Synthetic export with a RANDOM throwaway key (nobody's real key), shaped like a Concordium wallet export.
const fakeExport = (environment: string) => JSON.stringify({
    type: 'concordium-browser-wallet-account', v: 0, environment,
    value: { address: TENANT, credentials: { 0: 'aa'.repeat(48) }, accountKeys: { threshold: 1, keys: { 0: { threshold: 1, keys: { 0: { signKey: crypto.randomBytes(32).toString('hex'), verifyKey: '00'.repeat(32) } } } } } },
});

test('Pay page signer: testnet export only', () => {
    assert.throws(() => loadTestnetSigner(fakeExport('mainnet')), /TESTNET/);
    assert.throws(() => loadTestnetSigner('{"nope":1}'), /isn't a Concordium wallet key export/);
    assert.throws(() => loadTestnetSigner('%PDF-1.4 binary'), /In the Concordium Wallet, export your testnet account key/);
    assert.equal(loadTestnetSigner(fakeExport('testnet')).address, TENANT);
});

test('Pay page signer: sponsored, sender-signed transfer that the Rent Agent accepts', async () => {
    const req = buildRentPaymentRequest({ tenantAccount: TENANT, landlordAccount: LANDLORD, amountMicroCcd: 1_500_000n, flat: '3B', period: '2026-12' });
    const requirements = rentX402Requirements(req, FEE_PAYER, NET, 300);
    const tenant = loadTestnetSigner(fakeExport('testnet'));
    const p = await buildSponsoredRentPayment(JSON.parse(JSON.stringify(requirements)), tenant, 9n);
    const tx = p.payload.signedTransaction;
    assert.equal(tx.version, 1);
    assert.equal(tx.header.sponsor.account, FEE_PAYER);
    assert.equal(Number(tx.header.nonce), 9);
    assert.equal(tx.signatures.sponsor, undefined, 'sponsor slot must be left empty for the facilitator');
    assert.deepEqual(checkSignedRentTransfer(tx, req, FEE_PAYER), []);
    assert.deepEqual(decodePaymentHeader(encodePaymentHeader(p)), JSON.parse(JSON.stringify(p)));
});

test('Pay page: previously_failed is explained in plain words', () => {
    assert.match(explainFacilitatorError('facilitator settle: previously_failed'), /nonce/);
});

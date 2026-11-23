/**
 * TENANT-SIDE demo client (testnet only). NOT part of the Rent Agent, which holds no key.
 *
 * Plays the tenant's wallet for a demo: fetches the 402 from the rent endpoint, builds the sponsored
 * TransferWithMemo (facilitator = fee payer), signs it with a TESTNET tenant key export, and retries the
 * request with the PAYMENT-SIGNATURE header. The facilitator pays the fee, so the tenant only needs
 * the rent amount in test CCD.
 *
 *   npm run tenant:pay -- --url http://localhost:8402/rent/rr_xxxxxxxxxxxx --wallet /path/outside/repo/tenant.export
 *
 * --wallet: a Concordium wallet/key export JSON for a TESTNET account (keep it outside the repo).
 */
import fs from 'node:fs';
import { buildAccountSigner, parseWallet } from '@concordium/web-sdk';
import type { X402Requirements } from '../src/payments/facilitator.js';
import { encodePaymentHeader } from '../src/payments/x402.js';
import { buildTenantRentPayment } from '../src/payments/x402-tenant.js';
import { WalletProxy } from '../src/walletProxy.js';

const args = process.argv.slice(2);
const flag = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const url = flag('url');
const walletPath = flag('wallet');
if (!url || !walletPath) throw new Error('usage: npm run tenant:pay -- --url <rent endpoint> --wallet <testnet export json>');

const wallet = parseWallet(fs.readFileSync(walletPath, 'utf8'));
if (wallet.environment && wallet.environment !== 'testnet') throw new Error('tenant:pay is testnet only');
const signer = buildAccountSigner(wallet);
const address = wallet.value.address;

const first = await fetch(url);
if (first.status !== 402) throw new Error(`expected 402, got ${first.status}: ${await first.text()}`);
const body = (await first.json()) as { x402Version: number; accepts: X402Requirements[] };
if (body.x402Version !== 2) throw new Error('endpoint is not in x402 v2 (facilitator) mode');
const requirements = body.accepts[0];
console.log(`paying ${Number(requirements.amount) / 1e6} CCD to ${requirements.payTo}, fee sponsored by ${requirements.extra.feePayer}`);

const { nonce } = await new WalletProxy(process.env.WALLET_PROXY_URL ?? 'https://wallet-proxy.testnet.concordium.com').nextNonce(address);
const payment = await buildTenantRentPayment(requirements, { address, signer }, nonce);
const second = await fetch(url, { headers: { 'payment-signature': encodePaymentHeader(payment) } });
console.log(second.status, JSON.stringify(await second.json(), null, 2));
const pr = second.headers.get('payment-response');
if (pr) console.log('PAYMENT-RESPONSE:', Buffer.from(pr, 'base64').toString('utf8'));
if (second.status !== 200) process.exitCode = 2;

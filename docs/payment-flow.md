# Tenant-signed rent payment flow (x402-style, testnet)

Design approved by Baron, 23 Nov 2026: **the Rent Agent holds no payment key.** The agent prepares and checks; the tenant signs each rent payment in their own Concordium Browser Wallet.

## Who does what

| Step | Who | What |
|---|---|---|
| 1. Request | Rent Agent (`agent/src/payments/flow.ts` `createRequest`) | Checks RentSphere limits (allow list, per payment, per day) and the landlord agent's Verified by Concordium badge over the hosted MCP (`check_badge`: valid, Active, owned by the landlord account). Builds x402-style payment requirements and the exact `TransferWithMemo` the tenant will sign. Memo: `RentSphere rent <flat> <period> ref <requestId>` (CBOR text) binds the on-chain transfer to our record. Audit entry written |
| 2. 402 | x402 endpoint (`payments/server.ts`) | `GET /rent/<requestId>` answers **402** with `accepts` (requirements) and `walletTransaction` |
| 3. Sign | **Tenant**, in their own wallet | RentSphere UI calls the Browser Wallet `sendTransaction` with the prepared transfer. The tenant sees amount, landlord and memo, and approves. The wallet submits it to the chain |
| 4. Pay proof | RentSphere UI | Repeats `GET /rent/<requestId>` with `X-PAYMENT` = base64 JSON `{x402Version:1, scheme:"exact", network:"concordium:testnet", payload:{requestId, txHash, payer}}` |
| 5. Verify | Rent Agent (`payments/verify.ts`), acting as the facilitator | Via the testnet wallet-proxy (HTTPS): tx is **finalized**, outcome success, sender = tenant, recipient = landlord, amount ≥ rent, memo matches (memo is read from `/v0/submissionStatus`; `/v0/accTransactions` omits it). Fallback path; with the facilitator key set, see the hosted facilitator section below |
| 6. Receipt + audit | Rent Agent | Receipt with CCDExplorer link (`https://ccdexplorer.io/testnet/transaction/<hash>`), request marked paid, audit entries `payment_verified` and `receipt_issued`. Endpoint answers **200** + `X-PAYMENT-RESPONSE` |

Refusals (over limit, landlord not allow-listed, badge invalid or not owned by the landlord, wrong recipient, short amount, wrong memo, not finalized) are also written to the audit log.

## Hosted x402 facilitator (live on testnet, 23 Nov 2026)

With `CONCORDIUM_X402_FACILITATOR_KEY` set in `agent/.env` (git-ignored; template in `agent/.env.example`), the endpoint runs **x402 v2, scheme `exact`** against Concordium's hosted facilitator `https://x402-facilitator.testnet.concordium.com`. Every call sends `X-API-Key: <key>` (Bearer is rejected with 401). Without a key it falls back to the self-verify flow above.

| Step | Who | What |
|---|---|---|
| 402 | Rent endpoint | `GET /rent/<id>` answers 402 with body + `PAYMENT-REQUIRED` header. `accepts[0]` = `{scheme:"exact", network:"ccd:4221332d34e1694168c2a0c0b3fd0f27", amount:<microCCD>, asset:"CCD", payTo:<landlord>, maxTimeoutSeconds:300, extra:{feePayer, requestId, memo, memoCborHex, ...}}`. `feePayer` comes from the facilitator's `/supported` (currently `3U1m4EhpixbWB3d4qqNZkTzapzcWFjVobwkV1kEyLjiQFGGrS1`) |
| Sign | **Tenant** | Builds a **sponsored** `TransferWithMemo` (account transaction v1) of exactly the rent to the landlord, sponsor = `feePayer`, memo = `memoCborHex`, and signs as sender only. Helper: `buildTenantRentPayment` in `agent/src/payments/x402.ts`. Sends it as base64 JSON in `PAYMENT-SIGNATURE` (or `X-PAYMENT`) |
| Check | Rent Agent | `checkSignedRentTransfer`: v1, sender = tenant on the request, sponsor = feePayer, recipient = landlord, exact amount, memo matches, request not expired |
| Verify + settle | Facilitator (`agent/src/payments/facilitator.ts`) | `/verify` (signature against on-chain keys, nonce, balance, expiry, amount, payee, sponsor), then `/settle`: co-signs as sponsor, pays the fee, submits, waits for finality |
| Receipt | Rent Agent | Receipt (`settledBy: "facilitator"`, `feePayer`), audit `facilitator_verify`, `payment_verified`, `receipt_issued`; 200 + `PAYMENT-RESPONSE` `{success, transaction, network, payer}` |

The tenant pays **no CCD fee**; the agent still holds **no key**.

```bash
cd agent
npm run x402:check     # live: /supported + a /verify probe signed by a throwaway key (expects invalid_sender_signature). Spends nothing
npm run rent:server    # prints "payments: x402 v2 via hosted facilitator ..." when the key is set
npm run tenant:pay -- --url http://localhost:8402/rent/<id> --wallet <testnet tenant export, outside the repo>   # tenant-side demo client
```

Note: the facilitator remembers failed **settlements** per sender + nonce (`previously_failed`). `x402:check` only calls `/verify`, with a public fixture sender. The agent also refuses a stale nonce (via wallet-proxy `/v0/accNonce`) or an expired signed transaction before calling `/verify` or `/settle`. The Pay page's fee-free option (tenant signs in the browser, facilitator pays the fee) is described in `docs/pay-rent-ui.md`.

## Audit log (EU AI Act Art. 12 style)

`agent/.data/audit.jsonl` (git-ignored, off chain). Each entry: sequence, time, action, agent, who authorised it (tenant account), request ID, details (public addresses, amounts, yes/no results, tx hash, reasons), random nonce, previous hash, own SHA-256. `npm run audit:verify` rechecks the chain. No personal data. Later: anchor a periodic head hash on chain (`registerData`), signed by the owner or a sponsor.

## Rails

`agent/src/payments/limits.ts`: per payment, per day, landlord allow list. **These are RentSphere limits in our code, not Protocol-Level Locks** (Locks are on Concordium's roadmap, not live). Env: `RENT_MAX_PER_PAYMENT_CCD`, `RENT_MAX_PER_DAY_CCD`, `RENT_LANDLORD_ALLOWLIST`.

## Commands

```bash
cd agent
npm test                                     # 18 tests: memo, limits, request, badge gate, verify, x402 endpoint
RENT_LANDLORD_ALLOWLIST=<landlord> npm run rent:request -- --tenant <addr> --landlord <addr> --ccd 250 --flat 3B --period 2026-12 [--badge <token address>]
npm run rent:server                          # http://localhost:8402/rent/<requestId>
npm run rent:settle -- <requestId> <txHash>  # verify + receipt without the HTTP layer
npm run audit:verify
```

## Browser Wallet call (UI side, to build next)

```ts
import { detectConcordiumProvider } from '@concordium/browser-wallet-api-helpers';
import { AccountAddress, AccountTransactionType, CcdAmount, DataBlob } from '@concordium/web-sdk';

const provider = await detectConcordiumProvider();
const tx = rentRequest.walletTransaction; // from the 402 response
const txHash = await provider.sendTransaction(
    AccountAddress.fromBase58(tx.accountAddress),
    AccountTransactionType.TransferWithMemo,
    {
        amount: CcdAmount.fromMicroCcd(BigInt(tx.payload.amount)),
        toAddress: AccountAddress.fromBase58(tx.payload.toAddress),
        memo: new DataBlob(Buffer.from(tx.payload.memoCborHex, 'hex')),
    },
);
// then GET /rent/<requestId> with the X-PAYMENT header
```

## Not done yet

- Fee sponsorship for wallet-popup payments: Concordium wallets only sign sponsor-first and submit themselves, so they cannot feed the x402 facilitator; see [pay-rent-ui.md](pay-rent-ui.md). The UI pay flow (plain transfer + on-chain verification) is live.
- Tenant 18+ Verify and Access proof as a precondition (Verify and Pay).
- Paying in a PLT (EU demo stablecoin) instead of CCD.
- On-chain anchor of the audit head hash.
- Live paid run: needs a tenant testnet account that can sign a sponsored transfer (holding at least the rent in test CCD) and a landlord account (demo landlord: `3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj`, testnet).

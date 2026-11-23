# Tenant-signed rent payment flow (x402-style, testnet)

Design approved by Baron, 23 Nov 2026: **the Rent Agent holds no payment key.** The agent prepares and checks; the tenant signs each rent payment in their own Concordium Browser Wallet.

## Who does what

| Step | Who | What |
|---|---|---|
| 1. Request | Rent Agent (`agent/src/payments/flow.ts` `createRequest`) | Checks RentSphere limits (allow list, per payment, per day) and the landlord agent's Verified by Concordium badge over the hosted MCP (`check_badge`: valid, Active, owned by the landlord account). Builds x402-style payment requirements and the exact `TransferWithMemo` the tenant will sign. Memo: `RentSphere rent <flat> <period> ref <requestId>` (CBOR text) binds the on-chain transfer to our record. Audit entry written |
| 2. 402 | x402 endpoint (`payments/server.ts`) | `GET /rent/<requestId>` answers **402** with `accepts` (requirements) and `walletTransaction` |
| 3. Sign | **Tenant**, in their own wallet | RentSphere UI calls the Browser Wallet `sendTransaction` with the prepared transfer. The tenant sees amount, landlord and memo, and approves. The wallet submits it to the chain |
| 4. Pay proof | RentSphere UI | Repeats `GET /rent/<requestId>` with `X-PAYMENT` = base64 JSON `{x402Version:1, scheme:"exact", network:"concordium:testnet", payload:{requestId, txHash, payer}}` |
| 5. Verify | Rent Agent (`payments/verify.ts`), acting as the facilitator | Via the testnet wallet-proxy (HTTPS): tx is **finalized**, outcome success, sender = tenant, recipient = landlord, amount ≥ rent, memo matches. Swappable for Concordium's hosted x402 facilitator once we have the API key |
| 6. Receipt + audit | Rent Agent | Receipt with CCDExplorer link (`https://ccdexplorer.io/testnet/transaction/<hash>`), request marked paid, audit entries `payment_verified` and `receipt_issued`. Endpoint answers **200** + `X-PAYMENT-RESPONSE` |

Refusals (over limit, landlord not allow-listed, badge invalid or not owned by the landlord, wrong recipient, short amount, wrong memo, not finalized) are also written to the audit log.

## Audit log (EU AI Act Art. 12 style)

`agent/.data/audit.jsonl` (git-ignored, off chain). Each entry: sequence, time, action, agent, who authorised it (tenant account), request ID, details (public addresses, amounts, yes/no results, tx hash, reasons), random nonce, previous hash, own SHA-256. `npm run audit:verify` rechecks the chain. No personal data. Later: anchor a periodic head hash on chain (`registerData`), signed by the owner or a sponsor.

## Rails

`agent/src/payments/limits.ts`: per payment, per day, landlord allow list. **These are RentSphere limits in our code, not Protocol-Level Locks** (Locks are on Concordium's roadmap, not live). Env: `RENT_MAX_PER_PAYMENT_CCD`, `RENT_MAX_PER_DAY_CCD`, `RENT_LANDLORD_ALLOWLIST`.

## Commands

```bash
cd agent
npm test                                     # 7 tests: memo, limits, request, badge gate, verify, x402 endpoint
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

- UI wiring (Pay rent button, wallet call, receipt screen).
- Hosted x402 facilitator (waiting for Concordium's API key) and sponsored fees (tenant still pays the small CCD fee on testnet).
- Tenant 18+ Verify and Access proof as a precondition (Verify and Pay).
- Paying in a PLT (EU demo stablecoin) instead of CCD.
- On-chain anchor of the audit head hash.
- Live end-to-end run: needs a tenant account with test CCD and a landlord account (Baron's account can act as tenant; a second test account as landlord).

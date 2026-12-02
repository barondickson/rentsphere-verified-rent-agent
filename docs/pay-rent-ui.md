# Pay rent from the browser (testnet)

Live: https://rentsphere-pay-barondixon-technologies.vercel.app/pay (Vercel project `rentsphere-pay`). Step-by-step for external testers: [tester-guide.md](tester-guide.md).

## Flow
1. **Connect Concordium Wallet** (Browser Wallet extension, set to Testnet). The page checks the wallet's chain is testnet.
2. **Rent details**: landlord testnet address (demo landlord: `3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj`), amount (CCD), flat, period. **Get payment terms** calls `POST /api/rent`; the Rent Agent applies its limits (and badge gate if a badge is given) and returns the request plus an HMAC-signed token.
3. The page calls `GET /api/rent/<id>` and shows the **402 payment terms**: amount, landlord, your account, memo, request id, expiry.
4. **Or pay with Concordium Wallet (you pay the small fee)** (labelled **Pay rent** when no facilitator is configured) opens the wallet popup with the exact `TransferWithMemo` (`walletTransaction` in the 402). You approve; the wallet signs and submits it.
5. The page sends `X-PAYMENT` with the tx hash and retries until the Rent Agent sees the transfer **finalized** (sender, landlord, amount, memo all checked via the wallet-proxy), then shows the **receipt** and a CCDExplorer link.

## Landlord tools (added 3 Dec 2026, testnet only)
- **Payments received**: `https://rentsphere-pay-barondixon-technologies.vercel.app/pay/received` (optional `?account=<testnet address>`, default is the demo landlord). Calls `GET /api/landlord/<account>/payments`, which reads the landlord account's public history from the wallet-proxy and keeps only finalized, successful incoming transfers whose memo is a RentSphere rent memo. Each row shows amount, payer, flat, month, memo, time and a CCDExplorer link. No login, nothing from RentSphere's own store, so it also works on stateless hosting. It looks at the latest 100 account transactions (up to 40 incoming transfers are checked for a memo), is cached about 20 seconds and rate-limited per IP. It lists what is on chain, so a transfer with a RentSphere-style memo that did not come through the Rent Agent also shows up.
- **Rent due request**: `https://rentsphere-pay-barondixon-technologies.vercel.app/pay/request`. The landlord enters amount, a flat or note and the month, and gets a shareable link and a QR code (drawn in the browser). The link only prefills the pay page, for example `https://rentsphere-pay-barondixon-technologies.vercel.app/pay?landlord=3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj&amount=1&note=3B&period=2026-12`. The tenant opens it, connects their own wallet and gets payment terms as usual, so the allow list, limits and the amount are still enforced by the Rent Agent. The note and month go into the memo (`RentSphere rent <note> <month> ref <request id>`); the request id part is created when the tenant asks for terms, so it cannot be in the link. The prefilled fields stay editable.

## Fee-free payment: the facilitator pays the network fee (sponsored transactions, Protocol 10)
When the Rent Agent has `CONCORDIUM_X402_FACILITATOR_KEY`, the 402 offers x402 v2 `exact` terms with `extra.feePayer` (the facilitator account, `3U1m4EhpixbWB3d4qqNZkTzapzcWFjVobwkV1kEyLjiQFGGrS1` on testnet) and the page shows **Pay fee-free (testnet demo)**:
1. The tenant picks their own **testnet** wallet key export file. The page reads it in the tab only (never uploaded, never saved; mainnet exports and exports for another account are refused).
2. The page reads the account's next nonce from the testnet wallet-proxy, builds a v1 sponsored `TransferWithMemo` (landlord, exact amount, request memo, sponsor = feePayer) and signs it **as sender only** (`ui/src/lib/sponsoredPayment.ts`).
3. It sends the payload as `PAYMENT-SIGNATURE`. The Rent Agent checks sender, landlord, amount, memo, sponsor, expiry and the **nonce** (a stale nonce is refused before any facilitator call), then the facilitator runs `/verify` and `/settle`: it adds the sponsor signature, submits, waits for finality and **pays the fee**. The receipt shows the sponsor.

The **Pay with Concordium Wallet** button stays as the alternative: a normal wallet transfer where the tenant pays the small fee.

### Why a key file and not the wallet popup (checked 25 Nov 2026)
The x402 `exact` scheme for Concordium needs a transaction signed by the sender **only**; the facilitator then co-signs as sponsor and submits. No Concordium wallet can sign without sending:
- Browser Wallet (source HEAD 4b9868b, 5 Nov 2026): only `sendSponsoredTransaction`, which is sponsor-first (`SendSponsoredTransaction.tsx`: `signAndFinalize` then `sendTransaction`). `signMessage` prefixes the bytes, so it cannot produce a transaction signature.
- WalletConnect (mobile wallets, `concordium-dapp-libraries`): only `sign_and_send_transaction` and `sign_message`.
- The hosted facilitator has no sponsor-first endpoint (only `/verify` and `/settle` for sender-signed transactions).
So the key-file path is a **testnet-only** demo. For production, a wallet "sign only" method (or a sponsor-first facilitator endpoint) is needed.

### `previously_failed`
The facilitator remembers a failed settlement per sender + nonce and will not retry it. Mitigations: the nonce is read fresh right before signing; the agent refuses stale nonces and expired transactions locally; `/verify` must pass before `/settle`. If it still happens, the account's nonce has to move on (any other transaction from the account, e.g. the wallet button), then pay again.

## Deploy
`./scripts/build-vercel.sh` builds `vercel-deploy/` (static UI in `public/`, bundled API in `api/rent.mjs`, `vercel.json`); upload with the Vercel CLI or API, no build step on Vercel.
Server-only env vars on the Vercel project: `RENT_TOKEN_SECRET` (set), `CONCORDIUM_X402_FACILITATOR_KEY` (enables fee-free payments; add it in the Vercel dashboard as Sensitive), `RENT_LANDLORD_ALLOWLIST` (`*` = any landlord, testnet demo), `RENT_MAX_PER_PAYMENT_CCD=100`, `RENT_MAX_PER_DAY_CCD=200`, `AGENT_DATA_DIR=/tmp/rentsphere`.
Serverless note: requests travel as signed tokens; receipts and the audit log live in the function's `/tmp`, so they are per-instance and short-lived, and the daily limit is per-instance. Persistent storage is a follow-up.

Landlord allow list: the live project still uses `*` (any landlord) so testers can use their own landlord account. Tightening it to the demo landlord is a one-line env change on the Vercel project (`RENT_LANDLORD_ALLOWLIST`) and does not break prefilled links for that landlord, but it would block links for any other landlord, so it was left as is for the 5 Dec testing.

Local: `cd agent && npm run rent:server` and `cd ui && npm run dev` (Vite proxies `/api` to port 8402), open http://localhost:5173/pay.

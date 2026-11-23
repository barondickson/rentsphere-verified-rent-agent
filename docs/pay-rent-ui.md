# Pay rent from the browser (testnet)

Live: https://rentsphere-pay-barondixon-technologies.vercel.app/pay (Vercel project `rentsphere-pay`).

## Flow
1. **Connect Concordium Wallet** (Browser Wallet extension, set to Testnet). The page checks the wallet's chain is testnet.
2. **Rent details**: landlord testnet address, amount (CCD), flat, period. **Get payment terms** calls `POST /api/rent`; the Rent Agent applies its limits (and badge gate if a badge is given) and returns the request plus an HMAC-signed token.
3. The page calls `GET /api/rent/<id>` and shows the **402 payment terms**: amount, landlord, your account, memo, request id, expiry.
4. **Pay rent** opens the wallet popup with the exact `TransferWithMemo` (`walletTransaction` in the 402). You approve; the wallet signs and submits it.
5. The page sends `X-PAYMENT` with the tx hash and retries until the Rent Agent sees the transfer **finalized** (sender, landlord, amount, memo all checked via the wallet-proxy), then shows the **receipt** and a CCDExplorer link.

## Why the wallet path is not fee-sponsored
Concordium's hosted x402 facilitator (`exact` scheme) needs a transaction signed by the sender **only**, which it then co-signs as sponsor and submits.
Concordium wallets do not offer that: the Browser Wallet's `sendSponsoredTransaction` (and WalletConnect's `sign_and_send_sponsored_transaction` for the mobile wallets) expect the **sponsor to sign first**, then the wallet adds the sender signature and submits it itself (checked in `concordium-browser-wallet` source, `SendSponsoredTransaction.tsx`: `signAndFinalize` then `sendTransaction`). There is no sign-only method.
So: wallet popups use a normal transfer (tenant pays a small CCD fee) and the agent verifies on chain; programmatic tenants (agents with their own key) use x402 v2 via the facilitator (`npm run tenant:pay`). Sponsored fees for wallet users would need a sponsor-first service holding a funded sponsor key, which this design deliberately avoids.

## Deploy
`./scripts/build-vercel.sh` builds `vercel-deploy/` (static UI in `public/`, bundled API in `api/rent.mjs`, `vercel.json`); upload with the Vercel CLI or API, no build step on Vercel.
Server-only env vars on the Vercel project: `RENT_TOKEN_SECRET` (set), `CONCORDIUM_X402_FACILITATOR_KEY` (optional, enables x402 v2 for agent clients; add it in the Vercel dashboard as Sensitive), `RENT_LANDLORD_ALLOWLIST` (`*` = any landlord, testnet demo), `RENT_MAX_PER_PAYMENT_CCD=100`, `RENT_MAX_PER_DAY_CCD=200`, `AGENT_DATA_DIR=/tmp/rentsphere`.
Serverless note: requests travel as signed tokens; receipts and the audit log live in the function's `/tmp`, so they are per-instance and short-lived, and the daily limit is per-instance. Persistent storage is a follow-up.

Local: `cd agent && npm run rent:server` and `cd ui && npm run dev` (Vite proxies `/api` to port 8402), open http://localhost:5173/pay.

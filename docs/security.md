# Security model and signing

Decided by Baron (owner) on 18 Nov 2026. **Updated 23 Nov 2026: the agent holds no key; tenants sign payments.**

## Who signs what

| Action | Signed by | Account | Where the key lives |
|---|---|---|---|
| **Agent registration** in the Agent Registry (CIS-8004 `register`, contract `<12802,0>` on testnet) and any owner-only change (set URI, revoke, transfer) | **Baron, himself**, in his own wallet | Baron's **verified** Concordium testnet account | Baron's wallet only. The agent never sees it |
| Each rent payment (x402-style `TransferWithMemo`) | **The tenant**, in their own Concordium Browser Wallet | The tenant's own testnet account | The tenant's wallet only. RentSphere never sees it |
| Building payment requests, verifying payments, receipts, audit log | The Rent Agent software | **No account, no key** | Nothing to store. The agent only reads the chain (wallet-proxy, MCP) |

Why: the Verified by Concordium badge must trace back to a verified, accountable human, so the registration comes from Baron's verified account. The agent never moves money itself: it prepares the payment and checks it, and the person paying approves every payment. That removes the biggest risk (a leaked agent key) entirely.

The MCP `build_*` tools only return **sign-ready payloads**. The agent can prepare registration inputs (`build_agent_card`, `build_register`), but Baron reviews and signs them in his wallet or in the Agent Registry app (https://agent-registry.concordium.com/, switched to testnet).

## Rules

1. **Testnet only.** The agent refuses `CONCORDIUM_NETWORK` other than `testnet` and checks the node's genesis hash against the testnet genesis before doing anything.
2. **No keys in git, ever.** `.gitignore` blocks `.env`, `*.key`, `*.pem`, wallet/key JSON exports, `keys/` and `secrets/`. Only `agent/.env.example` (no values) is committed.
3. **No agent key.** The agent refuses to start if `AGENT_KEY_FILE` is set. There is no signer code in the agent.
4. **No seed phrases anywhere.** Not in chat, not in files, not in the vault. Baron sends only public account addresses.
5. **Baron's own keys never leave his wallet.** The agent never connects to, signs with, or handles Baron's wallet.
6. **Mainnet needs a fresh decision.** Nothing in this repo is approved for mainnet. Going live means new key custody (for example Dfns or a wallet SDK; see path-to-production.md), not reusing the testnet key.
7. **Spending limits.** Protocol-Level Locks are roadmap, not live. Any per-payment or daily limit is enforced in our agent code and is labelled that way.

## Not done yet (on purpose)

- Baron's testnet owner account exists (public address `394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ`, shared 23 Nov). No agent account or agent key exists, by design. Nothing key-related is on the box.
- Later, sponsored fees need a sponsor key on a backend (never in the UI or git). That is a separate decision when we add sponsorship.

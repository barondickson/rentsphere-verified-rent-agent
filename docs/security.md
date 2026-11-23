# Security model and signing

Decided by Baron (owner) on 18 Nov 2026.

## Who signs what

| Action | Signed by | Account | Where the key lives |
|---|---|---|---|
| **Agent registration** in the Agent Registry (CIS-8004 `register`, contract `<12802,0>` on testnet) and any owner-only change (set URI, revoke, transfer) | **Baron, himself**, in his own wallet | Baron's **verified** Concordium testnet account | Baron's wallet only. The bot never sees it |
| Autonomous agent actions (x402 rent payments, receipts, audit anchors) | The Rent Agent software | A **separate testnet-only agent account** holding only free test CCD | One key file on the build machine (the bot's box), outside git. Exact path to be decided |

Why: the Verified by Concordium badge must trace back to a verified, accountable human, so the registration comes from Baron's verified account. The agent still needs to pay and get paid on its own, so it uses its own low-value, testnet-only account.

The MCP `build_*` tools only return **sign-ready payloads**. The bot can prepare registration inputs (`build_agent_card`, `build_register`), but Baron reviews and signs them in his wallet or in the Agent Registry app (https://agent-registry.concordium.com/, switched to testnet).

## Rules

1. **Testnet only.** The agent refuses `CONCORDIUM_NETWORK` other than `testnet` and checks the node's genesis hash against the testnet genesis before doing anything.
2. **No keys in git, ever.** `.gitignore` blocks `.env`, `*.key`, `*.pem`, wallet/key JSON exports, `keys/` and `secrets/`. Only `agent/.env.example` (no values) is committed.
3. **Key by file path, not by value.** The agent reads `AGENT_KEY_FILE` (a path). It refuses a path inside the repository, refuses a key file readable by group/others (needs `chmod 600`), refuses a key exported for a non-testnet environment, and checks the key belongs to `AGENT_ACCOUNT_ADDRESS`. It never logs key material.
4. **No seed phrases anywhere.** Not in chat, not in files, not in the vault. Baron sends only public account addresses.
5. **Baron's own keys never leave his wallet.** The bot never connects to, signs with, or handles Baron's wallet.
6. **Mainnet needs a fresh decision.** Nothing in this repo is approved for mainnet. Going live means new key custody (for example Dfns or a wallet SDK; see path-to-production.md), not reusing the testnet key.
7. **Spending limits.** Protocol-Level Locks are roadmap, not live. Any per-payment or daily limit is enforced in our agent code and is labelled that way.

## Not done yet (on purpose)

- Baron's testnet owner account exists (public address `394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ`, shared 23 Nov). No agent account or agent key has been created. Nothing key-related is on the box.
- Key file location on the box: **to be decided** (proposal: a `chmod 700` directory outside the repo, for example `~/.rentsphere-agent/`, with the key file `chmod 600`).
- If the key ever leaks: it only holds test CCD. Stop the agent, move any remaining test CCD, make a new agent account, and update the agent wallet via `setAgentWallet` (owner-signed).

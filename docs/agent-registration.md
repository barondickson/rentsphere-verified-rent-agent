# Registering the Rent Agent on testnet (Baron signs)

Prepared 23 Nov 2026. Target was Tue 24 Nov; **still outstanding as of 30 Nov 2026**. Do this on 1 Dec if possible (office hours at 4 PM WAT). Testnet only.

**Status as of 30 Nov 2026:** the owner account already holds **20,000 test CCD** (incoming transfer `a13f82b72c27c94731b3873d98e3ae3e50a6a57f9588b74e19e3f1354178b854`, 23 Nov). Next nonce is 1: no outgoing transaction, and MCP `agents_by_owner` returns none. The Agent Card is already hosted at the URL below, and its SHA-256 matches the hash in this table. The faucet step in “Before Tuesday” is done. What remains is Baron’s signature on `CIS-8004.register`, then a `setAgentURI` after the card is updated with the badge token.

The bot prepares everything. **Only Baron signs**, in his own Concordium Browser Wallet. The bot never sees or touches his wallet, seed phrase or keys.

## What is already prepared

| Item | Value |
|---|---|
| Network | Concordium **testnet** |
| Owner account (Baron, public address) | `394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ` (testnet account index 19756) |
| Registry contract | CIS-8004 `<12802,0>`, entrypoint `CIS-8004.register` |
| Agent Card (pre-mint) | [agent-card/agent-card.json](../agent-card/agent-card.json) |
| Where the card will be hosted | `https://rentsphere-delta.vercel.app/.well-known/agent-card.json` (file at `ui/public/.well-known/agent-card.json`) |
| Card SHA-256 (metadata hash) | `e96711cd591e0c79251396437b86255d64bade38e6b1f25ec7d8176c0a2c4ee2` |
| Sign-ready payload (from the hosted MCP `build_register`) | [agent-card/register-payload-preview.json](../agent-card/register-payload-preview.json), suggested energy 30,000 |

## Before Tuesday (blockers)

1. **Test CCD.** On 23 Nov the account had **0 CCD** and no transactions. In the testnet Browser Wallet: Accounts, pick the account, **Activity**, **Request CCD**. 20,000 test CCD arrive in seconds. Works once per account, only while it has no incoming transactions.
2. **Host the card** (Baron's OK needed, because it publishes a public file). Deploy the RentSphere site with `ui/public/.well-known/agent-card.json`, then the bot checks the live file's SHA-256 equals the hash above. If even one byte differs, the badge check fails.

## Tuesday: the steps, in plain words

1. Open **https://testnet-agent-registry.concordium.com/** in Chrome or Brave with the Concordium Browser Wallet set to **Testnet**.
2. Click **Register Your Agent**, go through Overview, choose the **Developer** role, then **Connect Wallet** and **Connect Browser Wallet**. Approve the connection for the account ending **...hhSrtgbFyQ**. Check the app shows **Testnet**.
3. Choose to register a new agent. Where it asks, enter:
   - **Agent URI / metadata URL:** `https://rentsphere-delta.vercel.app/.well-known/agent-card.json`
   - **Metadata hash** (if asked; some forms compute it by fetching the URI): `e96711cd591e0c79251396437b86255d64bade38e6b1f25ec7d8176c0a2c4ee2`
   - **External reference / extra metadata:** leave empty for now.
4. The wallet pops up a **contract update** to `<12802,0>`, entrypoint **`CIS-8004.register`**. Before approving, check: network Testnet, sender is your account, contract index **12802**. If any of that is different, reject and tell the bot.
5. Approve. Wait for **Finalized**. Send the bot **only the transaction hash** (public).
6. The bot then:
   - reads the new token id and badge (CIS-2 token address) with the MCP `agents_by_owner` / `agent_of` tools;
   - rebuilds the Agent Card with the real `tokenAddress`, re-hosts it (same URL), and prepares a **`setAgentURI`** payload with the new hash (`build_set_agent_uri`).
7. **Second signature (same day):** in the registry app (or wallet pop-up), approve the `setAgentURI` update for the new token. Send the bot the transaction hash.
8. The bot runs `check_badge` and `verify_agent_card`, saves the CCDExplorer links for the registration and the update (first submission artefact), and shows the badge at Office Hours 1.

## Never

- Never type or paste a seed phrase or private key anywhere (chat, forms, files, the bot). Only public addresses and transaction hashes.
- Never sign anything on **mainnet** for this project.
- Never approve a pop-up you did not start, or one for a different contract.

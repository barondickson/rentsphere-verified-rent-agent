# Registering the Rent Agent on testnet (Baron signs)

## UPDATE 2 Dec 2026, 7:08 PM WAT: registered (Agent #1656)

| Item | Value |
|---|---|
| Transaction (`CIS-8004.register`, finalized) | `f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697` ([CCDExplorer](https://ccdexplorer.io/testnet/transaction/f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697), [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697)) |
| Agent id (token id) | 1656 |
| Badge (CIS-2 token address) | `JyP9W9mU7WLHbApUVjmhG`, CAIP-19 `ccd:4221332d34e1694168c2a0c0b3fd0f27/cis-2:JyP9W9mU7WLHbApUVjmhG` |
| Owner | `394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ` |
| Registry | CIS-8004 `<12802,0>` testnet |
| Badge check | https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9W9mU7WLHbApUVjmhG |

**Hash mismatch, explained.** The registry stored `ead5f81790591ba8fe85d2c196b1622d218c99be3e2fb9ddf3f1ae4cc282eb12`, not the prepared `e96711cd591e0c79251396437b86255d64bade38e6b1f25ec7d8176c0a2c4ee2`. The registry web app (`dashboard.html`, `app.bundle.js`) keeps the metadata hash in a hidden field that it fills with **32 random bytes** (`crypto.getRandomValues`) and it never hashes the card or the URI. The register form had no field to override it, so the on-chain anchor is a random value. It is not a different hashing of the same file: no SHA-256 or SHA-256 of any JSON re-serialization of the card matches it. The registry's own checker hashes the raw served bytes with SHA-256, the same as `sha256sum`.

**Fix.** The Agent Card now carries the badge (`tokenAddress`, `verifyUrl` by token, `registrations` entry), produced by the hosted MCP `build_agent_badge`. It is live at the same URL with SHA-256 `217468cb5e28ecc6ea755977e3c94061bb46729ea773511ad355194e71a2e239`. One more signature fixes the anchor: `CIS-8004.setAgentURI` with that hash. Exact parameters are in [../agent-card/set-agent-uri-payload.json](../agent-card/set-agent-uri-payload.json) and below. Until it is signed, `check_badge` reports `hash_matches_on_chain: false` and everything else true.

### Next signing step: setAgentURI (testnet only)

- Contract `<12802,0>`, entrypoint `CIS-8004.setAgentURI`, sender the owner account, suggested energy 30,000.
- `token_id`: 1656 (CIS-2 form `087806000000000000`, 9 bytes: `08` + 8 LE bytes)
- `agent_uri`: `https://rentsphere-delta.vercel.app/.well-known/agent-card.json` (unchanged)
- `metadata_hash`: `217468cb5e28ecc6ea755977e3c94061bb46729ea773511ad355194e71a2e239`
- `parameter_hex`: `087806000000000000013f00000068747470733a2f2f72656e747370686572652d64656c74612e76657263656c2e6170702f2e77656c6c2d6b6e6f776e2f6167656e742d636172642e6a736f6e01217468cb5e28ecc6ea755977e3c94061bb46729ea773511ad355194e71a2e239`
- The registry web app has no visible update-URI action, so this needs another signing route (the hosted MCP and its REST builder return the payload, and the registry notes a sponsored submit). Wallet must show Testnet, the owner account, contract 12802, entrypoint `setAgentURI`. Reject anything else. After it finalizes, re-run `check_badge`; it should return `badge_valid: true`.

Do not change the card file again before that signature. Any byte change needs a new hash.

---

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

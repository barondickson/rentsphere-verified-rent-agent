# Rent Agent registration on the testnet Agent Registry (Agent #1656)

The Rent Agent is registered on the Concordium **testnet** Agent Registry as **Agent #1656**. Its Verified by Concordium badge is **valid and active**, and the on-chain Agent Card hash matches the hosted card. The owner, Baron, signed both transactions himself in his Concordium Browser Wallet from his verified account. Testnet only.

## Registration record

| Item | Value |
|---|---|
| Network | Concordium **testnet** |
| Registry contract | CIS-8004 `<12802,0>` |
| Agent id (token id) | **1656** |
| Badge (CIS-2 token address) | `JyP9W9mU7WLHbApUVjmhG`, CAIP-19 `ccd:4221332d34e1694168c2a0c0b3fd0f27/cis-2:JyP9W9mU7WLHbApUVjmhG` |
| Owner (Baron, public address) | `394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ` (testnet account index 19756) |
| Agent Card | [agent-card/agent-card.json](../agent-card/agent-card.json), hosted at `https://rentsphere-delta.vercel.app/.well-known/agent-card.json` |
| Agent Card SHA-256 (live) | `217468cb5e28ecc6ea755977e3c94061bb46729ea773511ad355194e71a2e239` |
| Registration transaction (`CIS-8004.register`, 2 Dec 2026, 7:08 PM WAT) | `f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697` ([CCDExplorer](https://ccdexplorer.io/testnet/transaction/f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697), [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697)) |
| `setAgentURI` transaction (2 Dec 2026, 7:25 PM WAT) | `e12d86befced550d0e9b37e1801900a6b9ca096208b9bc4f11dee06a98c2a577` ([CCDExplorer](https://ccdexplorer.io/testnet/transaction/e12d86befced550d0e9b37e1801900a6b9ca096208b9bc4f11dee06a98c2a577)) |
| Badge check | https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9W9mU7WLHbApUVjmhG (valid, active, hash matches on chain) |

The badge means **accountable, not endorsed**: a verified owner stands behind the agent. It does not mean Concordium audited the agent.

## What happened, in order

1. **Registration.** On 2 Dec 2026 the owner registered the agent with `CIS-8004.register` from the testnet Agent Registry app. The registry web app fills its metadata hash field with 32 random bytes (`crypto.getRandomValues`) and had no field to override it, so the on-chain anchor at registration was a random value, `ead5f81790591ba8fe85d2c196b1622d218c99be3e2fb9ddf3f1ae4cc282eb12`, not a hash of the card.
2. **Badge added to the card.** The Agent Card was updated to carry the badge (`tokenAddress`, `verifyUrl` by token, `registrations` entry), produced by the hosted MCP `build_agent_badge`, and re-hosted at the same URL. Its SHA-256 became `217468cb5e28ecc6ea755977e3c94061bb46729ea773511ad355194e71a2e239`. The pre-badge card hash was `e96711cd591e0c79251396437b86255d64bade38e6b1f25ec7d8176c0a2c4ee2`; see [register-payload-preview.json](../agent-card/register-payload-preview.json).
3. **Anchor fixed.** The owner signed `CIS-8004.setAgentURI` with the new hash (payload in [set-agent-uri-payload.json](../agent-card/set-agent-uri-payload.json)). After it finalized, the badge check returned `badge_valid: true` and `hash_matches_on_chain: true`.

The registry's checker hashes the raw served bytes of the card with SHA-256, the same as `sha256sum`. Any byte change to the hosted card would break the hash match, so the card is not changed.

## Signing model and safety

- Only the owner signs registry changes, in his own Concordium Browser Wallet. No agent or helper handles his wallet, seed phrase or keys.
- Never type or paste a seed phrase or private key anywhere (chat, forms, files). Only public addresses and transaction hashes.
- Never sign anything on **mainnet** for this project.

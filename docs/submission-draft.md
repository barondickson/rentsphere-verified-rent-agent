# Submission description

Description for the Encode project page: what we built, how it works and which Concordium components it uses.

Suggested length: short enough to read in about a minute.

---

## What we built

RentSphere Verified Rent Agent is an accountable rent-payment agent on Concordium testnet. It is built so that rent is paid only between verified people, the agent never holds a payment key, and every payment leaves a receipt you can check on CCDExplorer.

In many Nigerian rental markets, families lose large deposits to fake landlords and fake agents, and they are asked to send ID documents to strangers. RentSphere’s answer is not another document upload. The tenant signs each payment in their own Concordium wallet. The agent prepares the payment, checks it on chain, and issues a receipt. An accountable human stands behind the agent through Concordium’s Agent Registry.

Landlords get two small tools on the same app: a **payments received** page that lists finalized rent payments to their account from public chain data (no login), and a **rent due link with a QR code** that opens the pay page already filled in for the tenant. The tenant still pays from their own wallet and the Rent Agent still applies its checks.

## How it works

1. The owner (a verified Concordium account) registers the Rent Agent in the testnet Agent Registry and publishes an Agent Card. The card’s hash is anchored on chain and the agent carries a Verified by Concordium badge.
2. A tenant opens the pay page, connects a testnet wallet, and asks for payment terms. The agent returns an HTTP 402-style response: amount, landlord account, expiry, and a memo that ties the transfer to that request.
3. The tenant signs a `TransferWithMemo` in their own wallet (they pay a small fee), or, on testnet, signs a sponsored transfer so Concordium’s hosted x402 facilitator pays the fee and settles.
4. The agent waits until the transfer is finalized, then checks the sender, the landlord, the amount, and the memo against the request. If they match, it issues a receipt with a CCDExplorer link and an audit record. The tenant can also recover a receipt later by pasting the transaction hash, and can be emailed a copy.

The agent holds no private key. Limits (per payment, per day, and an allow list of landlords) are enforced in our code. They are not Protocol-Level Locks, which are still on Concordium’s roadmap.

## Which Concordium components we use

- **Concordium testnet**, end to end. Mainnet is not used.
- **Agent Registry (CIS-8004)** on testnet contract `<12802,0>`, plus an Agent Card hosted at `https://rentsphere-delta.vercel.app/.well-known/agent-card.json`. The owner registered the agent on testnet on 2 Dec 2026 (Agent #1656, badge token `JyP9W9mU7WLHbApUVjmhG`). The card carries the badge, and the owner's `setAgentURI` transaction on 2 Dec 2026 pinned the card hash on chain, so the badge check reports valid with a matching hash. See [agent-registration.md](agent-registration.md).
- **Hosted Agent Registry MCP server** (`https://agent-registry-mcp.concordium.com/mcp`, always with `network: "testnet"`). The agent uses it to read the registry (for example `contract_info`, `check_badge`, `agents_by_owner`, `verify_agent_card`) and will refuse a landlord badge that is not Active or whose card hash does not match, when a badge is supplied.
- **x402 payments and sponsored transactions** through Concordium’s hosted testnet facilitator. The pay page offers a normal wallet payment and a fee-free sponsored path. The agent’s `/api/health` reports the facilitator and its fee-payer account.
- **Concordium ID / Verify and Access (18+)** is part of the design: the tenant would prove they are 18 or over with a zero-knowledge proof, and we would store only a yes or no, the time, and an audit id. That proof is **not yet a live step on the pay page**. Every Concordium account still traces back to an identity check. Putting the 18+ proof in the demo flow is a planned gap, not a claim we already ship it.
- **CCDExplorer** for receipts and for the submission’s on-chain links.

## Live testnet links (updated 7 Dec 2026)

- Pay page: https://rentsphere-pay-barondixon-technologies.vercel.app/pay
- Agent Card: https://rentsphere-delta.vercel.app/.well-known/agent-card.json (SHA-256 `217468cb5e28ecc6ea755977e3c94061bb46729ea773511ad355194e71a2e239`, includes the badge token)
- Agent registration transaction (`CIS-8004.register`, 2 Dec 2026, 7:08 PM WAT): https://ccdexplorer.io/testnet/transaction/f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697 ([CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697))
- Agent Registry badge: Agent #1656, token `JyP9W9mU7WLHbApUVjmhG`, check it at https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9W9mU7WLHbApUVjmhG
- Demo rent payment in the video (100 CCD, memo `RentSphere rent 3B 2027-01 ref rr_75582583a1a3`, 8 Dec 2026, 7:55 PM WAT): https://ccdexplorer.io/testnet/transaction/2048dcda80b00210b284c0331450ba19824dbb7fedf32c8aa23cb1853f4c0e08
- Earlier rent payment (100 CCD, memo `RentSphere rent 3B 2026-12 ref rr_4400646cda80`, 30 Nov 2026, 3:56 PM WAT): https://ccdexplorer.io/testnet/transaction/e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f
- Demo video: https://youtu.be/uZF8GF5hFTo
- Owner testnet account (public): https://ccdexplorer.io/testnet/account/394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ
- Registry contract: testnet `<12802,0>`.
- setAgentURI transaction (anchors the Agent Card hash, 2 Dec 2026, 7:25 PM WAT): https://ccdexplorer.io/testnet/transaction/e12d86befced550d0e9b37e1801900a6b9ca096208b9bc4f11dee06a98c2a577

## Path to production

Written in [path-to-production.md](path-to-production.md).

## Code

GitHub repo: https://github.com/barondickson/rentsphere-verified-rent-agent

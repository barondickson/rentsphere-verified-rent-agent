# Submission description (draft)

For the Encode project page. Needs Baron's OK before it is pasted into the form. Do not submit until he says so.

Suggested length: short enough to read in about a minute.

---

## What we built

RentSphere Verified Rent Agent is an accountable rent-payment agent on Concordium testnet. It is built so that rent is paid only between verified people, the agent never holds a payment key, and every payment leaves a receipt you can check on CCDExplorer.

In many Nigerian rental markets, families lose large deposits to fake landlords and fake agents, and they are asked to send ID documents to strangers. RentSphere’s answer is not another document upload. The tenant signs each payment in their own Concordium wallet. The agent prepares the payment, checks it on chain, and issues a receipt. An accountable human stands behind the agent through Concordium’s Agent Registry.

## How it works

1. The owner (a verified Concordium account) registers the Rent Agent in the testnet Agent Registry and publishes an Agent Card. The card’s hash is meant to be anchored on chain with a Verified by Concordium badge.
2. A tenant opens the pay page, connects a testnet wallet, and asks for payment terms. The agent returns an HTTP 402-style response: amount, landlord account, expiry, and a memo that ties the transfer to that request.
3. The tenant signs a `TransferWithMemo` in their own wallet (they pay a small fee), or, on testnet, signs a sponsored transfer so Concordium’s hosted x402 facilitator pays the fee and settles.
4. The agent waits until the transfer is finalized, then checks the sender, the landlord, the amount, and the memo against the request. If they match, it issues a receipt with a CCDExplorer link and an audit record. The tenant can also recover a receipt later by pasting the transaction hash, and can be emailed a copy.

The agent holds no private key. Limits (per payment, per day, and an allow list of landlords) are enforced in our code. They are not Protocol-Level Locks, which are still on Concordium’s roadmap.

## Which Concordium components we use

- **Concordium testnet**, end to end. Mainnet is not used.
- **Agent Registry (CIS-8004)** on testnet contract `<12802,0>`, plus an Agent Card hosted at `https://rentsphere-delta.vercel.app/.well-known/agent-card.json`. The sign-ready registration is prepared; the owner’s signature on `CIS-8004.register` (and a follow-up `setAgentURI` once the badge token is in the card) is the remaining on-chain step. See [agent-registration.md](agent-registration.md).
- **Hosted Agent Registry MCP server** (`https://agent-registry-mcp.concordium.com/mcp`, always with `network: "testnet"`). The agent uses it to read the registry (for example `contract_info`, `check_badge`, `agents_by_owner`, `verify_agent_card`) and will refuse a landlord badge that is not Active or whose card hash does not match, when a badge is supplied.
- **x402 payments and sponsored transactions** through Concordium’s hosted testnet facilitator. The pay page offers a normal wallet payment and a fee-free sponsored path. The agent’s `/api/health` reports the facilitator and its fee-payer account.
- **Concordium ID / Verify and Access (18+)** is part of the design: the tenant would prove they are 18 or over with a zero-knowledge proof, and we would store only a yes or no, the time, and an audit id. That proof is **not yet a live step on the pay page**. Every Concordium account still traces back to an identity check. Putting the 18+ proof in the demo flow is a planned gap, not a claim we already ship it.
- **CCDExplorer** for receipts and for the submission’s on-chain links.

## Live testnet links (30 Nov 2026)

- Pay page: https://rentsphere-pay-barondixon-technologies.vercel.app/pay
- Agent Card: https://rentsphere-delta.vercel.app/.well-known/agent-card.json (SHA-256 `e96711cd591e0c79251396437b86255d64bade38e6b1f25ec7d8176c0a2c4ee2`, pre-mint, `tokenAddress` still empty until registration)
- A completed rent payment (100 CCD, memo `RentSphere rent 3B 2026-12 ref rr_4400646cda80`, 30 Nov 2026, 3:56 PM WAT): https://ccdexplorer.io/testnet/transaction/e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f
- Owner testnet account (public): https://ccdexplorer.io/testnet/account/394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ
- Registry contract: testnet `<12802,0>`. No registration transaction yet. Add that link here as soon as the owner signs it.

## Path to production

Written in [path-to-production.md](path-to-production.md).

## Code

Private GitHub repo `barondickson/rentsphere-verified-rent-agent`. Switch it to public only with Baron’s OK (planned 7 Dec, after a second secret scan). Do not make it public or submit this form until he says so.

# RentSphere Verified Rent Agent: Builder's Guide, Part 3
## Keeping the agent inside the rails (spending limits) and inside the law (audit records), and how we do it for rent

Written 23 Nov 2026 (WAT) from Workshop 4 of Encode Club's Concordium Trusted Agents Hackathon ("Keep your agent inside the rails, and inside the law", Wed 11 Nov, 4 to 5 PM WAT). Speaker: Doris Benda, with Giles (Encode) hosting. Recording: https://www.youtube.com/watch?v=_gBt5imRqys (58 min).

**How this was made:** from the YouTube auto-captions (notes in `workshop-lessons.md`). Doris said clearly she is **not a lawyer and this is not legal advice**. Neither is this guide. Dates she gave are targets and "not set in stone".

---

## 1. The big idea in one paragraph

An agent that can pay needs two things before anyone trusts it with rent. **Rails**: hard limits on what it can spend and who it can pay, so a bug or a hacker can't empty the account. **A record**: a log of what it did, who told it to, and what happened, so there is always a lawful route back to an accountable person. Concordium is building on-chain spending limits (**Protocol-Level Locks**), but they are **not live yet**. So for the hackathon we build the same rails in our own code, label them honestly, and design them so Locks can replace them later. For the record we keep personal data **off the chain** and put only a fingerprint (hash) **on the chain**, so we can prove the log wasn't changed and still delete personal data when the law requires it.

## 2. The building blocks

### a) Protocol-Level Locks (coming, not live)

- What they are: the owner **locks** some funds for the agent. The money **stays in the owner's account** (it does not move into a contract). The lock says **who** can receive, **which token**, **how much**, and **until when**.
- Tokens: **PLTs only** for now. Not CCD, not CIS-2 tokens.
- Permissions (grants): **fund**, **send**, **release**, **cancel**. Doris's pattern: the **owner** creates, funds and later releases the lock; the **agent only gets "send"**.
- A lock can't be edited. Wrong settings means cancel or release, then make a new one. Locked funds can't be spent by the owner either. If the token is paused, sends stop. "Cancel" returns everything to the owner (useful if keys are lost).
- Same rules for every PLT, enforced by the chain itself. Unlike ERC-20 `approve`, where each token contract can behave differently.
- **Timing (targets):** a devnet has simple Locks to try now. Simple Locks on testnet/mainnet around **January 2027**, enhanced Locks around **March**.

### b) What to do now: the hackathon stand-in Doris asked for

In her words, build it "so it can be easily replaced by locks":

1. Give the agent **its own account and key**, with **only a small balance**.
2. Put **spending limits in the x402 layer** (our code): per payment, per day.
3. Keep an **allow list of who the agent may pay**. That list later becomes the Lock's recipient list.

### c) EU AI Act, Article 12 (record keeping)

- High-risk AI systems must **automatically log events** over their lifetime. Examples she gave: hiring, grading, credit scoring, critical infrastructure. (Deciding who gets a flat could be argued to be close to this. We treat it as if it applies.)
- Dates she gave: logging for high-risk systems by **December 2027**; some other EU-regulated products by **2028**. Keep logs **at least six months**. The **provider** (us) is responsible.
- What to log, from her slide: which agent or model; **who gave the task / who approved it**; the decisions; **payments** (amount, recipient, transaction hash, and later which Lock); **errors, failures and human overrides**.

### d) Personal data stays off the chain

- Agent logs often contain personal data. **Don't put it on the chain.** A blockchain can't forget, and data-protection law (EU GDPR, Nigeria's NDPA) can require deletion.
- Pattern: keep the full log **off chain**, add a **random nonce**, and put only the **hash** on chain. Later you can delete the log and the hash proves nothing about the person. While you keep the log, the hash proves it wasn't changed.
- On Concordium the **`registerData`** transaction puts a small piece of data (our hash) on chain. Verify and Access already writes two anchors of its own: **VRA** (verification request anchor) and **VAA** (verification audit anchor).

### e) The CertiK audit (say it right)

- CertiK tested **the Concordium chain** (node and consensus), Dec 2025 to May 2026, on a copy of the network. Doris said the findings are fixed. The report is on CertiK's site.
- It is **not** an audit of RentSphere. Never say it is.

## 3. How this maps to RentSphere

| Building block | RentSphere use | Status (23 Nov) |
|---|---|---|
| No agent-held key (Baron's decision, 23 Nov) | Stronger than Doris's stand-in: the agent has no account or key at all. The tenant signs every rent payment in their own wallet, so a hacked agent can't move money | Built into the payment skeleton (docs/payment-flow.md) |
| Spend limits in our code | Max per payment, max per day, labelled "RentSphere limits, not Protocol-Level Locks" | Skeleton built 23 Nov (`agent/src/payments/limits.ts`) |
| Recipient allow list | Only verified landlords whose agent badge is Active | Not built. Badge check exists (read-only) |
| Audit log (Art. 12 style) | Who approved, tenant proof result (yes/no + record ID), landlord badge result, amount, tx hash, errors, overrides | Skeleton built 23 Nov (`agent/src/payments/audit.ts`, hash-chained) |
| Hash on chain, data off chain | Log entry + nonce stays in our store; SHA-256 goes on chain with `registerData`; receipt links to it | Not built |
| Locks later | Swap our limits and allow list for a Lock when they ship (owner funds, agent gets "send" only) | Roadmap, said honestly |

## 4. The flow, end to end (target demo)

1. Before paying, the Rent Agent checks our limits: is this landlord on the allow list, and is the amount under the per-payment and daily caps? No? It refuses and logs "refused: over limit".
2. It checks the landlord agent's badge (Part 1 / Part 5). Not Active? Refuse and log.
3. It pays (Part 2).
4. It writes the audit entry: time, who approved (tenant's RentSphere account ID), proof result and record ID, badge result, amount, tx hash. Plus a random nonce.
5. It hashes the entry and anchors the hash on chain with `registerData`.
6. The receipt in RentSphere shows both explorer links: the payment and the audit anchor.
7. Demo bonus: show the agent **refusing** a payment that is over the limit, and the log entry for that refusal.

## 5. Judge Q&A prep (answers in Baron's words)

- **"Are your limits on-chain?"** Not yet. Concordium's Locks aren't live. Today the limits are in our code and labelled that way. The design matches Locks, so when they ship, the agent gets only the "send" permission and the chain enforces the cap.
- **"What happens if the agent is hacked?"** It can't move money: it holds no key. Every rent payment is approved by the tenant in their own wallet. The agent only prepares and checks payments, and the owner can revoke its badge.
- **"How do you handle the EU AI Act?"** We log every decision and payment, who approved it, and every error or override, and keep it at least six months. Only a hash goes on chain, so we can delete personal data and still prove the log is real.
- **"Is personal data on the blockchain?"** No. Only yes/no results, record IDs, and hashes. That also fits Nigeria's data-protection law.
- **"Is RentSphere audited?"** No. CertiK audited the Concordium chain itself, not our app.

## 6. What's next

- Done 23 Nov: `limits.ts` and the hash-chained audit log. Next: the `registerData` anchor of the audit head hash.
- Watch the W4 recording (58 min) so you can explain sections 2a, 2c and 2d without notes.

## Sources

- Workshop 4 recording: https://www.youtube.com/watch?v=_gBt5imRqys (notes in `workshop-lessons.md`)
- Encode Discord announcement, 11 Nov (Giles): Locks "on the roadmap, not live yet"
- EU AI Act, Article 12 (record keeping): https://artificialintelligenceact.eu/article/12/

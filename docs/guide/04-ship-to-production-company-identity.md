# RentSphere Verified Rent Agent: Builder's Guide, Part 4
## How we ship so users never have to be "crypto users", and how RentSphere gets a company identity

Written 18 Nov 2026 (WAT). **This is a rewrite, not a recovery.** A Part 4 draft was written in chat after Workshop 5 on 16 Nov, but that text was never saved to disk. A search of the available transcripts, `/workspace`, and the hackathon folder did not find the original wording. This version is written from the Workshop 5 notes in `workshop-lessons.md`, which were taken from the session recording.

Workshop 5: "Ship to production, adopting blockchain without crypto" (Encode Club, 16 Nov 2026, about 4 to 4:45 PM WAT). Speaker: Doris. Recording: https://www.youtube.com/watch?v=JELlXg80eJc. All live demos were on testnet.

---

## 1. The big idea in one paragraph

The point of going to production is that a tenant or landlord should use RentSphere the way they use any other app. They should not have to install a crypto wallet, keep a seed phrase, or pay a network fee they do not understand. Concordium can sit behind the product: the company has a verified business identity, user keys can live in a wallet-as-a-service or a branded wallet, and we sponsor the fees. On testnet we can practise that company flow because the business identity provider auto-approves. On mainnet we need a real company and a real owner.

## 2. The building blocks

### a) Company identity (Global Finreg and the LEI)

Person and company identity flows are similar, but they go to different Identity Providers. For a company, the IDP checks official company papers from a business registry or financial regulator, plus an owner or signatory (passport or licence). The identity object stays in the wallet. No personal or company documents go on-chain.

On mainnet, Concordium lists three real IDPs: two for persons, and **Global Finreg** (the captions also say "Global Finwick" or "Global Finnovate") for **business ID**. The same business IDP appears on testnet.

One path uses a **Legal Entity Identifier (LEI)**. Global Finreg was described as an LEI registration agent, not the issuer itself. If the company already has an LEI, it can be moved to Global Finreg (about three to five days) and then used to get a Concordium business identity and account. That is the fast track. The standard track is for a company with no LEI: documents are still checked.

For the hackathon on **testnet**, the Global Finreg site looks the same but **auto-approves**. Fill in a realistically sounding company; a completely unrealistic one may not auto-approve. **Mainnet** requires a real company and a real owner. A testnet business identity is useful practice and a stronger demo, but it is not a real company identity.

### b) Users never see wallets or seed phrases

Doris's opening goal: people should use the product and it should be easy. They should not realise they are using a blockchain.

Three ways to hold keys:

1. **The app holds user keys on its server.** Simple for the user, but not self-custodial. We would be responsible for those keys.
2. **The user holds a normal crypto wallet.** They have to understand wallets and seed phrases. Fine for a hackathon demo. Not the production experience we want for a Lagos tenant paying rent.
3. **Wallet as a service.** A provider recently added to Concordium stores keys and signs. The app calls an API to create a wallet and later to sign. This is aimed at institutions and at apps whose users should not hold wallets. Our notes and `docs/path-to-production.md` identify this provider as **Dfns**. The workshop captions never clearly spell that name (they say "DFN" / "defense"), so we should confirm the exact product name before we integrate it.

You can also build a **branded app** with a wallet behind it, so the user only sees the RentSphere name.

**Tether Wallet Development Kit (WDK):** a Concordium module, open source, still in **beta**, "quite new," and something they want teams to test. It may not be as smooth as a long-tested tool. It can derive keys from a seed phrase, show token balances, do transfers, quote fees, and sign and verify messages. If we trial it, it stays behind a clearly experimental path. A seed phrase must never go in git, in chat, or in the vault. Baron does not send seeds. He sends only public account addresses.

### c) Fees, identity-provider indexes, and company controls

**Sponsored transactions:** every transaction type can be sponsored, including the account and anchor transactions shown in the explorer. That is how we keep fee prompts off the tenant's screen. Fee sponsorship was already designed in Workshop 3. In Q&A, a sponsored contract init was reported as rejected by the node (internal error) on testnet; Doris was not sure and wanted to double-check. She thought deploying a new module might be a special case. For RentSphere this mainly matters if we deploy our own contract.

**IP index:** this number is not the same on testnet and mainnet. Doris's example: Global Finreg is **index 4 on testnet**. A node can list identity providers and their indexes (she showed Digital Trust Solution as index 2 on mainnet). If we accept only business identities, we filter zero-knowledge proofs by IP index. We must not hard-code a testnet index into a mainnet build.

**Protocol-level multi-sig:** an account can have several credentials, and each credential can have several keys. Example: a company account with three directors and a two-of-three rule. Directors can also be multi-sig on their own credentials. A demo account had seven credentials and a three-of-seven threshold. Set this up with the **desktop wallet** or **concordium client**, not the browser wallet alone.

**Protocol-Level Locks** (on-chain spending limits and escrow) are still roadmap. They are expected from January 2027, subject to change, and are not live on-chain today. Until then, any spending cap or approved-landlords list is enforced by our own agent code and is labelled that way. Do not tell judges that locks are already on-chain.

**Mainnet key custody is a new decision.** Do not reuse the testnet agent key on mainnet. `docs/security.md` already says this.

## 3. How this maps to RentSphere

| Production need | Concordium / Workshop 5 piece | What we do now (testnet) | What we do on mainnet |
|---|---|---|---|
| An accountable business behind the agent, not only a personal test ID | Company identity via Global Finreg, optionally with an LEI; Domain Control for the rentsphere domain | Optional: practise a realistically named company on testnet Global Finreg (auto-approve) | Real company, real owner, real documents. Register the agent from the company's verified account |
| Tenants and landlords never become "crypto users" | Wallet as a service (Dfns) or a branded / Tether WDK wallet; no seed phrases in the product | Browser wallet is fine for the hackathon demo | Users see RentSphere, not a wallet install or a seed backup screen |
| No fee prompts | Sponsored transactions on every user-facing transaction | Already in the Workshop 3 plan; sponsor key stays outside git | Same model; we need a real cost per rent payment and who pays it |
| Proofs come from the right kind of identity | Filter by IP index | Learn the testnet indexes (Global Finreg is 4 on testnet) | Use mainnet indexes. Never ship a testnet index in a mainnet build |
| Company sign-off on the company account | Protocol-level multi-sig, set up in the desktop wallet or concordium client | Optional for the demo | Likely, if more than one director should control the company account |
| Limits on what the agent can pay | Protocol-Level Locks (roadmap) plus our own rails | Application-level caps and a landlord allowlist, clearly labelled | Move to protocol locks once they ship (expected from January 2027) |
| Data stays off the chain | Same as Part 1: store yes/no and audit ids, anchor only a hash | Already the design | Also our Nigeria NDPA story: we do not keep ID documents |

## 4. The path, testnet then mainnet

```
Now (hackathon / testnet)
  1. Baron's verified testnet account signs the agent registration (see docs/security.md).
  2. Optional: open a testnet business identity at Global Finreg with a realistically named company.
  3. Sponsor every user-facing transaction so the tenant sees a zero fee.
  4. Enforce payment caps and a landlord allowlist in our agent code. Label them as application-level.
  5. Filter proofs by the testnet IP index if we accept only business identities.

Later (mainnet / real users)
  1. Form or confirm the real company. Fast track if it has an LEI (move it to Global Finreg, about 3-5 days); otherwise the standard document check.
  2. Issue a real Concordium business identity and account. Optionally add multi-sig in the desktop wallet or concordium client.
  3. Choose mainnet key custody (Dfns, a branded wallet, or another wallet SDK). New keys. Not the testnet key.
  4. Re-register the agent on the mainnet Agent Registry <10082,0> from the company's verified account. Add Domain Control for the public domain.
  5. Sponsor fees. Write down the cost per verification anchor (about EUR 0.02 in Concordium's docs) and per sponsored rent payment, and who pays.
  6. Keep personal data off the product database. That is the NDPA and EU AI Act Art. 12 story.
  7. Pilot with a small group (the outline is 10 landlords in Lagos), then scale.
  8. When Protocol-Level Locks ship, use them for rent escrow and agent spending limits.
```

## 5. Judge Q&A prep (answers in Baron's words)

- **"How do users pay rent without a crypto wallet?"** In the hackathon they may use a testnet wallet so we can show the flow. In production they would use RentSphere itself. Keys would sit in a wallet-as-a-service or a branded wallet, and we would sponsor the network fees, so they never see a seed phrase or a fee prompt.
- **"Is RentSphere a real company on Concordium today?"** Not yet. On testnet we can practise a business identity because Global Finreg auto-approves. On mainnet we would register a real company, optionally with an LEI, and the agent would be registered from that company's verified account.
- **"Who is accountable if the agent misbehaves?"** The same rule as in Part 1: the badge traces to a verified owner. In production that owner should be the company, not only my personal test account.
- **"Are spending limits on the chain?"** Not today. Protocol-Level Locks are on the roadmap, expected from January 2027. Until then we enforce caps and an approved-landlords list in our own agent code, and we say so clearly.
- **"Will you reuse the testnet keys?"** No. Mainnet needs a fresh custody decision and new keys.
- **"Are you putting seed phrases in the app?"** No. If we trial Tether's Wallet Development Kit, which can derive keys from a seed, that stays experimental, and seeds never go in git or in chat.

## 6. What's next

- The written **path-to-production** submission document is in [`docs/path-to-production.md`](../path-to-production.md) (written 30 Nov 2026 from this guide).
- Optional for a stronger demo: practise a testnet business identity at Global Finreg with a realistically named company.
- Parts 2 and 3 of this guide (Workshops 3 and 4) are written: [Part 2, pay and get paid](02-pay-and-get-paid.md) and [Part 3, inside the rails](03-inside-the-rails.md). They cover payments, fee sponsorship, and the application-level rails that stand in for locks.
- Do not start a Tether WDK or Dfns integration until the testnet wallet, identity, and payment path exist. When we do, keep keys and seeds out of the repo.

## Sources

- Workshop 5 recording, Encode Club / Concordium, 16 Nov 2026: https://www.youtube.com/watch?v=JELlXg80eJc
- Workshop 5 notes taken from that recording: `/workspace/hackathons/concordium-trusted-agents/workshop-lessons.md` (Workshop 5 section)
- Encode event page: https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon/events/workshop-5-ship-to-production
- This repo, security model: [security.md](../security.md)
- This repo, path-to-production outline: [path-to-production.md](../path-to-production.md)
- Concordium docs, Verify and Access (fees for verification anchors): https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/how-it-works.html
- Agent Registry (mainnet registry `<10082,0>`): https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/concordium-badge.html

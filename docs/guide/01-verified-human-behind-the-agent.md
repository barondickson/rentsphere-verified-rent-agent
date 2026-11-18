# RentSphere Verified Rent Agent: Builder's Guide, Part 1
## How Concordium proves a verified human stands behind an agent, and how we use it

Written 4 Nov 2026 (WAT), after Workshop 2 of Encode Club's Concordium Trusted Agents Hackathon ("Prove a verified human stands behind your agent, across chains", 4-5 PM WAT). Updated 18 Nov 2026: added a clear note in section 2c that Protocol-Level Locks and on-chain spending limits are not live today.

**About the workshop recording:** I couldn't find a public recording or slides yet. The event page (https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon/events/workshop-2-prove-your-agent) loaded without any session content when I checked about an hour after it ended. This guide is built from Concordium's official docs and articles (links at the end). When the recording comes out, we'll check it against this guide and fix anything that differs.

---

## 1. The big idea in one paragraph

On most blockchains anyone can make a wallet, so a wallet tells you nothing about who is behind it. Concordium is different: you can only open a Concordium account after an approved Identity Provider has checked your ID document and selfie. That means every Concordium account traces back to a real, checked person or business. Concordium then lets that person prove facts about themselves (for example "I'm over 18" or "I live in Nigeria") using zero-knowledge proofs, which are maths proofs that a statement is true without revealing the data behind it. The Agent Registry stretches the same idea to AI agents: an agent is registered under a verified Concordium account, so anyone can check that an accountable human stands behind it, without learning who that human is.

## 2. The three building blocks

### a) Concordium ID (the person's reusable identity)
- One-time setup: the user installs a Concordium-compatible wallet or the Concordium ID app, submits an ID document and a selfie to an Identity Provider, and gets back a signed digital credential (the "Identity Object") that stays on their phone.
- With a Concordium wallet, a privacy-preserving on-chain account is also created. No personal data goes on-chain.
- After that the user never uploads documents again. They just approve proofs.

### b) Verify and Access (checking a person, privately)
This is how a website or app asks a user to prove something about themselves. The live flow from Concordium's docs:
1. Our site shows a QR code (or a deep link on mobile) for this one check.
2. The user scans it with their ID app or wallet.
3. A secure WalletConnect link opens, and our backend says what it wants proven (for example "age is 18 or over").
4. Our backend writes a **Verification Request Anchor** on-chain. This is a timestamped public record that a check was started. It costs a tiny fee (Concordium pegs these fees at about €0.02).
5. The user sees "RentSphere asks you to prove you're over 18" and approves.
6. The user's app builds the zero-knowledge proof and sends it to us.
7. Our backend hands the proof to the **Verifier Service** (a small service we host), which checks it against the chain and answers simply "Verified" or "Failed".
8. We log the result as a **Verification Audit Record**, grant access, and anchor the outcome on-chain.

Two ways to check, and which one we use when:
- **Against the identity credential:** good for a plain gate ("is over 18", "is from country X") when the user isn't paying anything.
- **Against an account:** proves the user controls a specific Concordium account (and so, by extension, a verified identity). This is the standard choice when the user also makes a payment or transaction, and it needs a wallet, not the ID app.

Kinds of proof: we can ask the user to *reveal* a value (for example their country) or prove a *range* (for example "between 18 and 99"). Best practice is to prove ranges and reveal as little as possible.

### c) Agent Registry and the "Verified by Concordium" badge (checking an agent)
- The Agent Registry gives each AI agent its own on-chain ID (a decentralised identifier that looks like `did:ccd:...`) tied to the owner's Concordium account. Because that account belongs to a verified human or business, the agent inherits that accountability.
- It runs on Concordium's agent standard CIS-8004, which is compatible with Ethereum's ERC-8004 agent standard. Agents on Ethereum, Solana or 200+ other chains can register too.
- Each agent publishes an **Agent Card**: a small JSON file describing it (name, wallet addresses, MCP endpoint, what it can do). The registry stores a fingerprint (SHA-256 hash) of that card on-chain, so nobody can quietly swap the card later.
- The **badge** is just a short string: the agent's registry token address. Anyone can check it without trusting us:
  1. Decode the badge string into the registry contract and token ID.
  2. Confirm the contract is a CIS-8004 registry they trust (Concordium's official mainnet registry is `<10082,0>`; we'll use the testnet one for the hackathon).
  3. Look up the agent on-chain. That returns the owner account, the agent's wallet, its status, the card link and the card fingerprint. The status must be "Active".
  4. Download the Agent Card, hash it, and check it matches the on-chain fingerprint.
  5. Optionally, confirm an external signing key is bound to the agent.
- Concordium's MCP server exposes these checks as ready-made tools (`parse_token_address`, `agent_by_token_address` / `agent_of`, `verify_agent_card`), so another AI agent can verify ours in a few calls.
- Two related registries: **Verified by Concordium Keys** links an agent's signing keys back to the verified owner account (one account can hold up to 2,000 agents), and **Verified by Concordium Domain Control** links a website domain to the account, proving which business runs the agent.

**Spending limits are not on-chain today.** Marketing pages sometimes say an agent "carries a credential defining its spending limits." Protocol-Level Locks, which would enforce those limits on the chain, are on Concordium's roadmap and are expected from January 2027, subject to change. They are not live now. In our build, any spending cap or approved-landlords list is enforced by our own agent code, and we will label it that way. (Clarified 18 Nov 2026, after Workshop 4.)

**Important wording for judges:** the badge means *accountable*, not *endorsed*. It proves a verified, identifiable owner stands behind the agent. It does not mean Concordium audited the agent's code or approved what it does.

## 3. How this maps to RentSphere

| RentSphere need | Concordium piece | What we actually check | What we store |
|---|---|---|---|
| Tenant is a real adult | Verify and Access, identity check | Range proof: age 18 or over | Only "Verified", the time, and the audit record ID. No name, no birthdate. |
| Tenant can legally rent here (optional) | Verify and Access, reveal or set-membership proof | Country of residence is Nigeria (or another allowed list) | Only the yes/no result |
| Tenant pays rent from their own verified wallet | Verify and Access, account check | The paying Concordium account belongs to the verified tenant | The account address (it's public anyway) |
| Landlord is a real, accountable person or business | Verify and Access (person) plus Domain Control if they're a company | Landlord holds a verified Concordium account; agency proves its domain | Only the result and the account address |
| Our rent agent is trustworthy to other agents and users | Agent Registry plus badge | Our agent is registered, Active, owned by Baron's verified account, card fingerprint matches | The badge string, shown on our Agent Card and in the app |

What the user sees:
- **Tenant and landlord screens** show a "Verified" tick after a successful check, with "We never stored your ID" underneath.
- **The rent agent's profile** shows the "Verified by Concordium" badge, linked to its CCDExplorer and Agent Registry entry so anyone can check it themselves.

Why judges should like this: it's a real problem (rental fraud, fake landlords, fake tenants), it uses Concordium identity *and* the Agent Registry deeply, and it keeps personal data out of our database, which is a strong privacy and compliance story.

## 4. The flow, end to end

```mermaid
sequenceDiagram
    participant T as Tenant (wallet / ID app)
    participant App as RentSphere app
    participant BE as RentSphere backend
    participant VS as Verifier Service
    participant CC as Concordium testnet
    participant AG as Rent Agent
    participant L as Landlord (wallet)

    Note over AG,CC: One-time: Baron registers the Rent Agent in the Agent Registry<br/>under his verified account and publishes its Agent Card -> badge
    T->>App: Opens "Apply for this flat"
    App->>BE: Start tenant check (age 18+)
    BE->>CC: Write Verification Request Anchor
    App-->>T: Show QR code / deep link
    T->>T: Approve "prove you're over 18"
    T->>BE: Zero-knowledge proof
    BE->>VS: Check this proof
    VS->>CC: Check against chain state
    VS-->>BE: Verified
    BE->>CC: Anchor audit result
    BE-->>App: Tenant shows "Verified"
    L->>BE: Same check for landlord (account proof)
    BE-->>App: Landlord shows "Verified"
    App->>AG: Before acting, check counterparties are verified
    T->>AG: Checks the agent's badge (or the app does it)
    AG-->>T: Badge resolves: Active, verified owner, card hash matches
    AG->>CC: Rent payment and receipt (covered in Workshop 3 part)
```

Plain-text version, if the diagram doesn't render:

```
[Tenant wallet] --scan QR--> [RentSphere app] --> [Backend] --anchor request--> [Concordium]
      |                                              ^
      +--- zero-knowledge proof ("over 18") ---------+
                                                     |
                                    [Verifier Service] -> "Verified"
                                                     |
                          Tenant gets "Verified" tick, nothing personal stored
[Landlord wallet] --- same flow (account proof) ---> Landlord "Verified"
[Rent Agent] registered under Baron's verified account -> "Verified by Concordium" badge
Anyone (user or another agent) checks badge -> Active + verified owner + card hash matches
```

## 5. Judge Q&A prep (answers in Baron's words)

- **"How do you know a human is behind your agent?"** Our agent is registered in Concordium's Agent Registry under my Concordium account, and you can only open one after an Identity Provider verifies your ID. Anyone can check the badge on-chain without trusting us.
- **"Do you store tenants' IDs?"** No. The tenant's phone sends a zero-knowledge proof that only says "over 18". Our Verifier Service checks it and we keep just the yes/no result and an audit record.
- **"What if the agent misbehaves?"** The badge proves there's an accountable owner. Concordium's identity layer allows an identity to be revealed to authorities under justified legal circumstances, so there's a lawful route back to the owner, without exposing everyone's data day to day.
- **"Does the badge mean Concordium approved your app?"** No. It means accountable, not endorsed.
- **"Why not ask for a passport upload?"** Uploads leak data and get copied. A proof can't be reused by someone else and reveals nothing extra.
- **"Can your card be faked?"** Its SHA-256 fingerprint is on-chain. If anyone changes the card, the hash won't match.

## 6. What's next
- Part 2 (after Workshop 3 on 9 Nov): rent payments with x402, Protocol-Level Tokens and sponsored transactions, so tenants never handle fees.
- Build tasks from this part: set up the Verifier Service on testnet, add the age check to the tenant flow, add the account check to landlord onboarding, register the Rent Agent on the testnet Agent Registry, and publish its Agent Card.
- Open question to confirm in Discord or office hours: the testnet Agent Registry contract address, and whether badge verification over MCP is available on testnet.

## Sources
- Concordium docs, Verify and Access, how it works: https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/how-it-works.html
- Concordium docs, select verification method: https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/select-verification-method.html
- Concordium docs, integrate verification flow (Verifier Service): https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/integrate-verification-flow.html
- Concordium docs, Verified by Concordium badge: https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/concordium-badge.html
- Concordium, The Agent Registry, explained: https://www.concordium.com/article/the-agent-registry-explained
- Concordium, The Verified by Concordium badge: https://www.concordium.com/article/the-verified-by-concordium-badge-the-trust-mark-that-travels-with-your-agent
- Agent Registry: https://agent-registry.concordium.com/
- Encode workshop 1 notes (Concordium 101 Identity): https://www.concordium.blog/encode-concordium-101-identity/

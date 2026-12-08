# RentSphere Verified Rent Agent: Builder's Guide, Part 5
## Plugging Concordium into the agent tools we already use (MCP, Agent Cards, x402)

Written 18 Nov 2026, about 6:20 PM WAT, after Workshop 6 of Encode Club's Concordium Trusted Agents Hackathon ("Plug into the agent stack you already use", 4 to 5 PM WAT). Speaker: Doris (Concordium side), with Giles (Encode) hosting. Recording: https://www.youtube.com/watch?v=y70kzUtBFZA (56 min).

**How this was made:** YouTube had no captions yet, so I transcribed the recording's audio on the box (machine transcription, saved at `scan/w6/w6-transcript.txt`). Some words are mangled ("batch" means *badge*, "Concordion" means *Concordium*, "sign up" means *signer*). Package names below were checked against the ccd-agent-kit GitHub README, not just the audio.

Parts 2 and 3 (Workshops 3 and 4: payments and rails) are still to write, so this is numbered Part 5 to keep one part per workshop.

---

## 0. Two schedule notes from the session (read first)

- **Checkpoint 1 is this Sunday, 22 Nov** (23:59 UTC = Mon 23 Nov, 12:59 AM WAT). Giles repeated it twice. Per the 18 Nov audit, we already meet it (project created, solo team, short idea). Nothing new to submit unless you want to refresh the description.
- **Office hours may be cancelled.** Near the end Giles said, as transcribed: "We're not going to be having office hours anymore... just placing all your questions on Discord." Our schedule still lists office hours from 24 Nov to 8 Dec. Treat it as unconfirmed until Encode's email or Discord says so. Either way, questions go to the hackathon Discord.
- This was the **final workshop**.

## 1. The big idea in one paragraph

You don't have to rebuild your agent for Concordium. Any agent that speaks the standard "plugs" (Claude, Codex, OpenAI, LangChain and others) can use Concordium through three of them. **MCP** is how an agent uses tools (look up an agent, check a badge, build a transaction). **Agent-to-agent (A2A) with Agent Cards** is how one agent finds and talks to another. **x402** is how an agent pays or gets paid. Concordium adds the one thing those standards don't have: proof that a verified, accountable human or company stands behind the agent.

## 2. The building blocks

### a) MCP: the "USB-C plug" for AI tools

Doris's picture: without a standard, every agent needs a custom integration for every tool. MCP is like USB-C: one plug shape, and any agent can use any tool that exposes it. When you add an MCP server, the agent asks it once for its tool list (name, description, inputs). After that, when you ask a question like "check badge X on testnet," the model picks the right tool, the agent calls it, and the answer comes back in plain words.

### b) Concordium has two MCP servers. Know which does what.

| | **Hosted (remote) Agent Registry MCP** | **Local: CCD Agent Kit** |
|---|---|---|
| Where it runs | Concordium's server, just a URL (`https://agent-registry-mcp.concordium.com/mcp`, already in our `agent/src/config.ts`) | On your own machine |
| Keys | **Holds no keys.** Concordium doesn't want to be responsible for anyone's keys | Your keys, kept by the signer package only |
| What it can do | Read the chain, check badges and Agent Cards, search and list agents, agent history, and **build** sign-ready transaction bytes | Build, **sign** and **submit** transactions, read balances and more |
| Indexer | **Yes.** It has indexed the chain from genesis, so "list/search agents" and "agent history" work without running your own indexer (which is slow and hard) | No shared index |
| Setup | Nothing to install, no API key. Rate-limited per IP address | Install from GitHub release files; one-time key setup |
| Use it to | Find and check agents | Actually pay: sign and send |

The hosted server exposes **41 tools** in groups: discovery (needs the index: list, search, history), direct on-chain lookups (for example agent-of, owner), builders (make unsigned transactions for the registry standards), and utilities such as check-badge and verify-agent-card. There is also a REST version with docs you can try in the browser.

**The CCD Agent Kit** (https://github.com/Concordium/ccd-agent-kit, released 11 Nov and "still in development") is split into packages so keys stay in one place:

- `ccd-chain-client`: talks to the node. Builds transactions, reads balances, and submits. Never holds keys.
- `ccd-signer`: the **only** package that touches private keys. Signs bytes it is given. A human must unlock the keys first.
- `ccd-config-manager`: one-time setup (networks, where keys are stored, YubiKey support).
- Also `ccd-id-manager` (identities and proofs) and `ccd-skills`.

Doris's live demo on testnet: chain client builds a small transfer (unsigned bytes), signer signs it after a one-time unlock, chain client submits it, and the transfer showed on the testnet explorer. For the demo she exported a testnet private key from the browser wallet and gave it to the agent. Keys can also be protected with a YubiKey.

### c) Agent Cards and A2A (agent-to-agent)

An Agent Card is a public JSON file an agent hosts off-chain: name, description, capabilities, skills, and its endpoints. It follows the open A2A standard, so non-Concordium agents can read it too. Concordium adds an **extension with the badge** (the on-chain token address) so anyone can verify the agent was registered properly. The registry stores the card's **hash** on-chain, so a quietly edited card fails the check.

Doris showed a broken agent failing check-badge: empty on-chain hash, card missing the token address, and mismatched fields. Lesson: after we register, run check-badge on **our own** agent and fix every error before the demo.

### d) The safety checklist before trusting another agent

Doris said many registered agents are just tests: in one check only **4 of 148** were valid. Before RentSphere deals with any agent, check:

1. It's in the **registry contract you trust** (testnet `<12802,0>` for us; mainnet `<10082,0>`).
2. Status is **Active** (not revoked).
3. The card URL it advertises is the **one registered on-chain**.
4. The card's hash **still matches** the on-chain hash.
5. The **owner** on the card is the owner on-chain.
6. Then our own rules: for example, an allowlist of owners we've dealt with before, or caution with agents that changed very recently.
7. **Re-check every time.** Status and hashes can change after you last looked.

### e) Payments (recap of Workshop 3)

x402: an agent calls an endpoint, gets asked to pay, pays, then gets access. Usually with stablecoins (protocol-level tokens, PLTs), and it can be combined with a ZK proof ("prove you're over 18, then pay"). In Q&A Doris confirmed **agents can already pay each other in PLT stablecoins on testnet**; PLTs have been live on mainnet for about a year.

One Q&A answer matters for us: the **payment address is not necessarily tied to the owner**. A badge can be valid while the payment address on the card changes. So RentSphere must check where the money is going, not just that the badge is valid.

On "auto mode" with nobody approving: Doris recommends a human checks big transactions. For autonomous runs, keep only a very small balance in the agent's account so little is lost if the agent goes wrong. (That is already our low-balance agent account plan.)

### f) Two extra Concordium features she showed

- **Scheduled transfers:** funds sent now that become available on set dates. Few chains have this. She linked it to the coming Protocol-Level Locks. Possible future idea for instalment rent, **not in our build**.
- **Alias accounts:** many addresses that land in the same account (exchanges use one per depositor). Possible future idea for per-tenant deposit addresses, **not in our build**.

### g) Roadmap she gave (targets, can move)

Live now: Agent Registry and badge, dashboard, external keys from 200+ chains, the hosted MCP server, A2A-compatible cards, x402 flows. Coming: more Agent Kit features; an **AI agent ID** (give an agent a narrower set of attributes); an **agent identity provider**; **Protocol-Level Locks** (with Verify and Pay working with them); a **Concordium signer** that keeps keys away from agents with finer authorisation. None of the "coming" items should be in our demo as if live.

### h) Her "one hour" build order

1. Add the hosted registry MCP to your agent.
2. Register your agent on testnet (the registry web flow is fine).
3. Publish your Agent Card with the badge, built with the MCP builder tools, and host it.
4. Verify badges.
5. Add stablecoin (PLT) payments with x402.

Tips: **always pass the network** (testnet). The default may be mainnet and you won't notice. Restart your agent after adding an MCP server so it loads the tools. There's also a text file for agents on the Concordium docs site and a downloadable skill file that teaches an agent Concordium's concepts.

## 3. How this maps to RentSphere

| RentSphere step | Workshop 6 piece | Where we are (honest) |
|---|---|---|
| Rent Agent checks the landlord agent before paying | Hosted MCP: check-badge / verify-agent-card, plus the 7-point checklist | `agent/` has an MCP client (`mcp.ts`) and `npm run check-badge`. Code exists; not yet shown working in a recorded demo, and the full checklist (owner, card URL, payment address) isn't coded yet |
| Find landlord agents | Hosted MCP search/list (uses Concordium's index) | Not built. Optional; a fixed landlord allowlist is simpler for the demo |
| Register the Rent Agent | Registry web flow or MCP builder tools; Baron's verified testnet account signs | Done, 2 Dec 2026: Agent #1656, badge valid |
| Publish our Agent Card with badge | A2A card + Concordium badge extension, hash on-chain | Done, 2 Dec 2026: card hosted with the badge, hash anchored by `setAgentURI`, check-badge passes with zero issues |
| Agent signs and sends rent payment | CCD Agent Kit: chain client builds, signer signs, chain client submits | Not done. Only the low-balance **testnet** agent key, kept on the box, never in git |
| Pay in stablecoins | x402 + PLT on testnet (confirmed possible) | Not done |
| Safety when no human approves | Small balance + our own caps | Planned as application-level rails (Locks aren't live) |
| Works with other agent stacks | MCP + A2A are open standards | True by design once the card is published |

## 4. The flow, step by step (target demo)

```
1. Tenant proves 18+ (Verify and Access). We keep only yes/no + audit id.
2. Landlord's agent is looked up through the hosted MCP on TESTNET.
3. Rent Agent runs the checklist: trusted registry, Active, card URL matches,
   card hash matches, owner matches, landlord on our allowlist,
   payment address is the one we expect.
4. If any check fails: refuse and log why. No payment.
5. If all pass: chain client builds the payment (x402 / PLT),
   signer signs with the low-balance testnet agent key,
   chain client submits. Expiry time set on the transaction.
6. Tx hash + receipt shown and linked on CCDExplorer. Audit log updated.
```

## 5. Judge Q&A prep (answers in Baron's words)

- **"Why MCP?"** It's the standard plug every big agent already supports. Our Rent Agent checks badges through Concordium's hosted MCP server, so we didn't write custom chain code for lookups, and any other agent could do the same checks on us.
- **"Does Concordium hold your keys?"** No. The hosted server holds no keys; it only reads and builds. Signing happens locally with the Agent Kit's signer, and only on our low-balance testnet agent account.
- **"How do you know the landlord's agent is real?"** We check it's in the trusted registry, Active, its card hasn't been changed (hash match), the owner matches, and the landlord is on our list. We re-check every payment, because status can change.
- **"A badge is valid, so is the payment safe?"** Not by itself. The payment address isn't necessarily tied to the owner, so we check the payment address too.
- **"What if the agent goes rogue in auto mode?"** It only has a small balance, and our own code caps payments. On-chain locks aren't live yet; when they ship, we'd move the limits there.
- **"Can it work with agents on other chains or stacks?"** Yes. Agent Cards follow the open A2A standard, and agents on other chains can register their external keys with Concordium.
- **"Do you use scheduled transfers or alias accounts?"** Not in this build. They're ideas for later (instalment rent, per-tenant deposit addresses).

## 6. What's next

1. **19 Nov:** Baron sets up the testnet wallet and test ID and sends only the public address. No seeds, no keys.
2. Run `npm run doctor` and `check-badge` against a known-good testnet agent, always with network = testnet.
3. Register the Rent Agent (Baron signs), publish the Agent Card with the badge, then run check-badge on our own agent until it's clean.
4. Add the full checklist to the agent, including owner and payment-address checks.
5. Try the CCD Agent Kit (chain client + signer) for one tiny testnet transfer, as in the demo. Keys stay on the box, out of git. (Note: the kit needs Node.js 22.23.4 or newer and native build tools.)
6. Then x402 with a testnet PLT stablecoin, and the 3-minute demo.
7. Confirm on Discord or by email whether office hours still run. Post our questions there either way.
8. Still owed: guide Parts 2 and 3 (Workshops 3 and 4).

## Sources

- Workshop 6 recording, Encode Club, 18 Nov 2026: https://www.youtube.com/watch?v=y70kzUtBFZA
- Machine transcript of that recording: `/workspace/hackathons/concordium-trusted-agents/scan/w6/w6-transcript.txt`
- CCD Agent Kit README: https://github.com/Concordium/ccd-agent-kit
- Event page: https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon/events/workshop-6-plug-into-your-agent-stack
- Our repo: `repo/agent/src/mcp.ts`, `repo/agent/src/config.ts`, `repo/docs/submission-draft.md`
- Earlier parts: `guide/01-verified-human-behind-the-agent.md`, `guide/04-ship-to-production-company-identity.md`

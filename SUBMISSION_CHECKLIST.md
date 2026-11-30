# Submission checklist

**Target: Wed 9 Dec 2026, 6:00 PM WAT** (buffer). Hard lock: Thu 10 Dec 2026, 12:59 AM WAT (= Wed 9 Dec 23:59 UTC). Late submissions can't be judged.

**Current status (30 Nov 2026):** pay page, a real testnet rent payment, receipts and email are live. Agent Card is hosted. Registry registration is **not** signed yet. 18+ Verify and Access is not a live pay-page step. Repo stays private. Do not submit until Baron says so. Plan: [docs/submission-plan-2026-11-30.md](docs/submission-plan-2026-11-30.md).

Submit from the project page: https://www.encodeclub.com/my-programmes/concordium-trusted-agents-hackathon

## Required (from the brief)

- [ ] **Description**: what we built, how it works, which Concordium components it uses (draft in the audit, section 6.4; needs Baron's OK)
- [ ] **Public code repository**: this repo, switched from private to public with Baron's OK (planned 7 Dec)
- [ ] **Demo video, 3 minutes or less**: one unbroken flow (tenant proves 18+, landlord verified, agent checks badges via MCP, x402 rent payment, receipt on CCDExplorer), real testnet tx hashes on screen, Baron's voiceover
- [ ] **CCDExplorer link** showing the agent, contract or transactions (agent registration + rent payment tx)
- [ ] **Path to production write-up**: what it takes to go live on mainnet with real users ([docs/path-to-production.md](docs/path-to-production.md))

## Must be true

- [ ] Runs on Concordium **testnet**
- [ ] Meaningful use of at least one Concordium component (we target: Concordium ID / Verify and Access, Agent Registry + badge, Agent Registry MCP server, x402, sponsored transactions)
- [ ] No secrets in git history (run a secret scanner such as `gitleaks detect` over the full history before going public)
- [ ] Every link opens in a logged-out browser
- [ ] Baron can explain every part without notes (judge Q&A in guide Part 1, section 5)
- [ ] Screenshot of the submission confirmation saved

## Judging criteria

- Depth of integration (identity, Agent Registry, agent payments)
- Credible path to production
- It works: clear end-to-end demo
- Usefulness: a real problem for real people

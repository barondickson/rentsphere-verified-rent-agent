# Docs

## Builder's guide

| Part | Workshop | File | Status |
|---|---|---|---|
| 1. A verified human behind the agent (Concordium ID, Verify and Access, Agent Registry, badge) | W1 + W2 | [guide/01-verified-human-behind-the-agent.md](guide/01-verified-human-behind-the-agent.md) | Done (4 Nov). Testnet registry answered: CIS-8004 `<12802,0>`, CIS-8 `<12801,0>` |
| 2. Pay and get paid (PLTs, x402, sponsored transactions) | W3 (9 Nov) | [guide/02-pay-and-get-paid.md](guide/02-pay-and-get-paid.md) | Written 23 Nov 2026 from the W3 recording notes and the x402 docs |
| 3. Inside the rails and the law (Locks roadmap, EU AI Act Art. 12) | W4 (11 Nov) | [guide/03-inside-the-rails.md](guide/03-inside-the-rails.md) | Written 23 Nov 2026 from the W4 recording notes |
| 4. Ship to production, company identity (LEI, Dfns, wallet SDKs, Tether WDK, fees) | W5 (16 Nov) | [guide/04-ship-to-production-company-identity.md](guide/04-ship-to-production-company-identity.md) | Written 18 Nov 2026. **Rewritten** from the Workshop 5 recording notes; the 16 Nov chat draft was never found |
| 5. Plug into your agent stack (MCP, A2A, Agent Card) | W6 (18 Nov) | [guide/05-plug-into-your-agent-stack.md](guide/05-plug-into-your-agent-stack.md) | Written 18 Nov 2026 after W6 (audio transcript) |

## Other docs

- [security.md](security.md): signing model and key handling
- [path-to-production.md](path-to-production.md): mainnet plan (submission item, written 30 Nov 2026)
- [submission-draft.md](submission-draft.md): draft description for the Encode form (needs Baron's OK)
- [demo-script.md](demo-script.md): demo video script, shot list and voiceover
- [submission-plan-2026-11-30.md](submission-plan-2026-11-30.md): dated plan through 7 Dec, with Baron's 5 Dec check day
- [agent-registration.md](agent-registration.md): owner-signed testnet registration steps
- [payment-flow.md](payment-flow.md): tenant-signed x402-style rent payment, receipt and audit log
- [connectivity.md](connectivity.md): reaching testnet when gRPC port 20000 is blocked
- [pay-rent-ui.md](pay-rent-ui.md): the browser Pay page, wallet and fee-free (facilitator pays the fee) options
- [tester-guide.md](tester-guide.md): step-by-step testnet guide for external testers

## Key references

- Agent Registry technical reference: https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/index.html
- Verified by Concordium badge: https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/concordium-badge.html
- Verify and Access: https://docs.concordium.com/en/mainnet/how-to/concordium-id/verify-and-access/how-it-works.html
- x402 on Concordium: https://docs.concordium.com/en/mainnet/how-to/integrations/x402-integration.html
- Web SDK: https://github.com/Concordium/concordium-node-sdk-js (npm `@concordium/web-sdk`, pinned 12.0.2)
- dApp examples: https://github.com/Concordium/concordium-dapp-examples (`simpleAgeVerification`, `sponsoredTransactions`)
- ccd-agent-kit: https://github.com/Concordium/ccd-agent-kit
- Agent Registry app: https://agent-registry.concordium.com/
- Hosted MCP: https://agent-registry-mcp.concordium.com/mcp (default network is mainnet; always pass `network: "testnet"`)
- Testnet faucet: https://docs.concordium.com/en/mainnet/tutorials/plt/request-ccd.html
- Explorers: https://ccdexplorer.io/ (required by the brief), https://testnet.ccdscan.io (MCP `explorer_base`)

# RentSphere Verified Rent Agent

An accountable rent-payment agent on **Concordium testnet**, built for the Encode Club x Concordium **Trusted Agents Hackathon** (Nov to Dec 2026).

> Status (8 Dec 2026): **testnet pay page live**. The Rent Agent is registered as **Agent #1656** on the testnet Agent Registry, and its badge is valid, with the on-chain Agent Card hash matching the hosted card (`setAgentURI` signed 2 Dec 2026, see [docs/agent-registration.md](docs/agent-registration.md)). Real rent payments are on chain, and receipts and email work. Landlords have a payments-received page and a rent due link with QR. 18+ Verify and Access is designed, not yet a live pay-page step.

## Demo and on-chain links

- **Demo video:** [RentSphere: Verified Rent Payments with On-Chain Receipts on Concordium](https://youtu.be/uZF8GF5hFTo) (YouTube)
- **Demo rent payment, 8 Dec 2026** (100 CCD, memo `RentSphere rent 3B 2027-01 ref rr_75582583a1a3`): https://ccdexplorer.io/testnet/transaction/2048dcda80b00210b284c0331450ba19824dbb7fedf32c8aa23cb1853f4c0e08
- Earlier rent payment, 30 Nov 2026 (100 CCD): https://ccdexplorer.io/testnet/transaction/e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f
- Agent registration, `CIS-8004.register`, 2 Dec 2026 (Agent #1656): https://ccdexplorer.io/testnet/transaction/f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697
- `setAgentURI`, 2 Dec 2026 (anchors the Agent Card hash): https://ccdexplorer.io/testnet/transaction/e12d86befced550d0e9b37e1801900a6b9ca096208b9bc4f11dee06a98c2a577
- Badge check (Agent #1656): https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9W9mU7WLHbApUVjmhG
- Pay page: https://rentsphere-pay-barondixon-technologies.vercel.app/pay
- Path to production (mainnet plan): [docs/path-to-production.md](docs/path-to-production.md)

## What it is

RentSphere Verified Rent Agent pays rent only between verified people.

- **Tenants** prove they are adults (and optionally their country) with **Concordium ID** and **Verify and Access**. We never see or store their documents, only a yes/no result and an audit record ID.
- **Landlords** prove they control a verified Concordium account.
- **The Rent Agent** is registered in the **Concordium Agent Registry** (CIS-8004) with a **Verified by Concordium badge**, under the verified account of an accountable owner.
- **Before paying**, the Rent Agent checks the landlord agent's badge over Concordium's **hosted Agent Registry MCP server** and refuses to deal if it is not Active or its Agent Card hash does not match.
- **Landlords** get a read-only **payments received** page (public chain data) and a **rent due link with QR** that prefills the pay page for the tenant.
- **Rent is paid** with an x402-style flow on Concordium testnet. The agent builds the payment request, the **tenant signs it in their own Concordium wallet** (the agent holds no payment key), and Concordium's hosted x402 facilitator verifies it, pays the network fee (sponsored transaction) and settles it on chain. Every payment leaves a receipt and an audit record you can check on CCDExplorer.

## The problem

In Lagos and across Nigeria, fake landlords, fake agents and rent scams cost families up to a year's rent paid upfront. Renters are asked to upload ID documents to strangers, and those documents leak and get reused. There is no cheap way to check that the person (or the bot) you are paying is real and accountable.

## How it uses Concordium

| Concordium component | How we use it | What we store |
|---|---|---|
| **Concordium ID + Verify and Access** | Tenant proves "age 18 or over" (range proof); optional country check; landlord proves account control | Only "Verified", the time and the audit record ID |
| **Verifiable credentials / ZK proofs** | Proofs are checked by our Verifier Service against the chain; nothing personal is revealed | Nothing personal |
| **Agent Registry (CIS-8004), testnet contract `<12802,0>`** | The Rent Agent is registered under the owner's verified account; its Agent Card SHA-256 is anchored on-chain; badge = CIS-2 token address. CIS-8 key registry is `<12801,0>` | Badge string, token id |
| **Hosted Agent Registry MCP server** (`https://agent-registry-mcp.concordium.com/mcp`) | `check_badge`, `is_active`, `verify_agent_card`, `build_agent_card`, `build_register` (sign-ready payloads; the owner signs) | n/a |
| **x402-style payments** (skeleton built 23 Nov) | Agent builds the 402 requirements + `TransferWithMemo`; tenant signs in their wallet; agent verifies finalized tx (sender, recipient, amount, memo) via wallet-proxy. See [docs/payment-flow.md](docs/payment-flow.md) | Tx hash, receipt, audit entry hash |
| **Pay rent in the browser** (live) | https://rentsphere-pay-barondixon-technologies.vercel.app/pay: connect Concordium Wallet, see the 402 terms, pay with the wallet or fee-free (the Concordium x402 facilitator pays the fee), get the receipt + CCDExplorer link. See [docs/pay-rent-ui.md](docs/pay-rent-ui.md); external testers: [docs/tester-guide.md](docs/tester-guide.md) | Tx hash, receipt, audit entry hash |
| **Sponsored transactions / hosted facilitator** (wired 23 Nov, live on testnet) | x402 v2 `exact`: tenant signs a sponsored `TransferWithMemo`; Concordium's facilitator verifies, pays the fee and settles. `npm run x402:check` proves it live | Facilitator `/supported` + `/verify` responses, settlement tx hash |

The badge means **accountable, not endorsed**: it proves a verified owner stands behind the agent. It does not mean Concordium audited the agent. Protocol-Level Locks (on-chain spending limits) are on Concordium's roadmap and **not live**; any limit in this build is enforced by our own code.

## Architecture

```mermaid
flowchart LR
    subgraph Users
        T[Tenant<br/>Concordium wallet / ID app]
        L[Landlord<br/>Concordium wallet]
    end
    subgraph RentSphere
        UI[RentSphere UI<br/>ui/ - Vite + React]
        BE[Backend + Verifier Service]
        RA[Rent Agent<br/>agent/ - TypeScript]
        AUD[(Audit log<br/>yes/no + record IDs only)]
    end
    subgraph Concordium testnet
        VA[Verify and Access<br/>request anchors + proofs]
        REG[Agent Registry CIS-8004<br/>contract 12802,0]
        MCP[Hosted Agent Registry MCP]
        PAY[x402 payment + sponsor]
        EXP[CCDExplorer]
    end
    LA[Landlord Agent<br/>also registered]

    T -- ZK proof: age 18+ --> BE
    L -- account proof --> BE
    BE <--> VA
    BE --> AUD
    UI <--> BE
    UI --> RA
    RA -- check_badge / verify_agent_card --> MCP
    MCP --> REG
    RA -- checks badge of --> LA
    RA -- builds payment request --> T
    T -- signs rent transfer in own wallet --> PAY
    RA -- verifies finalized tx --> PAY
    PAY --> EXP
    REG --> EXP
```

Signing model: see [docs/security.md](docs/security.md). **The agent holds no private key at all.** Tenants sign each rent payment in their own Concordium wallet, and the **agent registration is signed by the owner (Baron) from his verified account**, so the badge traces back to an accountable human.

## Testnet accounts (public addresses only)

| Role | Testnet address | Notes |
|---|---|---|
| Owner (Baron, verified account; owns the agent registration) | `394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ` | Account index 19756 on testnet. No keys in this repo, ever |
| Rent Agent | holds no account key | Tenants sign payments; see [docs/payment-flow.md](docs/payment-flow.md) |

Agent Card: [agent-card/agent-card.json](agent-card/agent-card.json), hosted at `https://rentsphere-delta.vercel.app/.well-known/agent-card.json`, SHA-256 `217468cb5e28ecc6ea755977e3c94061bb46729ea773511ad355194e71a2e239` (includes badge token for Agent #1656; anchored on chain by the setAgentURI transaction [e12d86be...](https://ccdexplorer.io/testnet/transaction/e12d86befced550d0e9b37e1801900a6b9ca096208b9bc4f11dee06a98c2a577), see docs/agent-registration.md).

If your machine blocks gRPC port 20000, run `SKIP_GRPC=1 npm run doctor`; reads go over the wallet-proxy and MCP on HTTPS. See [docs/connectivity.md](docs/connectivity.md).

## Repository layout

```
agent-card/ Agent Card JSON (A2A + Concordium badge extension) and the register payload preview
agent/      TypeScript Rent Agent (Concordium web-sdk 12.x + MCP client), testnet only
ui/         RentSphere UI prototype (Vite/React, mock data; Concordium wiring to come)
docs/       Builder's guide parts, security model, path to production, submission description
```

## Setup

Requirements: Node.js 20+.

```bash
cd agent
npm install
cp .env.example .env      # fill in public addresses only; .env is git-ignored
npm run doctor            # read-only: MCP server, testnet node, registry contract, owner account
npm run check-badge -- <badge-token-address>
npm run typecheck
npm test                  # payment flow tests
npm run rent:server       # x402 rent endpoint, see docs/payment-flow.md
npm run x402:check        # live check of Concordium's hosted x402 facilitator (needs CONCORDIUM_X402_FACILITATOR_KEY in agent/.env)
```

Environment variables (see [agent/.env.example](agent/.env.example)):

| Variable | Meaning |
|---|---|
| `CONCORDIUM_NETWORK` | Must be `testnet` (mainnet is refused) |
| `CONCORDIUM_GRPC_HOST` / `CONCORDIUM_GRPC_PORT` | Testnet node, default `grpc.testnet.concordium.com:20000` (TLS) |
| `CONCORDIUM_EXPECTED_GENESIS` | Testnet genesis hash; the agent refuses any other chain |
| `AGENT_REGISTRY_INDEX` / `AGENT_REGISTRY_SUBINDEX` | `12802` / `0` |
| `AGENT_REGISTRY_MCP_URL` | `https://agent-registry-mcp.concordium.com/mcp` |
| `AGENT_DATA_DIR` | Where requests, receipts and the audit log live (default `agent/.data`, git-ignored) |
| `RENT_MAX_PER_PAYMENT_CCD` / `RENT_MAX_PER_DAY_CCD` / `RENT_LANDLORD_ALLOWLIST` | RentSphere limits (our code, not on-chain locks) |
| `OWNER_ACCOUNT_ADDRESS` | Public address of the owner's verified account (default: Baron's testnet address above) |
| `WALLET_PROXY_URL` | Testnet wallet-proxy, default `https://wallet-proxy.testnet.concordium.com` (HTTPS fallback for reads) |

UI prototype:

```bash
cd ui
npm install
npm run dev               # http://localhost:5173
```

## License

[MIT](LICENSE)

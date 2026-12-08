# Testnet connectivity from the build machine

Checked 23 Nov 2026.

## Problem

The agent's build box sits behind an egress proxy that only passes **HTTPS on port 443**. Concordium's node gRPC API is on **port 20000** (`grpc.testnet.concordium.com:20000`), so direct gRPC (and gRPC-web, same port) fails with a TLS EOF. Tried: `grpc.testnet.concordium.com:20000` and `:443`, `node.testnet.concordium.com:20000`, `grpc.testnet.concordium.software:20000`, and the explicit CONNECT tunnel. All fail. Any non-443 port fails (also tested against a public port-check host), so this is the box, not Concordium.

## Workaround (working)

| Need | Path that works on 443 | Verified |
|---|---|---|
| Account balance, nonce, index, history | Wallet-proxy REST `https://wallet-proxy.testnet.concordium.com` (`/v1/accBalance/{addr}`, `/v0/accNonce/{addr}`, `/v0/accTransactions/{addr}`) | Yes, `agent/src/walletProxy.ts`, `SKIP_GRPC=1 npm run doctor` |
| Chain health / last final time | wallet-proxy `/v0/health`; MCP `network_status` | Yes |
| Fee estimates | wallet-proxy `/v0/transactionCost` | Yes (simple transfer 501 NRG) |
| Transaction status | wallet-proxy `/v0/submissionStatus/{hash}` | Yes (endpoint answers) |
| Agent Registry reads, badge checks, card checks, sign-ready payloads | Hosted MCP `https://agent-registry-mcp.concordium.com/mcp` (and its REST `/v1/...`) | Yes |
| Submit a signed transaction | wallet-proxy `PUT /v0/submitTransfer` (signed account transaction, same path the mobile wallets use) | Endpoint is live and validates input. **Not tested end to end**: no agent key exists and nothing has been signed |

## Still open

- Generic smart-contract reads (`invokeContract`) and building transactions with the web-sdk's gRPC client need gRPC. Options: (a) use the MCP builders and wallet-proxy submit; (b) run the signing agent somewhere with open egress (Baron's machine, a Vercel function, or a small cloud VM) and keep the box for code and reads; (c) ask the box owner to allow port 20000 egress.
- Owner actions (register, setAgentURI) don't depend on the box at all: Baron signs them in the Browser Wallet, which talks to the node itself.

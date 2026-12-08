# RentSphere Verified Rent Agent: Builder's Guide, Part 2
## How an agent pays and gets paid on Concordium (PLTs, sponsored transactions, x402), and how we use it for rent

Written 23 Nov 2026 (WAT) from Workshop 3 of Encode Club's Concordium Trusted Agents Hackathon ("Let your agent pay and get paid", Mon 9 Nov, 4 to 5 PM WAT). Speaker: Doris Benda, with Giles (Encode) hosting. Recording: https://www.youtube.com/watch?v=fXEdhhGv774 (1 hr).

**How this was made:** from the YouTube auto-captions (notes in `workshop-lessons.md`) plus Concordium's x402 docs page (https://docs.concordium.com/en/mainnet/how-to/integrations/x402-integration.html, read 23 Nov). Auto-captions mangle some words ("facet" means *faucet*). Nothing here is claimed as built until the repo has it.

---

## 1. The big idea in one paragraph

An agent that only talks is not much use. To be useful it has to pay for things and get paid, on its own, without a human typing card numbers. Concordium gives it three pieces. **Protocol-Level Tokens (PLTs)** are stablecoins built into the chain itself, so a payment is a simple, cheap transfer that can carry a note (a memo). **Sponsored transactions** let someone else (us) pay the network fee, so the person paying rent never needs CCD and never sees a fee prompt. **x402** is the web standard that lets a service say "pay me first" in plain HTTP, and lets an agent pay and carry on. Because every Concordium account is tied to a verified identity, the money always moves between accountable people.

## 2. The building blocks

### a) Protocol-Level Tokens (PLTs): stablecoins built into the chain

- On most chains a token is a smart contract (ERC-20 on Ethereum, CIS-2 on Concordium). A PLT is different: it lives **in the protocol itself**, not in a contract.
- **Only identity-verified accounts can hold PLTs.** Smart contracts cannot. That is a strong fit for rent: the money can only sit with real, verified people.
- Issuing a PLT is a heavy process (the foundation has to agree). In practice they are used for established stablecoins.
- The issuer has a governance account that can keep an **allow list** or **deny list** and can **pause** the token.
- On the explorer a PLT move shows as a **"token update"**, not a "contract update".
- Several steps can be **batched into one transaction** that either all happens or none of it does (Doris's faucet demo: add to allow list, mint, transfer in one go).
- **Every transfer can carry a memo.** Any text, for example an invoice number. For us: "Rent, Flat 3B, December 2026".
- Testnet: there is a faucet that gives **100 EU demo stablecoins** after you prove EU nationality with a zero-knowledge proof (allowlist site: https://allowlist.testnet.concordium.com/). Baron's test identity must have the right attribute for that. If not, we pay in test CCD and say so.

### b) Sponsored transactions: someone else pays the fee

- Live since **March 2026**. They work for **any transaction type**: payments, smart-contract calls, registry actions, and so on.
- The **sender signs** to approve the action. A **sponsor** (our backend) **co-signs and pays the CCD fee**.
- The user's wallet shows a **zero fee**. On the explorer the cost appears under the sponsor, with a sponsor mark.
- Rules Doris stressed: the sponsor's key must **never be in GitHub** and **never in the frontend**. The backend builds the transaction.
- Concordium already runs a sponsor for the Agent Registry, but not a general "pay for everything" sponsor (that would get drained).

### c) x402: "402 Payment Required", finally used

The web has had the status code "402 Payment Required" for decades with nobody using it. x402 turns it on. The flow on Concordium (from the docs page):

1. The agent asks for something: `GET /rent/flat-3b/december`.
2. The service answers **402** with the price, the recipient and what proof it needs.
3. The agent proves what is needed (for example "tenant is 18+", a zero-knowledge proof) and **sends the payment** on Concordium. It gets a transaction hash.
4. The agent asks again, this time with an `X-PAYMENT` header carrying the payment details and the hash.
5. A **facilitator** (a checking service) verifies the proof, checks the payment matches the request, and asks the chain for the transaction status (`getTransactionStatus`).
6. Once it is confirmed, the service answers with the result: "rent marked paid, receipt #...".

The buyer agent may hold no CCD at all: the facilitator or sponsor can pay the fee. Concordium has a hosted testnet facilitator, **available on request with an API key** (Piotr, Discord 17 Nov), or we can run one ourselves.

### d) Verify and Access vs Verify and Pay

- **Verify and Access:** prove something (over 18), get access. Covered in Part 1.
- **Verify and Pay:** prove something **and** pay. The backend only delivers when **both** the proof and the payment check out. This is exactly rent: a verified adult tenant pays a verified landlord.

### e) Today's limits are "soft" (be honest about this)

- x402 spending controls today live in **our code**, not on the chain. Doris called them "soft constraints".
- **Protocol-Level Locks** (on-chain spending limits) are planned, not live. See Part 3.
- Roadmap she gave (can change): a MiCA-licensed stablecoin on mainnet in December; Locks in January; research on "Concordium signers" so keys stay away from the agent.

## 3. How this maps to RentSphere

| Building block | RentSphere use | Status (8 Dec 2026) |
|---|---|---|
| PLT (EU demo stablecoin) or test CCD | The rent money. The memo carries the flat, month and invoice number | Live in test CCD on testnet (real rent payments on chain). PLT stablecoins are not used |
| Sponsored transactions | RentSphere pays the network fee, so the tenant never needs CCD | Live on testnet. The pay page offers a fee-free option where the tenant signs a sponsored `TransferWithMemo` and Concordium's hosted x402 facilitator pays the fee. The sponsor key is the facilitator's, not ours |
| x402 | The landlord side (or the RentSphere backend) answers "402: pay this much to this verified landlord" and the Rent Agent pays | Live on testnet. The rent endpoint answers 402 with the payment terms, and Concordium's hosted x402 facilitator (x402 v2 `exact`) verifies and settles |
| Verify and Pay | Rent counts as paid only if the tenant's 18+ proof **and** the payment both check out | Not built |
| Receipt | Tx hash + memo + explorer link + audit record (Part 3) | Live. Receipts carry the tx hash, memo, CCDExplorer link and audit entry hash, can be recovered later from the transaction hash, and can be emailed |

## 4. The flow, end to end (target demo)

1. Tenant opens RentSphere and taps "Pay December rent".
2. RentSphere asks the Rent Agent to pay. The Rent Agent calls the rent endpoint and gets **402**: amount, landlord account, needs "tenant 18+".
3. The Rent Agent checks the **landlord agent's badge** over the hosted MCP (Part 1 and Part 5). Not Active, or the card hash does not match? It stops.
4. The tenant's 18+ proof is already on file as "Verified" (Part 1), or the tenant proves it now.
5. The payment goes out as a **sponsored** transfer with the memo "Rent, Flat 3B, Dec 2026". The tenant pays no fee.
6. The facilitator checks the transaction status on chain and confirms.
7. RentSphere shows "Rent paid" with the receipt and the CCDExplorer link.

## 5. Judge Q&A prep (answers in Baron's words)

- **"Why not just use a bank transfer?"** Bank transfers don't tell you the landlord is real. Here the money can only go to an account backed by a verified identity, and the agent checks the landlord's badge before paying.
- **"Does the tenant need crypto?"** No. We sponsor the fee, so they never hold CCD for gas. In production the wallet sits behind the app (Part 4).
- **"What stops the agent overspending?"** Today, limits in our own code: per payment, per day, and only to landlords on an allow list. When Concordium's Locks go live, those limits move on-chain. We don't claim Locks are live.
- **"What is x402 doing here?"** It is the standard way for a service to say "pay first". Our Rent Agent can pay any x402 service, not only ours.
- **"Is the stablecoin real money?"** On testnet, no. It is a demo stablecoin (or test CCD). The path to mainnet uses a licensed stablecoin.

## 6. What's next

- Baron OKs the facilitator API key request (draft ready).
- Bot builds the x402 rent endpoint and the payment, then adds the sponsor so the tenant pays no fee.
- Check if Baron's test identity can use the EU demo stablecoin faucet. If not, pay in test CCD.
- Watch the W3 recording (1 hr) so you can explain sections 2c and 2d without notes.

## Sources

- Workshop 3 recording: https://www.youtube.com/watch?v=fXEdhhGv774 (notes in `workshop-lessons.md`)
- x402 on Concordium: https://docs.concordium.com/en/mainnet/how-to/integrations/x402-integration.html
- Request test CCD: https://docs.concordium.com/en/mainnet/tutorials/plt/request-ccd.html
- Testnet PLT allowlist: https://allowlist.testnet.concordium.com/ (Pablo, Concordium Discord, 9 Nov)
- Facilitator on request: Piotr, Encode Discord #general, 17 Nov

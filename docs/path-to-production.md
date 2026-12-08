# Path to production

What it would take to take RentSphere Verified Rent Agent from Concordium **testnet** to **mainnet**, in front of real tenants and landlords. This is a submission item for the Encode Club x Concordium Trusted Agents Hackathon. It is a plan, not a claim that we are live on mainnet.

Written 30 Nov 2026, from the Workshop 5 notes and [guide Part 4](guide/04-ship-to-production-company-identity.md).

## Where we are today (testnet)

The pay page runs on Concordium testnet. A tenant can connect a Concordium Wallet, get payment terms, sign a `TransferWithMemo`, and receive a receipt with a CCDExplorer link. A fee-free path is wired through Concordium’s hosted x402 facilitator, which pays the network fee. Receipts can be recovered from a finalized transaction hash and emailed. The agent holds no payment key. The Agent Card is hosted, and the Agent Registry MCP server is used as a read-only testnet client. The Rent Agent is registered on the testnet Agent Registry as Agent #1656, and its badge is valid, with the on-chain card hash matching the hosted card. A live 18+ Verify and Access step in the pay flow is still to be finished on testnet.

This is enough to learn the rails. It is not a product for a Lagos tenant who should never have to think about seed phrases.

## 1. An accountable business, not only a personal test account

On testnet the agent is registered under a personal verified account. That is acceptable for a hackathon. For real users, the Verified by Concordium badge should trace back to **RentSphere as a company**.

- Form or confirm the real company. If it already has a Legal Entity Identifier (LEI), move that LEI to Global Finreg (about three to five days) and use it to obtain a Concordium business identity. If it has no LEI, go through the standard document check.
- Issue a Concordium **business** identity and account through Global Finreg on **mainnet**. Testnet Global Finreg auto-approves and is useful practice only. It is not a real company identity.
- Optionally add protocol-level multi-sig on the company account (for example two of three directors), set up in the desktop wallet or the Concordium client, not the browser wallet alone.
- Add Verified by Concordium **Domain Control** for the public rentsphere domain, so users can see the site and the company identity belong together.
- Re-register the agent on the **mainnet** Agent Registry `<10082,0>` from the company’s verified account, with a new Agent Card URL and a new on-chain hash. Do not reuse the testnet registration.

## 2. Users never have to be “crypto users”

The hackathon demo uses the Concordium Browser Wallet on testnet, so judges can see a real signature. That is the wrong experience for production.

- Hold user keys in a **wallet-as-a-service** (Workshop 5 pointed to a custody API, identified in our notes as Dfns) or in a **branded wallet** that still says RentSphere on the screen.
- The user should create an account, pay rent, and see a receipt. They should not install a generic crypto wallet, write down a seed phrase, or pick a network.
- Tether’s Wallet Development Kit can be trialled as an experimental path. It is new and in beta. Seed phrases must never go in git, in chat, or in the product’s ordinary flow.
- Do not hold user keys on our own server as the default. If we ever did, we would be responsible for those keys, and we would say so clearly.

## 3. Fees: no surprise prompts, and a written cost

Every user-facing transaction should be **sponsored**, including rent payments and the small on-chain anchors used by Verify and Access.

- Concordium’s docs put a verification request anchor at about **EUR 0.02**. We will also need a real figure for each sponsored rent payment.
- We will write down who pays: the company, the landlord, or a small service fee in local currency, never a raw gas prompt in the tenant’s face.
- The testnet facilitator already shows this pattern: the tenant can sign, and a fee payer submits and pays the network fee. Production needs a production facilitator or sponsor account, with the sponsor key only on a locked-down backend, never in the browser or in git.

## 4. Identity proofs, without holding documents

- Keep using Concordium ID and Verify and Access so a tenant can prove “18 or over” (and, if we need it, country) with a zero-knowledge proof.
- Store only the yes or no, the time, and an audit record id. No name, no birth date, no ID image. That is the story for Nigeria’s NDPA and for EU AI Act Article 12 style record keeping.
- Filter proofs by the correct **identity-provider index**. Global Finreg is index 4 on testnet. Mainnet indexes are different. Never ship a testnet index in a mainnet build.
- Anchor only a hash of our audit chain on chain if we need a public checkpoint. Do not put personal data in a `registerData` transaction.

## 5. New keys on mainnet

- Mainnet needs a **fresh custody decision and new keys**. Nothing in this repo is approved for mainnet. Do not reuse testnet keys or the testnet owner account as the production company account.
- The Rent Agent should still hold no payment key. Tenants (or the wallet-as-a-service acting for them) sign each payment. The company account is only for registry ownership and, if needed, fee sponsorship.

## 6. Limits and escrow

- Protocol-Level Locks (on-chain spending limits and escrow) are on Concordium’s roadmap, expected from January 2027, and are **not live** today. We will not tell users or judges that locks are already on chain.
- Until they ship, per-payment caps, daily caps, and an allow list of landlords stay in our agent code, clearly labelled as application limits.
- When locks ship, use them for rent escrow and for what the agent is allowed to pay.

## 7. Pilot, then scale

- Start with a small pilot: about **10 landlords in Lagos**, real leases, real people, still with a tight allow list and a human on the hook when something looks wrong.
- Measure failed payments, time to a receipt, and whether tenants ever had to see a wallet or a fee.
- Only then widen the landlord set and the cities.

## 8. What would have to be true before we flip the switch

1. A real company identity and mainnet account, optionally with multi-sig and Domain Control.
2. The agent registered on mainnet `<10082,0>` from that account, badge Active, card hash matching.
3. Wallet-as-a-service or a branded wallet in the product, plus fee sponsorship, so tenants do not handle seed phrases or gas.
4. Verify and Access 18+ (and any country check we require) live in the pay flow, with no personal documents in our database.
5. Written costs per proof and per payment, and who pays them.
6. Application-level rails still in place, with a plan to move escrow and caps to Protocol-Level Locks when those ship.
7. A short Lagos pilot, then a go or no-go.

Until those are true, we stay on testnet and we say so.

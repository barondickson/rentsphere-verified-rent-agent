# Demo video script (up to 3 minutes)

Record as **one unbroken take**. No cuts, no jump edits. Baron speaks in his own words (lines below are a guide, not a script to read robot-stiff). Show real testnet screens and real transaction hashes. Target length: about 2 minutes 45 seconds.

**Record only after these are done:** the Rent Agent is registered on testnet (done: Agent #1656, `CIS-8004.register` signed 2 Dec 2026), the live Agent Card shows the badge token (done), Baron has signed `setAgentURI` so `check_badge` says valid (still to do), and the pay page still works. If the 18+ Verify and Access step is not in the product yet, skip 0:35–0:55 and use the extra 20 seconds on the registry badge and the receipt.

**Where to record:** Chrome or Brave, Concordium Wallet on **Testnet**, these tabs open and ready:

1. Pay page: https://rentsphere-pay-barondixon-technologies.vercel.app/pay
2. Agent Card: https://rentsphere-delta.vercel.app/.well-known/agent-card.json
3. Testnet Agent Registry: https://testnet-agent-registry.concordium.com/
4. CCDExplorer, ready to paste a hash: https://ccdexplorer.io/testnet/

**Already on chain (you can show this today):** the rent payment https://ccdexplorer.io/testnet/transaction/e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f (100 CCD, 30 Nov 2026, 3:56 PM WAT). Registration transaction (2 Dec 2026, 7:08 PM WAT): https://ccdexplorer.io/testnet/transaction/f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697 (also on [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697)). Badge check: https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9W9mU7WLHbApUVjmhG . Keep both open in extra tabs.

---

## Shot list and voiceover

### 0:00–0:15 — The problem
**On screen:** Pay page, title “Pay rent”, testnet label visible. Do not click yet.

**Say:** “In Lagos, people lose a year’s rent to fake landlords and fake agents. RentSphere is a rent-payment agent on Concordium testnet. It only pays between verified people, and every payment leaves a receipt you can check.”

### 0:15–0:35 — A verified human behind the agent
**On screen:** Open the Agent Card JSON (the public file). Point to the name “RentSphere Verified Rent Agent”. Then open the Testnet Agent Registry, show the agent listed under your account ending …hhSrtgbFyQ, status Active, and the Verified by Concordium badge.

**Say:** “This is our Agent Card, a public file that describes the agent. The card’s fingerprint is stored on the Concordium Agent Registry, under my own verified testnet account. Anyone can check the badge. It means an accountable person stands behind the agent. It does not mean Concordium endorses the product.”

### 0:35–0:55 — Tenant is 18 or over (only if this step is live)
**On screen:** The pay or verify step that asks for a Concordium ID proof of age 18 or over. Approve it in the wallet. Show the page saying Verified, and that we kept only a yes or no, not a name or a birth date.

**Say:** “Before rent is paid, the tenant proves they are 18 or over with Concordium ID and Verify and Access. That is a zero-knowledge proof. We never see their documents, and we do not store a name or a date of birth. Only the yes, the time, and an audit record id.”

If this step is not in the product on recording day, skip it. Do not fake it. Spend this time on the badge and the explorer instead, and say honestly: “Every Concordium account already traces back to a checked identity. A full 18-plus proof in the pay flow is the next thing we are adding.”

### 0:55–1:20 — Payment terms
**On screen:** Pay page. Connect the testnet wallet (account visible, Testnet). Enter the demo landlord `3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj`, a small test amount, a flat and a period. Click **Get payment terms**. Show amount, landlord, memo, and that the agent itself holds no key.

**Say:** “I connect a Concordium testnet wallet. The Rent Agent checks the request and gives me payment terms: who I am paying, how much, and a memo that ties this transfer to this exact request. I will sign it. The agent never holds a payment key.”

### 1:20–2:05 — Pay, then the receipt
**On screen:** Click **Or pay with Concordium Wallet** (or the fee-free option if you are comfortable using a testnet key export in this take). Approve the transfer in the wallet popup. Wait until the page shows **Rent paid, receipt issued**. Point to the transaction hash, the amount, and **View on CCDExplorer (testnet)**.

**Say:** “I approve the transfer in my own wallet. On testnet I can also choose a fee-free path, where Concordium’s x402 facilitator pays the small network fee. When the payment is final, the agent issues a receipt. Here is the transaction hash, and a link to the explorer.”

### 2:05–2:35 — On the explorer
**On screen:** Click the explorer link (or paste the hash). Show a successful Transfer with memo, the sender, the landlord, the amount, and the memo starting `RentSphere rent … ref rr_`. If you have the registration transaction, briefly open that too.

**Say:** “On CCDExplorer you can see the transfer, the amount, and the memo that binds it to the request. This is a real testnet payment, not a mock. We also email the receipt when that is turned on.”

You may also show the already-settled example payment from 30 Nov if you do not want to wait for a new one in the take: `e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f`. Prefer a payment you make live in this take if it finalizes in time.

### 2:35–2:50 — Path to production, close
**On screen:** Back on the pay page, or a single sentence on a notes tab if you like, then end on the receipt or the explorer.

**Say:** “For real users we would not ask a Lagos tenant to manage a seed phrase. Keys would sit behind the product, we would sponsor fees, and the agent would be registered from a real company account on mainnet. Thank you.”

Stop talking. Hold the last frame for a second, then stop the recording.

---

## Optional extra (only if time allows, about 20 seconds)
Landlord side: open `/pay/request`, create a rent due link, open it to show the pay page already filled in. Then open `/pay/received` to show the payment that just went through, with its CCDExplorer link. Skip it if the take is running past 2:45.

---

## Recording notes

- Keep the wallet on **Testnet**. If the page warns it is not on Testnet, stop and switch. Never sign anything on mainnet for this demo.
- If a popup says the site is not whitelisted, unlock the wallet, allow the site for that account, and continue in the same take if you can. If the take is broken, start again.
- Do not show a seed phrase, a private key, or a key export file name any longer than needed. For the fee-free option, crop or move on quickly.
- Speak a little slower than normal. 2 minutes 45 is better than a rushed 3 minutes.
- After the take, write down the payment transaction hash (and the registration hash) so they go in the submission with the CCDExplorer links.

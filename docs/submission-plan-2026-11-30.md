# Plan to 7 Dec 2026 (written 30 Nov)

Baron runs every check on **Friday 5 Dec**. The project should be fully ready on **Sunday 7 Dec**. Buffer submit by **Wednesday 9 Dec, 6:00 PM WAT**. Hard lock: **Thursday 10 Dec, 12:59 AM WAT** (Wednesday 9 Dec 23:59 UTC). Late submissions cannot be judged.

We do not make the repo public and we do not submit anything until Baron says so, in those words.

Office hours (Concordium / Encode): **1 Dec, 4 Dec, and 8 Dec**, 4:00 PM WAT.

## What is already true (checked live, 30 Nov 2026, WAT)

- The pay page is live on testnet: https://rentsphere-pay-barondixon-technologies.vercel.app/pay
- A real wallet-path rent payment is on chain: https://ccdexplorer.io/testnet/transaction/e3ccb5ee3669c7c24e0c32b30fd8b19d8de65d0661a744c25753a5c28a4c667f (100 CCD, 3:56 PM WAT, 30 Nov). Receipt recovery and email to the Resend account owner both work.
- The x402 facilitator is connected (`/api/health` reports `x402Facilitator: true` and the fee-payer account). I did not find a payment I can already prove was fee-free / sponsored on chain. The path is wired; a clean sponsored take still needs to be filmed or collected.
- The Agent Card is hosted at https://rentsphere-delta.vercel.app/.well-known/agent-card.json and the SHA-256 matches the prepared registration hash `e96711cd591e0c79251396437b86255d64bade38e6b1f25ec7d8176c0a2c4ee2`.
- The hosted Agent Registry MCP server answers on testnet (41 tools, contract `<12802,0>`). `agents_by_owner` for the owner account returns **no agents**.
- The owner account `394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ` has **20,000 test CCD** and **next nonce 1**. Its only transaction is an incoming transfer of that 20,000 CCD on 23 Nov, not a registry call. **The registration transaction has not been signed.**
- Concordium ID / Verify and Access (18+) is designed in the docs and the Agent Card skills. It is **not a live step on the pay page**.
- `gitleaks detect` over the full git history (16 commits, gitleaks 8.30.0): **no leaks found**.

## The gaps that need Baron (exact steps)

### A. Register the Rent Agent (needed for the demo and for a strong submission)

You already have test CCD, and the card is already online with the right hash. Only you can sign. Never paste a seed phrase or a private key. Send back **only the transaction hash**.

1. In Chrome or Brave, set the Concordium Wallet to **Testnet** (green buttons). Select the account ending **…hhSrtgbFyQ**.
2. Open https://testnet-agent-registry.concordium.com/
3. Register your agent, Developer role, connect the Browser Wallet, approve this site for that account. Check the app says **Testnet**.
4. When asked, use:
   - Agent URI / metadata URL: `https://rentsphere-delta.vercel.app/.well-known/agent-card.json`
   - Metadata hash, if the form does not fill it for you: `e96711cd591e0c79251396437b86255d64bade38e6b1f25ec7d8176c0a2c4ee2`
   - External reference: leave empty.
5. The wallet should show a **contract update** to `<12802,0>`, entrypoint **`CIS-8004.register`**, sender your account, network Testnet. If any of that is different, reject and tell me.
6. Approve. Wait until it is finalized. Send me the transaction hash (it is public).
7. I will read the new badge token, put it in the Agent Card, and re-host the file (the hash will change). I will then ask you to sign a second update, **`setAgentURI`**, the same day if we can. Same rules: Testnet, contract 12802, your account. Send me that hash too.

Aim to do steps 1–6 on **Tuesday 1 Dec**, including during office hours if you want a second pair of eyes. Do the second signature as soon as I have the updated card ready, on 1 or 2 Dec.

### B. Optional, for a stronger demo: 18+ proof

If I get a small Verify and Access step onto the pay page before 5 Dec, you will prove “18 or over” in your Concordium Wallet (or ID app) on testnet. I will give you the exact clicks once that page exists. We still store only a yes or no, the time, and an audit id. If that step is not ready, we will not fake it in the video.

### C. Friday 5 Dec: you run all the checks

Work from [SUBMISSION_CHECKLIST.md](../SUBMISSION_CHECKLIST.md) and this list. Tell me the same day if anything fails.

1. Open the pay page on Testnet, connect the wallet, get terms, pay a small amount with the wallet, and wait for the receipt and the CCDExplorer link.
2. Reload the page, paste that hash under **Already paid? Get your receipt**, and confirm the receipt comes back. Optionally email it to baronekeabasi@gmail.com (until a sending domain is verified, only that address can receive it).
3. If you are comfortable, do one **fee-free** payment with a **testnet** key export only. Never a mainnet key. Delete the export file afterwards.
4. Open the Agent Card URL and the Testnet Agent Registry. Confirm the badge is Active and the card hash matches. Open the registration transaction on CCDExplorer.
5. If the 18+ step is live, complete one proof and confirm the page does not show personal data.
6. Read [submission-draft.md](submission-draft.md) and [path-to-production.md](path-to-production.md). Check you can explain the product, the badge, payments, and the mainnet plan without notes (see also guide Part 1 section 5 and Part 4 section 5).
7. Do one practice pass of [demo-script.md](demo-script.md), with a timer, without recording if you prefer. Note any line or click that feels awkward.

### D. Record, approve, then submit (you, not the bot)

- Record the demo on **6 Dec** (or 7 Dec morning), one unbroken take, under 3 minutes, following the script.
- Approve the submission description, or send edits.
- Approve making the GitHub repo **public** (planned 7 Dec, after I run gitleaks again). I will not switch it myself until you say so.
- Submit from https://www.encodeclub.com/my-programmes/concordium-trusted-agents-hackathon when you are happy, ideally on 7 or 8 Dec, and no later than 9 Dec 6:00 PM WAT. Save a screenshot of the confirmation. I will not submit the form.

## What I do

| When | What I do |
|---|---|
| 30 Nov (today) | Audit, docs, gitleaks, this plan. No public repo, no submission. |
| 1–2 Dec | As soon as you send the register hash: read the badge token, update and re-host the Agent Card, prepare `setAgentURI`, run `check_badge` live, add the CCDExplorer links to the drafts. |
| 2–4 Dec | Show the badge clearly in the demo flow if we can do it safely. Spike a small 18+ Verify and Access step; if it will not be solid by 5 Dec, we leave it out of the video and say so. Keep the pay page, receipts, and email healthy. Refresh the demo script if the flow changes. |
| 4 Dec | Dry-run everything I can without your wallet. Join the office-hours questions only if you want me to prepare them. |
| 5 Dec | Stand by while you run the checks. Fix anything you find, same day if I can. |
| 6 Dec | Help you record (timer, shot list, hashes on screen). Pack the final links. |
| 7 Dec | Ready pack: description, video, explorer links, path to production, repo still private until you approve. Run gitleaks again before any public switch. |
| 8–9 Dec | Only fixes you ask for. I still do not submit and I still do not make the repo public without your OK. |

## Calendar (WAT)

| Day | Focus |
|---|---|
| Mon 30 Nov | Docs and plan (this file). |
| Tue 1 Dec | **You: register the agent.** Office hours 4:00 PM. I wait on the hash. |
| Wed 2 Dec | **You: sign `setAgentURI` when asked.** I finish the card and badge check. |
| Thu 3 Dec | I finish demo-facing gaps. You read the draft description if you have time. |
| Fri 4 Dec | Office hours 4:00 PM. Last chance to ask Concordium about registry or proofs. |
| **Sat 5 Dec** | **Your check day.** Full list in section C. |
| Sun 6 Dec | You record the demo. I fix anything from Friday. |
| **Mon 7 Dec** | **Ready day.** Your approval to go public, and you may submit. |
| Tue 8 Dec | Final office hours. Early submit is still wise. |
| Wed 9 Dec | Buffer. Submit by 6:00 PM WAT. Hard lock is 12:59 AM WAT Thursday 10 Dec. |

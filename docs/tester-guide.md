# RentSphere tester guide (testnet only)

Thanks for testing! This takes about 15 minutes. Everything here runs on the Concordium **testnet**: test CCD has no value and no real money moves. Never use a mainnet account or key for this test.

Pay page: https://rentsphere-pay-barondixon-technologies.vercel.app/pay

## 1. Install the wallet
Install **Concordium Wallet** (Concordium Wallet for Web) from the Chrome Web Store, click **Add to Chrome**, open it and click **Get started**. Create a new wallet and write down your 24-word recovery phrase somewhere safe (never share it, also not with us). When asked, choose **Testnet**.

## 2. Create a testnet identity and account
In the wallet, create an identity with the **Concordium testnet IP** (test identities need no ID document). When the identity is ready, create an account with it.

## 3. How to get test CCD
Test CCD is free and has no real value. You need it for the rent payment (and for the small fee in option A).
1. **Make sure the wallet is on Testnet.** Open the menu (top-right corner), click **Network** and select **Testnet**. On Testnet the wallet's buttons are **green** (on Mainnet they are blue).
2. **Select your testnet account** with the account selector in the top-left of the main page.
3. On the main page click **Activity**, then click **Request CCD**.
4. Wait a moment (official docs say within a few seconds; give it 1 to 2 minutes). Your account gets **20,000 test CCD**.

Good to know:
- Each account can request test CCD **only once**, and only while the account has **no incoming transactions** yet. So request it first, before anyone sends you anything.
- If the button is missing or the request fails: check you are on Testnet and on the right account, then try again later. If it still fails, send your **testnet account address** (only the address, never your recovery phrase or key) to the RentSphere team and we will top you up with test CCD.

Source: Concordium docs, [Export account private key](https://docs.concordium.com/en/mainnet/technical-reference/wallets/guides/export-account-private-key.html), [Request test CCD](https://docs.concordium.com/en/mainnet/tutorials/plt/request-ccd.html) and [Set up the Concordium Wallet for Web](https://docs.concordium.com/en/mainnet/docs/browser-wallet/setup-browser-wallet.html).

## 4. Open the Pay page and connect
Open https://rentsphere-pay-barondixon-technologies.vercel.app/pay and click **Connect Concordium Wallet**. Approve the connection in the wallet popup. The page shows "Connected" with your account. If it says your wallet is not on Testnet, switch to Testnet and connect again.

## 5. Enter the rent details
- **Landlord account (testnet address):** `3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj`
- **Amount (CCD):** `1`
- **Flat:** anything, for example `3B`
- **Period:** any month

Click **Get payment terms**. The page shows the payment terms: amount, landlord, your account, the memo that links the payment to this request, and when the terms expire.

## 6. Option A: pay with your wallet (you pay the network fee)
Click **Or pay with Concordium Wallet (you pay the small fee)**. Check the transfer in the wallet popup and approve it. Your wallet sends it and you pay a small network fee in test CCD. The page waits until the payment is final, then shows the receipt.

## 7. Option B: fee-free (the facilitator pays the network fee)
In the **Pay fee-free (testnet demo)** box:
1. In the wallet (on **Testnet**), open the menu (top-right) and go to **Accounts**. Find your testnet account and click **Export** next to **Private key**. Enter your passcode, click **Show private key**, then click **Export**. This saves a file named like `<your address>.export` (usually in Downloads).
2. On the Pay page click **Choose testnet key export and pay fee-free** and pick that `.export` file (not a PDF or screenshot).

The page signs the payment in your browser, and the Concordium x402 facilitator adds its own signature, sends it and pays the network fee. Your key file **stays in your browser and is never uploaded or saved** by the page. The page refuses mainnet keys and keys for a different account. **Testnet accounts only.** Delete the exported key file when you are done.

Wallets cannot yet "sign without sending", so this key file step is only a testnet demo.

## 8. Check the receipt
When it worked you see **Rent paid, receipt issued** with:
- **Transaction**: the transaction hash
- for option B: **Network fee paid by (sponsor)**, which should be `3U1m4EhpixbWB3d4qqNZkTzapzcWFjVobwkV1kEyLjiQFGGrS1` (the facilitator)

## 9. Check it on chain
Search your transaction hash on https://testnet.ccdscan.io/ (the receipt's "View on CCDExplorer (testnet)" link works too). You should see a transfer with memo from your account to the landlord for the amount you paid. For option B, if the explorer shows a sponsor or fee payer, it should be the facilitator account above.

## 9b. Optional: landlord tools
- **Rent due link:** open https://rentsphere-pay-barondixon-technologies.vercel.app/pay/request, keep the demo landlord or paste another testnet address, set amount, flat or note and month, click **Create rent due link**. Open the link (or scan the QR code with your phone). The pay page should show a green "Rent due request" notice with the landlord, amount, flat and month already filled in. Then continue from step 4 as usual.
- **Payments received:** open https://rentsphere-pay-barondixon-technologies.vercel.app/pay/received. It lists finalized RentSphere rent payments to the landlord account (amount, payer, flat, month, memo, time, CCDExplorer link). A payment you just made can take a minute to show, and the page refreshes data about every 20 seconds.

## 10. Troubleshooting
- **"Site is not whitelisted"** (wallet payment): the wallet has locked itself or this site is not connected to your account. Open the wallet and unlock it, then go to **Accounts**, **Connected sites** and check the pay page is listed for your testnet account. Click Pay again; the page now asks the wallet to unlock/approve first.
- **"That file isn't a Concordium wallet key export"** (fee-free): you picked the wrong file. Export the key as in step 7 and pick the `.export` file.
- **"previously_failed"**: an earlier fee-free attempt failed for this account and the facilitator will not retry it. Do one normal payment first (option A, or any transfer from your wallet), then get new payment terms and try option B again.
- **"stale nonce"** or **expired**: get new payment terms and pay again.
- **"memo does not match"** after the explorer already shows a successful transfer, or no receipt after a reload: do not pay again. On the pay page use **Already paid? Get your receipt**, paste the transaction hash, and click **Verify this payment**. You can optionally enter an email for a copy of the receipt (emails only go out if the server has been set up to send them).
- **Anything else**: send us a screenshot of the page (with the error message) and tell us which step you were on.

## What to report
Please send us:
1. Which option you used (A, B, or both)
2. The transaction hash(es)
3. For option B: is the fee payer (sponsor) on the receipt `3U1m4E…GrS1`?
4. Anything that was confusing or unclear

## For the RentSphere team: topping up a tester
- If the tester's account has never received anything, trigger the same faucet for them (testnet only, once per account):
  `curl -X PUT https://wallet-proxy.testnet.concordium.com/v0/testnetGTUDrop/<TESTER_ADDRESS>` (route from the Concordium docs, [Onboard as an exchange](https://docs.concordium.com/en/mainnet/how-to/integrations/exchange-onboarding.html)).
- If the account already has incoming transactions, the faucet will refuse; send a few test CCD from a funded team testnet account instead.

# RentSphere tester guide (testnet only)

Thanks for testing! This takes about 15 minutes. Everything here runs on the Concordium **testnet**: test CCD has no value and no real money moves. Never use a mainnet account or key for this test.

Pay page: https://rentsphere-pay-barondixon-technologies.vercel.app/pay

## 1. Install the wallet
Install **Concordium Wallet** (Concordium Browser Wallet) from the Chrome Web Store. Open it, create a new wallet, and write down your recovery phrase somewhere safe (never share it, also not with us). Then switch the network to **Testnet** in the wallet settings.

## 2. Create a testnet identity and account
In the wallet (on Testnet), request an identity from the **test** identity provider and follow the steps. When the identity is ready, create an account with it.

## 3. Get test CCD
On your testnet account in the wallet, use **Request CCD** (the testnet faucet). Wait until the test CCD shows in your balance.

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
1. In the wallet, go to **Settings** and export the **private key** of your **testnet** account. This saves a key file on your computer.
2. On the Pay page click **Choose testnet key export and pay fee-free** and pick that file.

The page signs the payment in your browser, and the Concordium x402 facilitator adds its own signature, sends it and pays the network fee. Your key file **stays in your browser and is never uploaded or saved** by the page. The page refuses mainnet keys and keys for a different account. **Testnet accounts only.** Delete the exported key file when you are done.

Wallets cannot yet "sign without sending", so this key file step is only a testnet demo.

## 8. Check the receipt
When it worked you see **Rent paid, receipt issued** with:
- **Transaction**: the transaction hash
- for option B: **Network fee paid by (sponsor)**, which should be `3U1m4EhpixbWB3d4qqNZkTzapzcWFjVobwkV1kEyLjiQFGGrS1` (the facilitator)

## 9. Check it on chain
Search your transaction hash on https://testnet.ccdscan.io/ (the receipt's "View on CCDExplorer (testnet)" link works too). You should see a transfer with memo from your account to the landlord for the amount you paid. For option B, if the explorer shows a sponsor or fee payer, it should be the facilitator account above.

## 10. Troubleshooting
- **"previously_failed"**: an earlier fee-free attempt failed for this account and the facilitator will not retry it. Do one normal payment first (option A, or any transfer from your wallet), then get new payment terms and try option B again.
- **"stale nonce"** or **expired**: get new payment terms and pay again.
- **Anything else**: send us a screenshot of the page (with the error message) and tell us which step you were on.

## What to report
Please send us:
1. Which option you used (A, B, or both)
2. The transaction hash(es)
3. For option B: is the fee payer (sponsor) on the receipt `3U1m4E…GrS1`?
4. Anything that was confusing or unclear

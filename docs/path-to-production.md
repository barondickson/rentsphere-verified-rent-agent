# Path to production (draft outline)

Submission item: "what it would take to go live on mainnet, in front of real users". To be written in full by 3 Dec from [guide Part 4](guide/04-ship-to-production-company-identity.md) (Workshop 5). Part 4 was rewritten on 18 Nov 2026 from the workshop notes, because the original chat draft could not be recovered.

Outline:
1. **Company identity**: RentSphere as an accountable business (LEI / company verification; Verified by Concordium Domain Control for rentsphere's domain).
2. **Users never touch crypto**: embedded wallets / key custody (Dfns, wallet SDKs, Tether WDK) and fee sponsorship, so tenants pay rent like a normal transfer.
3. **Costs**: verification request anchors (about EUR 0.02 each per Concordium docs) and sponsored fees per rent payment; who pays.
4. **Data protection**: no personal data stored (yes/no results + audit record IDs), aligned with Nigeria's NDPA and EU AI Act Art. 12 record keeping.
5. **Mainnet registry**: re-register the agent on the mainnet Agent Registry `<10082,0>` from the company's verified account; new key custody (not the testnet key).
6. **Pilot**: 10 landlords in Lagos, then scale.
7. **Roadmap honesty**: Protocol-Level Locks for rent escrow once they ship (expected from January 2027, not live today).

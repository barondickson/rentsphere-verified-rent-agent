/**
 * RentSphere APPLICATION-LEVEL rails. These are enforced by our code, NOT by the chain.
 * Concordium Protocol-Level Locks are on the roadmap (targets: Jan/Mar 2027) and are
 * not live; when they ship, these limits and the allow list can move on-chain.
 */
export interface RentLimits {
    maxPerPaymentMicroCcd: bigint;
    maxPerDayMicroCcd: bigint;
    landlordAllowList: Set<string>; // verified landlord accounts; '*' = any landlord (testnet demo only)
}

export function limitsFromEnv(env: NodeJS.ProcessEnv = process.env): RentLimits {
    const ccd = (v: string | undefined, d: number) => BigInt(Math.round(Number(v ?? d) * 1_000_000));
    return {
        maxPerPaymentMicroCcd: ccd(env.RENT_MAX_PER_PAYMENT_CCD, 1000),
        maxPerDayMicroCcd: ccd(env.RENT_MAX_PER_DAY_CCD, 2000),
        landlordAllowList: new Set((env.RENT_LANDLORD_ALLOWLIST ?? '').split(',').map((s) => s.trim()).filter(Boolean)),
    };
}

export interface LimitCheck { ok: boolean; reasons: string[] }

export function checkLimits(
    limits: RentLimits,
    landlord: string,
    amount: bigint,
    alreadyPaidTodayByTenant: bigint,
): LimitCheck {
    const reasons: string[] = [];
    if (amount <= 0n) reasons.push('amount must be positive');
    if (!limits.landlordAllowList.has(landlord) && !limits.landlordAllowList.has('*')) reasons.push('landlord is not on the RentSphere allow list');
    if (amount > limits.maxPerPaymentMicroCcd) reasons.push('amount is over the per-payment limit (RentSphere limit, not an on-chain lock)');
    if (alreadyPaidTodayByTenant + amount > limits.maxPerDayMicroCcd) reasons.push('amount would exceed the daily limit (RentSphere limit, not an on-chain lock)');
    return { ok: reasons.length === 0, reasons };
}

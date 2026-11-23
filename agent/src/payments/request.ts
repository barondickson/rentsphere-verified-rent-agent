import crypto from 'node:crypto';
import { encodeMemoCbor, rentMemo } from './memo.js';
import type { RentPaymentRequest, RentPaymentRequirements } from './types.js';

const ADDR = /^[1-9A-HJ-NP-Za-km-z]{50}$/; // Concordium Base58Check account address

export interface NewRentRequest {
    tenantAccount: string;
    landlordAccount: string;
    amountMicroCcd: bigint;
    flat: string;
    period: string; // YYYY-MM
    landlordBadge?: string;
    ttlSeconds?: number;
    now?: Date;
}

export function newRequestId(): string {
    return `rr_${crypto.randomBytes(6).toString('hex')}`;
}

/** Builds the x402-style requirements and the exact wallet transaction the tenant will sign. */
export function buildRentPaymentRequest(input: NewRentRequest, requestId = newRequestId()): RentPaymentRequest {
    if (!ADDR.test(input.tenantAccount)) throw new Error('tenantAccount is not a Concordium account address');
    if (!ADDR.test(input.landlordAccount)) throw new Error('landlordAccount is not a Concordium account address');
    if (input.tenantAccount === input.landlordAccount) throw new Error('tenant and landlord must be different accounts');
    if (!/^\d{4}-\d{2}$/.test(input.period)) throw new Error('period must be YYYY-MM');
    if (!/^[\w .-]{1,32}$/.test(input.flat)) throw new Error('flat must be 1-32 simple characters');
    const now = input.now ?? new Date();
    const ttl = input.ttlSeconds ?? 15 * 60;
    const memo = rentMemo(input.flat, input.period, requestId);
    const amount = input.amountMicroCcd.toString();

    const requirements: RentPaymentRequirements = {
        x402Version: 1,
        scheme: 'exact',
        network: 'concordium:testnet',
        asset: 'CCD',
        maxAmountRequired: amount,
        payTo: input.landlordAccount,
        resource: `/rent/${requestId}`,
        description: `Rent for ${input.flat}, ${input.period}`,
        maxTimeoutSeconds: ttl,
        extra: {
            requestId,
            tenantAccount: input.tenantAccount,
            flat: input.flat,
            period: input.period,
            memo,
            ...(input.landlordBadge ? { landlordBadge: input.landlordBadge } : {}),
            expiresAt: new Date(now.getTime() + ttl * 1000).toISOString(),
        },
    };

    return {
        requirements,
        walletTransaction: {
            walletApiMethod: 'sendTransaction',
            accountAddress: input.tenantAccount,
            type: 'TransferWithMemo',
            payload: { amount, toAddress: input.landlordAccount, memoCborHex: encodeMemoCbor(memo).toString('hex') },
            note: 'The tenant signs this in their own Concordium Browser Wallet. The Rent Agent never holds a payment key.',
        },
        createdAt: now.toISOString(),
        status: 'pending',
    };
}

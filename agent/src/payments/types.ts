/**
 * Tenant-signed rent payment flow (x402-style), Concordium testnet.
 *
 * Design (approved by Baron 23 Nov 2026): the Rent Agent holds NO payment key.
 * The agent builds the payment request; the tenant reviews and signs the CCD
 * transfer in their own Concordium Browser Wallet; the agent then verifies the
 * transaction on chain and issues a receipt + audit record.
 */

/** Amounts are in microCCD (1 CCD = 1,000,000 microCCD), as decimal strings. */
export type MicroCcd = string;

export interface RentPaymentRequirements {
    /** x402-style fields */
    x402Version: 1;
    scheme: 'exact';
    network: 'concordium:testnet';
    asset: 'CCD';
    maxAmountRequired: MicroCcd;
    payTo: string; // landlord's Concordium account (Base58)
    resource: string; // e.g. /rent/<requestId>
    description: string;
    maxTimeoutSeconds: number;
    extra: {
        requestId: string;
        tenantAccount: string;
        flat: string;
        period: string; // e.g. 2026-12
        memo: string; // text the tenant's transfer must carry (CBOR text string on chain)
        landlordBadge?: string; // CIS-2 token address of the landlord's agent, if any
        expiresAt: string; // ISO time
    };
}

/** What the RentSphere UI passes to the Browser Wallet's sendTransaction (TransferWithMemo). */
export interface TenantWalletTransaction {
    walletApiMethod: 'sendTransaction';
    accountAddress: string; // tenant (signer)
    type: 'TransferWithMemo';
    payload: { amount: MicroCcd; toAddress: string; memoCborHex: string };
    note: string;
}

export interface RentPaymentRequest {
    requirements: RentPaymentRequirements;
    walletTransaction: TenantWalletTransaction;
    createdAt: string;
    status: 'pending' | 'paid' | 'rejected' | 'expired';
}

/** X-PAYMENT header body (base64 JSON) sent back after the tenant signed and submitted. */
export interface RentPaymentPayload {
    x402Version: 1;
    scheme: 'exact';
    network: 'concordium:testnet';
    payload: { requestId: string; txHash: string; payer: string };
}

export interface VerificationResult {
    ok: boolean;
    reasons: string[];
    txHash: string;
    status?: string;
    observed?: { sender?: string; to?: string; amount?: MicroCcd; memo?: string | null; blockHash?: string };
}

export interface RentReceipt {
    receiptId: string;
    requestId: string;
    txHash: string;
    tenantAccount: string;
    landlordAccount: string;
    amount: MicroCcd;
    flat: string;
    period: string;
    memo: string;
    paidAt: string;
    explorerUrl: string;
    auditEntryHash: string;
    /** 'facilitator' = x402 v2 sponsored transfer settled by Concordium's hosted facilitator. */
    settledBy?: 'facilitator' | 'self-verify' | 'chain-recovered';
    /** Facilitator account that paid the network fee (sponsor), when settledBy = 'facilitator'. */
    feePayer?: string;
}

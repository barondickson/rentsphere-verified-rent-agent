import type { AgentConfig } from './config.js';

/**
 * Read-only (plus optional submit) client for the Concordium testnet wallet-proxy REST API.
 *
 * Why: some build machines (including our box) cannot reach the node's gRPC port 20000
 * (the egress proxy only allows HTTPS on 443). The wallet-proxy is plain HTTPS on 443,
 * so it works everywhere. It is the same service the Concordium mobile wallets use.
 *
 * Endpoints used (all verified 23 Nov 2026 against https://wallet-proxy.testnet.concordium.com):
 *   GET  /v0/health                       -> { healthy, lastFinalTime, version }
 *   GET  /v1/accBalance/{address}         -> finalized balance (microCCD), nonce, account index
 *   GET  /v0/accNonce/{address}           -> next nonce
 *   GET  /v0/accTransactions/{address}    -> transaction history
 *   GET  /v0/transactionCost?type=...     -> fee estimate
 *   GET  /v0/submissionStatus/{txHash}    -> absent | received | committed | finalized
 *   PUT  /v0/submitTransfer               -> submit an already-SIGNED account transaction
 *                                           (not used yet; the agent sends nothing in this build)
 */
export class WalletProxy {
    constructor(private readonly baseUrl: string) {}

    static fromConfig(cfg: AgentConfig) {
        return new WalletProxy(cfg.walletProxyUrl);
    }

    private async get<T>(path: string): Promise<T> {
        const res = await fetch(`${this.baseUrl}${path}`, { headers: { accept: 'application/json' } });
        if (!res.ok) throw new Error(`wallet-proxy ${path}: HTTP ${res.status} ${await res.text()}`);
        return (await res.json()) as T;
    }

    health() {
        return this.get<{ healthy: boolean; lastFinalTime: string; version: string }>('/v0/health');
    }

    async accountSummary(address: string) {
        const b = await this.get<{
            finalizedBalance?: { accountAmount: string; accountAtDisposal?: string; accountIndex: number; accountNonce: number };
        }>(`/v1/accBalance/${encodeURIComponent(address)}`);
        const tx = await this.get<{ count: number }>(`/v0/accTransactions/${encodeURIComponent(address)}?limit=100&order=a`);
        const fb = b.finalizedBalance;
        if (!fb) return { address, exists: false as const };
        return {
            address,
            exists: true as const,
            accountIndex: fb.accountIndex,
            balanceCcd: Number(fb.accountAmount) / 1_000_000,
            nextNonce: fb.accountNonce,
            transactionCount: tx.count,
        };
    }

    /** Next account nonce (sequence number) for a new transaction from `address`. */
    nextNonce(address: string) {
        return this.get<{ nonce: number; allFinal: boolean }>(`/v0/accNonce/${encodeURIComponent(address)}`);
    }

    /** status: absent | received | committed | finalized. For transfers also sender, to, amount, outcome; TransferWithMemo also memo (CBOR hex). Account history omits the memo. */
    submissionStatus(txHash: string) {
        return this.get<SubmissionStatus>(`/v0/submissionStatus/${encodeURIComponent(txHash)}`);
    }

    /** Newest-first account history (max 100). Memos are omitted by this endpoint. */
    async accountTransactions(address: string, limit = 100): Promise<AccountTransaction[]> {
        const r = await this.get<{ transactions: AccountTransaction[] }>(
            `/v0/accTransactions/${encodeURIComponent(address)}?limit=${Math.min(Math.max(limit, 1), 100)}&order=d`,
        );
        return r.transactions;
    }

    /** Finds one transaction in an account's history (gives the memo, which submissionStatus does not). */
    async findAccountTransaction(address: string, txHash: string): Promise<AccountTransaction | undefined> {
        const r = await this.get<{ transactions: AccountTransaction[] }>(
            `/v0/accTransactions/${encodeURIComponent(address)}?limit=1000&order=d`,
        );
        return r.transactions.find((t) => t.transactionHash === txHash);
    }
}

export interface SubmissionStatus {
    status: 'absent' | 'received' | 'committed' | 'finalized' | string;
    outcome?: 'success' | 'reject' | 'ambiguous' | string;
    sender?: string;
    to?: string;
    amount?: string;
    cost?: string;
    /** CBOR-hex memo for TransferWithMemo. Present on /v0/submissionStatus; omitted by /v0/accTransactions. */
    memo?: string;
    blockHashes?: string[];
    transactionHash?: string;
}

export interface AccountTransaction {
    transactionHash: string;
    blockHash: string;
    blockTime: number;
    details: {
        type: string;
        outcome: string;
        transferSource?: string;
        transferDestination?: string;
        transferAmount?: string;
        memo?: string;
        description?: string;
    };
}

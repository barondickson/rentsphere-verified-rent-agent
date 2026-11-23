/**
 * Client for Concordium's hosted x402 facilitator (x402 v2, scheme `exact`, testnet).
 *
 *   GET  /supported  -> { kinds: [{ x402Version: 2, scheme: 'exact', network: 'ccd:4221...', extra: { feePayer } }], signers }
 *   POST /verify     -> { isValid, invalidReason?, payer? }
 *   POST /settle     -> { success, transaction, network, payer?, errorReason? }
 *
 * Every call sends `X-API-Key: <key>`. The facilitator answers 401 without it, and also
 * rejects `Authorization: Bearer`. The key is a secret: it is never logged and never put
 * in an error message (see `redact`).
 *
 * Shapes follow the x402 v2 spec and specs/schemes/exact/scheme_exact_concordium.md.
 * Checked live against https://x402-facilitator.testnet.concordium.com on 23 Nov 2026.
 */

export interface X402Requirements {
    scheme: 'exact';
    network: string;
    amount: string; // smallest unit (microCCD for CCD); facilitator checks exact equality
    asset: string; // 'CCD' or a PLT symbol
    payTo: string;
    maxTimeoutSeconds: number;
    resource?: string;
    description?: string;
    mimeType?: string;
    extra: { feePayer: string; [k: string]: unknown };
}

export interface X402PaymentPayload {
    x402Version: 2;
    resource?: { url: string; description?: string; mimeType?: string };
    accepted: X402Requirements;
    payload: { signedTransaction: SignedTransactionJson; sender?: string };
}

/** JSON form of a V1 sponsored transaction, as produced by web-sdk `Transaction.toJSON(signed)`. */
export interface SignedTransactionJson {
    version: number;
    header: {
        sender: string;
        nonce: number | string;
        expiry: number | string;
        executionEnergyAmount?: number | string;
        numSignatures?: number;
        sponsor?: { account: string; numSignatures: number };
    };
    payload: { type: string; toAddress?: string; amount?: string; memo?: string; [k: string]: unknown };
    signatures: { sender: Record<string, Record<string, string>>; sponsor?: Record<string, Record<string, string>> };
}

export interface SupportedKind { x402Version: number; scheme: string; network: string; extra?: { feePayer?: string } }
export interface SupportedResponse { kinds: SupportedKind[]; extensions?: unknown[]; signers?: Record<string, string[]> }
export interface VerifyResponse { isValid: boolean; invalidReason?: string; payer?: string }
export interface SettleResponse { success: boolean; transaction: string; network: string; payer?: string; errorReason?: string }

export interface Facilitator {
    supported(): Promise<SupportedResponse>;
    feePayer(network: string): Promise<string>;
    verify(payload: X402PaymentPayload, requirements: X402Requirements): Promise<VerifyResponse>;
    settle(payload: X402PaymentPayload, requirements: X402Requirements): Promise<SettleResponse>;
}

export class FacilitatorError extends Error {
    constructor(message: string, readonly status?: number) { super(message); this.name = 'FacilitatorError'; }
}

export class FacilitatorClient implements Facilitator {
    private supportedCache?: { at: number; value: SupportedResponse };

    constructor(
        private readonly url: string,
        private readonly apiKey: string,
        private readonly opts: { timeoutMs?: number; settleTimeoutMs?: number; fetchImpl?: typeof fetch; cacheMs?: number } = {},
    ) {
        if (!apiKey) throw new Error('x402 facilitator key missing: set CONCORDIUM_X402_FACILITATOR_KEY in agent/.env');
        this.url = url.replace(/\/+$/, '');
    }

    /** Removes the key from any text before it reaches a log or an error. */
    redact(text: string): string {
        return this.apiKey ? text.split(this.apiKey).join('***') : text;
    }

    private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown, timeoutMs = this.opts.timeoutMs ?? 20_000): Promise<T> {
        const f = this.opts.fetchImpl ?? fetch;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        let res: Response;
        try {
            res = await f(`${this.url}${path}`, {
                method,
                headers: { accept: 'application/json', 'X-API-Key': this.apiKey, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
                body: body !== undefined ? JSON.stringify(body) : undefined,
                signal: ctrl.signal,
            });
        } catch (err) {
            throw new FacilitatorError(this.redact(`facilitator ${path}: ${(err as Error).message}`));
        } finally {
            clearTimeout(timer);
        }
        const text = await res.text();
        if (res.status === 401 || res.status === 403) {
            throw new FacilitatorError(`facilitator ${path}: HTTP ${res.status} (API key rejected; check CONCORDIUM_X402_FACILITATOR_KEY)`, res.status);
        }
        let data: unknown;
        try { data = JSON.parse(text); } catch {
            throw new FacilitatorError(this.redact(`facilitator ${path}: HTTP ${res.status} non-JSON reply: ${text.slice(0, 200)}`), res.status);
        }
        // x402 facilitators may answer 4xx with a structured verify/settle body; pass those through.
        if (!res.ok && !(typeof data === 'object' && data && ('isValid' in data || 'success' in data))) {
            throw new FacilitatorError(this.redact(`facilitator ${path}: HTTP ${res.status} ${text.slice(0, 300)}`), res.status);
        }
        return data as T;
    }

    async supported(): Promise<SupportedResponse> {
        const ttl = this.opts.cacheMs ?? 5 * 60_000;
        if (this.supportedCache && Date.now() - this.supportedCache.at < ttl) return this.supportedCache.value;
        const value = await this.call<SupportedResponse>('GET', '/supported');
        this.supportedCache = { at: Date.now(), value };
        return value;
    }

    /** The facilitator account that sponsors (pays the fee for) the tenant's transfer. */
    async feePayer(network: string): Promise<string> {
        const s = await this.supported();
        const kind = s.kinds.find((k) => k.x402Version === 2 && k.scheme === 'exact' && k.network === network);
        const fp = kind?.extra?.feePayer;
        if (!fp) throw new FacilitatorError(`facilitator does not support exact/${network}`);
        return fp;
    }

    verify(payload: X402PaymentPayload, requirements: X402Requirements): Promise<VerifyResponse> {
        return this.call<VerifyResponse>('POST', '/verify', { x402Version: 2, paymentPayload: payload, paymentRequirements: requirements });
    }

    /** Facilitator co-signs as sponsor, submits and waits for finalization (~10 s), so allow longer. */
    settle(payload: X402PaymentPayload, requirements: X402Requirements): Promise<SettleResponse> {
        return this.call<SettleResponse>('POST', '/settle', { x402Version: 2, paymentPayload: payload, paymentRequirements: requirements }, this.opts.settleTimeoutMs ?? 90_000);
    }
}

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Append-only audit log in the spirit of EU AI Act Article 12 record keeping.
 * - Stored OFF chain (JSON Lines). No personal data beyond public account addresses,
 *   yes/no proof results and record IDs.
 * - Each entry has a random nonce and is hash-chained to the previous entry.
 * - The entry hash can later be anchored on chain (registerData); in the tenant-signed
 *   design the request reference is also carried in the payment memo.
 */
export type AuditAction =
    | 'rent_request_created'
    | 'rent_request_refused'
    | 'landlord_badge_checked'
    | 'facilitator_verify'
    | 'payment_verified'
    | 'payment_rejected'
    | 'receipt_issued'
    | 'error'
    | 'human_override';

export interface AuditEntry {
    seq: number;
    at: string;
    action: AuditAction;
    agent: string;
    authorisedBy: string; // tenant account that approved the action
    requestId?: string;
    details: Record<string, unknown>;
    nonce: string;
    prevHash: string;
    hash: string;
}

const GENESIS = '0'.repeat(64);

function canonical(o: unknown): string {
    if (Array.isArray(o)) return `[${o.map(canonical).join(',')}]`;
    if (o && typeof o === 'object') {
        return `{${Object.keys(o as object).sort().map((k) => `${JSON.stringify(k)}:${canonical((o as Record<string, unknown>)[k])}`).join(',')}}`;
    }
    return JSON.stringify(o);
}

export function hashEntry(e: Omit<AuditEntry, 'hash'>): string {
    return crypto.createHash('sha256').update(canonical(e)).digest('hex');
}

export class AuditLog {
    constructor(private readonly file: string, private readonly agent = 'RentSphere Verified Rent Agent') {
        fs.mkdirSync(path.dirname(file), { recursive: true });
    }

    entries(): AuditEntry[] {
        if (!fs.existsSync(this.file)) return [];
        return fs.readFileSync(this.file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as AuditEntry);
    }

    append(action: AuditAction, authorisedBy: string, details: Record<string, unknown>, requestId?: string): AuditEntry {
        const all = this.entries();
        const prev = all[all.length - 1];
        const base: Omit<AuditEntry, 'hash'> = {
            seq: (prev?.seq ?? 0) + 1,
            at: new Date().toISOString(),
            action,
            agent: this.agent,
            authorisedBy,
            ...(requestId ? { requestId } : {}),
            details,
            nonce: crypto.randomBytes(16).toString('hex'),
            prevHash: prev?.hash ?? GENESIS,
        };
        const entry: AuditEntry = { ...base, hash: hashEntry(base) };
        fs.appendFileSync(this.file, JSON.stringify(entry) + '\n');
        return entry;
    }

    /** Recomputes every hash and the chain links. */
    verifyChain(): { ok: boolean; brokenAt?: number } {
        let prev = GENESIS;
        for (const e of this.entries()) {
            const { hash, ...rest } = e;
            if (e.prevHash !== prev || hashEntry(rest) !== hash) return { ok: false, brokenAt: e.seq };
            prev = hash;
        }
        return { ok: true };
    }
}

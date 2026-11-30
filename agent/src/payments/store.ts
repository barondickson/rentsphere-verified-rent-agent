import fs from 'node:fs';
import path from 'node:path';
import type { RentPaymentRequest, RentReceipt } from './types.js';

/** Tiny JSON file store for requests and receipts. Lives in AGENT_DATA_DIR (git-ignored). */
export class RentStore {
    constructor(private readonly dir: string) {
        fs.mkdirSync(path.join(dir, 'requests'), { recursive: true });
        fs.mkdirSync(path.join(dir, 'receipts'), { recursive: true });
    }
    private p(kind: 'requests' | 'receipts', id: string) {
        if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error('bad id');
        return path.join(this.dir, kind, `${id}.json`);
    }
    saveRequest(r: RentPaymentRequest) { fs.writeFileSync(this.p('requests', r.requirements.extra.requestId), JSON.stringify(r, null, 2)); }
    getRequest(id: string): RentPaymentRequest | undefined {
        const f = this.p('requests', id);
        return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as RentPaymentRequest) : undefined;
    }
    saveReceipt(r: RentReceipt) { fs.writeFileSync(this.p('receipts', r.requestId), JSON.stringify(r, null, 2)); }
    getReceipt(requestId: string): RentReceipt | undefined {
        const f = this.p('receipts', requestId);
        return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as RentReceipt) : undefined;
    }
    findReceiptByTxHash(txHash: string): RentReceipt | undefined {
        return this.listReceipts().find((r) => r.txHash === txHash);
    }
    listReceipts(): RentReceipt[] {
        const d = path.join(this.dir, 'receipts');
        return fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) as RentReceipt);
    }
    /** Total already paid today (UTC) by this tenant, for the daily limit. */
    paidTodayBy(tenant: string, now = new Date()): bigint {
        const day = now.toISOString().slice(0, 10);
        return this.listReceipts()
            .filter((r) => r.tenantAccount === tenant && r.paidAt.slice(0, 10) === day)
            .reduce((s, r) => s + BigInt(r.amount), 0n);
    }
}

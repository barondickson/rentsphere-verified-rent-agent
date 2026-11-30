/**
 * Concordium transfer memos are raw bytes (max 256). Wallets and explorers display
 * them as CBOR, so we encode our memo as a CBOR text string.
 */
export const MAX_MEMO_BYTES = 256;

export function encodeMemoCbor(text: string): Buffer {
    const utf8 = Buffer.from(text, 'utf8');
    const n = utf8.length;
    let head: Buffer;
    if (n < 24) head = Buffer.from([0x60 + n]);
    else if (n < 256) head = Buffer.from([0x78, n]);
    else head = Buffer.from([0x79, (n >> 8) & 0xff, n & 0xff]);
    const out = Buffer.concat([head, utf8]);
    if (out.length > MAX_MEMO_BYTES) throw new Error(`memo is ${out.length} bytes, max ${MAX_MEMO_BYTES}`);
    return out;
}

/** Decodes a CBOR text-string memo; falls back to raw UTF-8. Returns null for empty input. */
export function decodeMemo(hex: string | undefined | null): string | null {
    if (!hex) return null;
    const b = Buffer.from(hex, 'hex');
    if (b.length === 0) return null;
    const major = b[0] >> 5;
    if (major === 3) {
        const info = b[0] & 0x1f;
        let len: number;
        let off: number;
        if (info < 24) { len = info; off = 1; }
        else if (info === 24) { len = b[1]; off = 2; }
        else if (info === 25) { len = (b[1] << 8) | b[2]; off = 3; }
        else return b.toString('utf8');
        return b.subarray(off, off + len).toString('utf8');
    }
    return b.toString('utf8');
}

/** Short memo binding the on-chain transfer to our off-chain request record. */
export function rentMemo(flat: string, period: string, requestId: string): string {
    return `RentSphere rent ${flat} ${period} ref ${requestId}`;
}

/**
 * Decodes a memo hex field from the wallet-proxy. Accepts plain CBOR (submissionStatus),
 * a 2-byte length prefix plus CBOR (signed-tx JSON), or raw UTF-8.
 */
export function decodeMemoField(hex: string | undefined | null): string | null {
    if (!hex) return null;
    const b = Buffer.from(hex, 'hex');
    if (b.length === 0) return null;
    const body = b.length >= 2 && b.readUInt16BE(0) === b.length - 2 ? b.subarray(2) : b;
    return decodeMemo(body.toString('hex'));
}

/** Parses a RentSphere rent memo (`RentSphere rent <flat> <period> ref <requestId>`). */
export function parseRentMemo(text: string | null | undefined): { flat: string; period: string; requestId: string } | null {
    if (!text) return null;
    const m = text.trim().match(/^RentSphere rent ([\w .-]{1,32}) (\d{4}-\d{2}) ref (rr_[0-9a-f]{12})$/);
    if (!m) return null;
    return { flat: m[1], period: m[2], requestId: m[3] };
}

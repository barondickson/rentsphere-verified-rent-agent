import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildRentApp } from './app.js';
import { loadConfig } from './config.js';

/**
 * Vercel Serverless Function entry (bundled to api/rent.mjs by scripts/build-vercel.sh).
 * vercel.json rewrites /api/<path> -> /api/rent?__path=<path>. Secrets (facilitator key, token secret)
 * are Vercel env vars, read here on the server only; nothing secret is in the static UI bundle.
 */
let app: ReturnType<typeof buildRentApp> | undefined;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
    process.env.AGENT_DATA_DIR ||= '/tmp/rentsphere';
    app ??= buildRentApp(loadConfig());
    const url = new URL(req.url ?? '/', 'http://localhost');
    const p = url.searchParams.get('__path');
    if (p !== null) {
        url.searchParams.delete('__path');
        const qs = url.searchParams.toString();
        req.url = `/${p.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
    }
    return app.handler(req, res);
}

export const config = { maxDuration: 60 };

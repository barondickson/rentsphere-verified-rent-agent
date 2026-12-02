import path from 'node:path';
import type { AgentConfig } from './config.js';
import { RegistryMcp } from './mcp.js';
import { WalletProxy } from './walletProxy.js';
import { AuditLog } from './payments/audit.js';
import { FacilitatorClient } from './payments/facilitator.js';
import { RentFlow, type BadgeChecker, type BadgeVerdict } from './payments/flow.js';
import { limitsFromEnv } from './payments/limits.js';
import { createRentHandler } from './payments/server.js';
import { RentStore } from './payments/store.js';

/** Badge checks over the hosted Agent Registry MCP, connecting only when a badge is actually checked. */
function lazyBadges(cfg: AgentConfig): BadgeChecker {
    return {
        async checkBadge(id: string) {
            const mcp = new RegistryMcp(cfg);
            await mcp.connect();
            try { return (await mcp.checkBadge(id)) as BadgeVerdict; } finally { await mcp.close(); }
        },
    };
}

/** Wires the rent flow + HTTP handler. Used by `npm run rent:server` and the Vercel function (ui/api). */
export function buildRentApp(cfg: AgentConfig) {
    const store = new RentStore(cfg.dataDir);
    const audit = new AuditLog(path.join(cfg.dataDir, 'audit.jsonl'));
    const x402 = cfg.x402.facilitatorKey
        ? { facilitator: new FacilitatorClient(cfg.x402.facilitatorUrl, cfg.x402.facilitatorKey), network: cfg.x402.network, maxTimeoutSeconds: cfg.x402.maxTimeoutSeconds }
        : undefined;
    const flow = new RentFlow(store, audit, limitsFromEnv(), WalletProxy.fromConfig(cfg), lazyBadges(cfg), x402);
    const wallet = WalletProxy.fromConfig(cfg);
    const handler = createRentHandler(flow, store, { tokenSecret: process.env.RENT_TOKEN_SECRET?.trim() || undefined, received: wallet });
    return { flow, store, audit, handler };
}

import { loadConfig } from './config.js';
import { assertTestnet, createClient, getAccountSummary, getRegistryInstance } from './chain.js';
import { RegistryMcp } from './mcp.js';
import { WalletProxy } from './walletProxy.js';
import path from 'node:path';
import { AuditLog } from './payments/audit.js';
import { RentFlow, type BadgeVerdict } from './payments/flow.js';
import { limitsFromEnv } from './payments/limits.js';
import { buildRentApp } from './app.js';
import http from 'node:http';
import { RentStore } from './payments/store.js';
import { FacilitatorClient } from './payments/facilitator.js';
import { x402Check } from './x402Check.js';

/**
 * RentSphere Verified Rent Agent: CLI entrypoint (skeleton).
 *
 *   npm run doctor            read-only health check: testnet node, registry contract, MCP server, agent account
 *   npm run check-badge <id>  check a counterparty's Verified by Concordium badge via MCP (testnet)
 *
 *   npm run rent:request -- ...  build a tenant-signed rent payment request (limits + landlord badge gate)
 *   npm run rent:settle -- <requestId> <txHash>   verify the tenant's finalized transfer, issue receipt + audit
 *   npm run rent:server       x402-style rent endpoint (402 -> X-PAYMENT -> 200 + receipt)
 *   npm run audit:verify      recheck the audit log hash chain
 *   npm run x402:check        live check of Concordium's hosted x402 facilitator (/supported + a /verify probe; spends nothing)
 *
 * The agent holds NO payment key and sends NO transactions. Tenants sign in their own wallet.
 */
async function doctor() {
    const cfg = loadConfig();
    console.log(`network: ${cfg.network}`);

    const mcp = new RegistryMcp(cfg);
    await mcp.connect();
    try {
        const tools = await mcp.listToolNames();
        console.log(`MCP ${cfg.mcpUrl}: ${tools.length} tools`);
        console.log('MCP contract_info:', JSON.stringify(await mcp.contractInfo()));
    } finally {
        await mcp.close();
    }

    if (cfg.x402.facilitatorKey) {
        const f = new FacilitatorClient(cfg.x402.facilitatorUrl, cfg.x402.facilitatorKey);
        console.log(`x402 facilitator ${cfg.x402.facilitatorUrl}: feePayer ${await f.feePayer(cfg.x402.network)}`);
    } else {
        console.log('x402 facilitator: no CONCORDIUM_X402_FACILITATOR_KEY (legacy self-verify only)');
    }

    // HTTPS (port 443) path: works even where gRPC port 20000 is blocked.
    const wp = WalletProxy.fromConfig(cfg);
    console.log('wallet-proxy:', JSON.stringify(await wp.health()));
    if (cfg.ownerAccountAddress) {
        console.log('owner account (wallet-proxy):', JSON.stringify(await wp.accountSummary(cfg.ownerAccountAddress)));
    }

    // gRPC path (port 20000). Optional: skipped with SKIP_GRPC=1 on machines that block the port.
    if (process.env.SKIP_GRPC === '1') {
        console.log('gRPC: skipped (SKIP_GRPC=1)');
        return;
    }
    const client = createClient(cfg);
    try {
        console.log('node:', JSON.stringify(await assertTestnet(client, cfg)));
        console.log('registry:', JSON.stringify(await getRegistryInstance(client, cfg)));
        if (cfg.ownerAccountAddress) {
            console.log('owner account (gRPC):', JSON.stringify(await getAccountSummary(client, cfg.ownerAccountAddress)));
        }
    } catch (err) {
        console.error(`gRPC ${cfg.grpcHost}:${cfg.grpcPort} check failed:`, (err as Error).message);
        console.error('If this machine blocks port 20000, re-run with SKIP_GRPC=1 (wallet-proxy + MCP still work).');
        process.exitCode = 1;
    }
}

async function checkBadge(id: string | undefined) {
    if (!id) throw new Error('usage: npm run check-badge -- <badge token address>');
    const cfg = loadConfig();
    const mcp = new RegistryMcp(cfg);
    await mcp.connect();
    try {
        console.log(JSON.stringify(await mcp.checkBadge(id), null, 2));
    } finally {
        await mcp.close();
    }
}

function flag(args: string[], name: string): string | undefined {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
}

async function makeFlow(cfg: ReturnType<typeof loadConfig>) {
    const store = new RentStore(cfg.dataDir);
    const audit = new AuditLog(path.join(cfg.dataDir, 'audit.jsonl'));
    const mcp = new RegistryMcp(cfg);
    await mcp.connect();
    const badges = { checkBadge: (id: string) => mcp.checkBadge(id) as Promise<BadgeVerdict> };
    const x402 = cfg.x402.facilitatorKey
        ? { facilitator: new FacilitatorClient(cfg.x402.facilitatorUrl, cfg.x402.facilitatorKey), network: cfg.x402.network, maxTimeoutSeconds: cfg.x402.maxTimeoutSeconds }
        : undefined;
    return { flow: new RentFlow(store, audit, limitsFromEnv(), WalletProxy.fromConfig(cfg), badges, x402), store, audit, mcp };
}

/** npm run rent:request -- --tenant <addr> --landlord <addr> --ccd 250 --flat "3B" --period 2026-12 [--badge <token address>] */
async function rentRequest(args: string[]) {
    const cfg = loadConfig();
    const { flow, mcp } = await makeFlow(cfg);
    try {
        const ccd = Number(flag(args, 'ccd'));
        if (!Number.isFinite(ccd) || ccd <= 0) throw new Error('--ccd must be a positive number');
        const r = await flow.createRequest({
            tenantAccount: flag(args, 'tenant') ?? '',
            landlordAccount: flag(args, 'landlord') ?? '',
            amountMicroCcd: BigInt(Math.round(ccd * 1_000_000)),
            flat: flag(args, 'flat') ?? '',
            period: flag(args, 'period') ?? '',
            landlordBadge: flag(args, 'badge'),
        });
        console.log(JSON.stringify(r, null, 2));
        if (!r.ok) process.exitCode = 2;
    } finally {
        await mcp.close();
    }
}

/** npm run rent:settle -- <requestId> <txHash> */
async function rentSettle(requestId?: string, txHash?: string) {
    if (!requestId || !txHash) throw new Error('usage: npm run rent:settle -- <requestId> <txHash>');
    const cfg = loadConfig();
    const { flow, mcp } = await makeFlow(cfg);
    try {
        const r = await flow.settle(requestId, txHash);
        console.log(JSON.stringify(r, null, 2));
        if (!r.verification.ok) process.exitCode = 2;
    } finally {
        await mcp.close();
    }
}

/** npm run rent:server  (PORT, default 8402) */
async function rentServer() {
    const cfg = loadConfig();
    const { flow, handler } = buildRentApp(cfg);
    const port = Number(process.env.PORT ?? 8402);
    http.createServer((req, res) => { void handler(req, res); }).listen(port, () => {
        console.log(`x402 rent endpoint (testnet) on http://localhost:${port}/rent/<requestId>`);
        console.log(flow.x402 ? `x402 v2 via hosted facilitator ${cfg.x402.facilitatorUrl} enabled for agent clients; wallet popups use the plain transfer path` : 'x402 facilitator: not configured (no CONCORDIUM_X402_FACILITATOR_KEY)');
    });
}

function auditVerify() {
    const cfg = loadConfig();
    const audit = new AuditLog(path.join(cfg.dataDir, 'audit.jsonl'));
    console.log(JSON.stringify({ entries: audit.entries().length, ...audit.verifyChain() }));
}

const [cmd, ...rest] = process.argv.slice(2);
const arg = rest[0];
const run =
    cmd === 'check-badge' ? checkBadge(arg)
    : cmd === 'rent-request' ? rentRequest(rest)
    : cmd === 'rent-settle' ? rentSettle(rest[0], rest[1])
    : cmd === 'rent-server' ? rentServer()
    : cmd === 'audit-verify' ? Promise.resolve(auditVerify())
    : cmd === 'x402-check' ? x402Check(loadConfig())
    : doctor();
run.catch((err) => {
    console.error((err as Error).message);
    process.exit(1);
});

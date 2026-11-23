import { loadConfig } from './config.js';
import { assertTestnet, createClient, getAccountSummary, getRegistryInstance } from './chain.js';
import { RegistryMcp } from './mcp.js';
import { WalletProxy } from './walletProxy.js';

/**
 * RentSphere Verified Rent Agent: CLI entrypoint (skeleton).
 *
 *   npm run doctor            read-only health check: testnet node, registry contract, MCP server, agent account
 *   npm run check-badge <id>  check a counterparty's Verified by Concordium badge via MCP (testnet)
 *
 * This skeleton sends NO transactions.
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

    // HTTPS (port 443) path: works even where gRPC port 20000 is blocked.
    const wp = WalletProxy.fromConfig(cfg);
    console.log('wallet-proxy:', JSON.stringify(await wp.health()));
    if (cfg.ownerAccountAddress) {
        console.log('owner account (wallet-proxy):', JSON.stringify(await wp.accountSummary(cfg.ownerAccountAddress)));
    }
    if (cfg.agentAccountAddress) {
        console.log('agent account (wallet-proxy):', JSON.stringify(await wp.accountSummary(cfg.agentAccountAddress)));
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
        if (cfg.agentAccountAddress) {
            console.log('agent account:', JSON.stringify(await getAccountSummary(client, cfg.agentAccountAddress)));
        } else {
            console.log('agent account: AGENT_ACCOUNT_ADDRESS not set yet');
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

const [cmd, arg] = process.argv.slice(2);
const run = cmd === 'check-badge' ? checkBadge(arg) : doctor();
run.catch((err) => {
    console.error((err as Error).message);
    process.exit(1);
});

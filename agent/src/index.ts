import { loadConfig } from './config.js';
import { assertTestnet, createClient, getAccountSummary, getRegistryInstance } from './chain.js';
import { RegistryMcp } from './mcp.js';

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

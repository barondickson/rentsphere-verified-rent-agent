import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Testnet genesis block hash (from the audit, 18 Nov 2026). */
export const TESTNET_GENESIS =
    '4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796';

/** Baron's (owner's) Concordium TESTNET account. Public address only, shared by Baron 23 Nov 2026. */
export const OWNER_ACCOUNT_DEFAULT = '394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function env(name: string, fallback?: string): string | undefined {
    const v = process.env[name];
    return v && v.trim() !== '' ? v.trim() : fallback;
}

function intEnv(name: string, fallback: number): number {
    const raw = env(name);
    if (raw === undefined) return fallback;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0) throw new Error(`${name} must be a non-negative integer`);
    return n;
}

export interface AgentConfig {
    network: 'testnet';
    grpcHost: string;
    grpcPort: number;
    expectedGenesis: string;
    registryIndex: number;
    registrySubindex: number;
    cis8Index: number;
    mcpUrl: string;
    walletProxyUrl: string;
    agentAccountAddress?: string;
    agentKeyFile?: string;
    ownerAccountAddress?: string;
}

export function loadConfig(): AgentConfig {
    const network = env('CONCORDIUM_NETWORK', 'testnet');
    if (network !== 'testnet') {
        // Hackathon build: mainnet is deliberately not supported.
        throw new Error(`CONCORDIUM_NETWORK=${network} is not allowed. This build is testnet only.`);
    }
    const agentKeyFile = env('AGENT_KEY_FILE');
    if (agentKeyFile) {
        const abs = path.resolve(agentKeyFile);
        if (abs === REPO_ROOT || abs.startsWith(REPO_ROOT + path.sep)) {
            throw new Error('AGENT_KEY_FILE points inside the repository. Keep the key file outside the repo.');
        }
    }
    return {
        network: 'testnet',
        grpcHost: env('CONCORDIUM_GRPC_HOST', 'grpc.testnet.concordium.com')!,
        grpcPort: intEnv('CONCORDIUM_GRPC_PORT', 20000),
        expectedGenesis: env('CONCORDIUM_EXPECTED_GENESIS', TESTNET_GENESIS)!,
        registryIndex: intEnv('AGENT_REGISTRY_INDEX', 12802),
        registrySubindex: intEnv('AGENT_REGISTRY_SUBINDEX', 0),
        cis8Index: intEnv('CIS8_REGISTRY_INDEX', 12801),
        mcpUrl: env('AGENT_REGISTRY_MCP_URL', 'https://agent-registry-mcp.concordium.com/mcp')!,
        walletProxyUrl: env('WALLET_PROXY_URL', 'https://wallet-proxy.testnet.concordium.com')!,
        agentAccountAddress: env('AGENT_ACCOUNT_ADDRESS'),
        agentKeyFile: agentKeyFile ? path.resolve(agentKeyFile) : undefined,
        ownerAccountAddress: env('OWNER_ACCOUNT_ADDRESS', OWNER_ACCOUNT_DEFAULT),
    };
}

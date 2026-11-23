import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Testnet genesis block hash (from the audit, 18 Nov 2026). */
export const TESTNET_GENESIS =
    '4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796';

/** Baron's (owner's) Concordium TESTNET account. Public address only, shared by Baron 23 Nov 2026. */
export const OWNER_ACCOUNT_DEFAULT = '394jfbEq1mt5FkvGHWcqg2Bxe1aHeSBP62uRPsCjhhSrtgbFyQ';

/** CAIP-2 id of Concordium testnet used by x402 v2 (`ccd:` + first 32 hex chars of the genesis hash). */
export const X402_TESTNET_NETWORK = 'ccd:4221332d34e1694168c2a0c0b3fd0f27';

/** Concordium's hosted x402 facilitator (testnet). Auth: `X-API-Key` header (Bearer is rejected). */
export const X402_FACILITATOR_DEFAULT = 'https://x402-facilitator.testnet.concordium.com';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Load agent/.env (git-ignored) whatever the working directory. Real env vars win over the file.
dotenv.config({ path: path.join(REPO_ROOT, 'agent', '.env'), quiet: true } as dotenv.DotenvConfigOptions);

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
    dataDir: string;
    ownerAccountAddress?: string;
    /** Hosted x402 facilitator. When `facilitatorKey` is set, rent is paid as an x402 v2 sponsored transfer. */
    x402: {
        facilitatorUrl: string;
        /** Secret. Never log it. Comes from CONCORDIUM_X402_FACILITATOR_KEY (agent/.env, git-ignored). */
        facilitatorKey?: string;
        network: string;
        /** How long the tenant's signed transaction may stay valid (x402 maxTimeoutSeconds). */
        maxTimeoutSeconds: number;
    };
}

export function loadConfig(): AgentConfig {
    const network = env('CONCORDIUM_NETWORK', 'testnet');
    if (network !== 'testnet') {
        // Hackathon build: mainnet is deliberately not supported.
        throw new Error(`CONCORDIUM_NETWORK=${network} is not allowed. This build is testnet only.`);
    }
    // Design (23 Nov 2026): the agent holds NO key. Refuse to start if someone configures one.
    if (env('AGENT_KEY_FILE')) {
        throw new Error('AGENT_KEY_FILE is set, but this agent must not hold a key. Tenants sign payments in their own wallet.');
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
        dataDir: path.resolve(env('AGENT_DATA_DIR', path.join(REPO_ROOT, 'agent', '.data'))!),
        ownerAccountAddress: env('OWNER_ACCOUNT_ADDRESS', OWNER_ACCOUNT_DEFAULT),
        x402: {
            facilitatorUrl: env('X402_FACILITATOR_URL', X402_FACILITATOR_DEFAULT)!.replace(/\/+$/, ''),
            facilitatorKey: env('CONCORDIUM_X402_FACILITATOR_KEY'),
            network: X402_TESTNET_NETWORK,
            maxTimeoutSeconds: intEnv('X402_MAX_TIMEOUT_SECONDS', 300),
        },
    };
}

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { AgentConfig } from './config.js';

/**
 * Thin client for Concordium's hosted Agent Registry MCP server.
 * IMPORTANT: the server defaults `network` to mainnet, so every call here
 * forces network: "testnet".
 */
export class RegistryMcp {
    private client = new Client({ name: 'rentsphere-verified-rent-agent', version: '0.1.0' });
    constructor(private cfg: AgentConfig) {}

    async connect() {
        await this.client.connect(new StreamableHTTPClientTransport(new URL(this.cfg.mcpUrl)));
    }

    async close() {
        await this.client.close();
    }

    async listToolNames(): Promise<string[]> {
        const { tools } = await this.client.listTools();
        return tools.map((t) => t.name);
    }

    /** Calls a tool and returns the parsed JSON from its first text block. */
    async call<T = unknown>(name: string, args: Record<string, unknown> = {}): Promise<T> {
        const res = await this.client.callTool({ name, arguments: { ...args, network: this.cfg.network } });
        const content = (res.content ?? []) as Array<{ type: string; text?: string }>;
        const text = content.find((c) => c.type === 'text')?.text;
        if (res.isError) throw new Error(`MCP ${name} failed: ${text ?? 'unknown error'}`);
        if (text === undefined) throw new Error(`MCP ${name} returned no text content`);
        try {
            return JSON.parse(text) as T;
        } catch {
            return text as unknown as T;
        }
    }

    // Read-only helpers used by the Rent Agent's trust gate.
    networkStatus() { return this.call('network_status'); }
    contractInfo() { return this.call('contract_info'); }
    /** `id` is a badge token address (Base58Check). */
    checkBadge(id: string) { return this.call('check_badge', { id }); }
    isActive(tokenId: string) { return this.call<{ active: boolean; status: string | null; exists: boolean }>('is_active', { token_id: tokenId }); }
    verifyAgentCard(tokenId: string) { return this.call('verify_agent_card', { token_id: tokenId, fetch: true }); }
    agentsByOwner(ownerAccount: string) { return this.call('agents_by_owner', { owner_account: ownerAccount }); }
}

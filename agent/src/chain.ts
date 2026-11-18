import { ConcordiumGRPCNodeClient, credentials } from '@concordium/web-sdk/nodejs';
import { AccountAddress, BlockHash, CcdAmount, ContractAddress } from '@concordium/web-sdk';
import type { AgentConfig } from './config.js';

export function createClient(cfg: AgentConfig): ConcordiumGRPCNodeClient {
    return new ConcordiumGRPCNodeClient(cfg.grpcHost, cfg.grpcPort, credentials.createSsl());
}

/** Fails unless the node is on the expected (testnet) chain. */
export async function assertTestnet(client: ConcordiumGRPCNodeClient, cfg: AgentConfig) {
    const status = await client.getConsensusStatus();
    const genesis = BlockHash.toHexString(status.genesisBlock);
    if (genesis !== cfg.expectedGenesis) {
        throw new Error(`Node genesis ${genesis} does not match expected testnet genesis ${cfg.expectedGenesis}`);
    }
    return { genesis, lastFinalizedBlock: BlockHash.toHexString(status.lastFinalizedBlock) };
}

export async function getAccountSummary(client: ConcordiumGRPCNodeClient, address: string) {
    const info = await client.getAccountInfo(AccountAddress.fromBase58(address));
    return {
        address,
        balanceCcd: CcdAmount.toCcd(info.accountAmount).toString(),
        nonce: info.accountNonce.toString(),
    };
}

export async function getRegistryInstance(client: ConcordiumGRPCNodeClient, cfg: AgentConfig) {
    const addr = ContractAddress.create(cfg.registryIndex, cfg.registrySubindex);
    const info = await client.getInstanceInfo(addr);
    return { address: ContractAddress.toString(addr), name: info.name.value, methods: info.methods.map((m) => m.value) };
}

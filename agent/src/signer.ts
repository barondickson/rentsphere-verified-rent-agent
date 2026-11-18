import fs from 'node:fs';
import { AccountAddress, buildAccountSigner, parseWallet, type AccountSigner } from '@concordium/web-sdk';
import type { AgentConfig } from './config.js';

/**
 * Loads the testnet-only agent account signer from a key FILE outside the repo.
 * Expected format: the wallet key export JSON (the format `parseWallet` reads).
 * The key material is never logged and never written anywhere by this code.
 *
 * Nothing in the skeleton calls this yet: no transactions are sent until
 * Baron's testnet wallet exists and the key location is agreed (docs/security.md).
 */
export function loadAgentSigner(cfg: AgentConfig): { address: AccountAddress.Type; signer: AccountSigner } {
    if (!cfg.agentKeyFile) throw new Error('AGENT_KEY_FILE is not set');
    if (!cfg.agentAccountAddress) throw new Error('AGENT_ACCOUNT_ADDRESS is not set');

    const stat = fs.statSync(cfg.agentKeyFile);
    if (process.platform !== 'win32' && (stat.mode & 0o077) !== 0) {
        throw new Error(`Key file ${cfg.agentKeyFile} is readable by group/others. Run: chmod 600 <file>`);
    }

    const wallet = parseWallet(fs.readFileSync(cfg.agentKeyFile, 'utf8'));
    if (wallet.environment !== 'testnet') {
        throw new Error(`Key file is for "${wallet.environment}", not testnet. Refusing to load it.`);
    }
    const address = AccountAddress.fromBase58(cfg.agentAccountAddress);
    if (wallet.value.address !== cfg.agentAccountAddress) {
        throw new Error('Key file does not belong to AGENT_ACCOUNT_ADDRESS');
    }
    return { address, signer: buildAccountSigner(wallet) };
}

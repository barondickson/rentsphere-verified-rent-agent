# Status, 2 Dec 2026, evening (WAT): registered

- Registered on testnet at 7:08 PM WAT: Agent #1656, tx `f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697`, [CCDExplorer](https://ccdexplorer.io/testnet/transaction/f71ec91daed9c22c35a2b27d1b7724f0ee38adf6928e0512d235e9dcee2a4697).
- Registry anchor holds a random hash `ead5f81790591ba8fe85d2c196b1622d218c99be3e2fb9ddf3f1ae4cc282eb12` (the registry app generates 32 random bytes; see agent-registration.md).
- Agent Card updated with the badge and re-hosted (Vercel project `rentsphere`, deployment `dpl_xGtQ4DjtDCiLPiBm3kGN7Ero4UB1`, alias rentsphere-delta.vercel.app). Live SHA-256 `217468cb5e28ecc6ea755977e3c94061bb46729ea773511ad355194e71a2e239`.
- `check_badge`: everything passes except `hash_matches_on_chain`. Fixed by one `setAgentURI` signature (payload in agent-card/set-agent-uri-payload.json).

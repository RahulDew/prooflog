# ProofLog Cryptography Policy (CNSA 2.0 Alignment)

This document records ProofLog's Cryptographic Bill of Materials (CBOM), algorithm policy, and migration notes aligned with **NSA CNSA 2.0** (FAQ v2.2, October 2026; Advisory of December 2, 2026).

---

## Approved Algorithms

| Use Case | Algorithm | Status | Notes |
| --- | --- | --- | --- |
| Audit log hash chaining (default) | **SHA-384** (`@noble/hashes/sha2.js`) | **Default / Enabled** | 96-char hex digest; `GENESIS_HASH = "0".repeat(96)` |
| Audit log hash chaining (selectable) | **SHA-512** (`@noble/hashes/sha2.js`) | **Enabled** | 128-char hex digest; selectable per event via `hashAlgorithm: "sha512"` |
| API key storage hashing | **SHA-384** (Web Crypto API) | **Default / Enabled** | Plaintext returned once at creation; only SHA-384 digest stored in `api_keys.hashed_key` |
| Symmetric encryption (transport / storage) | AES-256 | *Handled by infrastructure* | ProofLog application code does **not** implement AES; CNSA 2.0 retains AES-256 as quantum-resistant |
| Public-key auth tokens | Clerk JWKS (external) | *External dependency* | Handled by Clerk; monitor Clerk's post-quantum JWT/TLS roadmap |

## Removed / Disallowed Algorithms

| Algorithm | Reason | Action Taken |
| --- | --- | --- |
| **SHA-256** | Not approved as a general-purpose hash in NSA CNSA 2.0 | **Removed** from `@prooflog/crypto`, `@prooflog/db`, `@prooflog/node`, `apps/api` (`ingest.schema.ts`, `audit.service.ts`, `clerk.service.ts`, `openapi.yaml`), `apps/worker`, `apps/dashboard`, and `apps/web`. Runtime calls with `sha256` throw an error; API ingest returns HTTP `400`. |
| **RSA / ECC / DH** | Quantum-vulnerable asymmetric algorithms deprecated under CNSA 2.0 | Not used anywhere in ProofLog application code. |
| **MD5 / SHA-1** | Cryptographically broken | Not used anywhere in ProofLog application code. |

---

## Breaking Change & Migration Notes

Upgrading to **SHA-384/SHA-512 only** is a **breaking change** for deployments with existing SHA-256 data:

1. **Existing API keys:** Re-issue API keys via `/v1/api-keys` (or the Console) because `hashApiKey()` now computes **SHA-384** digests without a SHA-256 fallback.
2. **Existing audit chains:** Historical `audit_logs` rows written with `sha256` or a 64-char `GENESIS_HASH` cannot be verified after SHA-256 removal. Archive historical slices and verify them using the previous release tag before cutting over to a fresh SHA-384/SHA-512 chain.
3. **Database default:** Run `pnpm --filter @prooflog/db run push` to update `audit_logs.hash_algorithm` default from `'sha256'` to `'sha384'`.
4. **Clients / SDK:** Remove any explicit `hashAlgorithm: "sha256"` arguments; omit the field for default **SHA-384** or pass `"sha512"`.

---

## Future Roadmap (Post-Quantum Readiness)

- Monitor **ML-DSA-87** (FIPS 204) support in edge runtimes for optional post-quantum signing of ledger tip checkpoints (`organisations.lastSealedHash`).
- Track **TLS 1.3** / **ML-KEM-1024** support on Cloudflare Workers, Neon Postgres, and Clerk endpoints.

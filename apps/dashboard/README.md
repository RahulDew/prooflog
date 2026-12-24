# `@prooflog/dashboard`

Standalone Authenticated Dashboard Console and Organization Admin Portal for ProofLog Zero-Trust Cryptographic Audit Ledger.

## 🚀 Running Locally

```bash
# Start standalone dashboard on port 5174
pnpm --filter @prooflog/dashboard dev
```

- **Local App URL**: `http://localhost:5174`
- **Port**: 5174
- **Primary Routes**:
  - `/` — Organization Overview, Ingest Velocity & Cryptographic Chain Audit
  - `/login` — Google OAuth & Work Email Magic Link Sign-In
  - `/explorer` — Sequence Audit Log Table & JSON Inspector Drawer
  - `/keys` — Secret API Key Generator & Scopes Studio
  - `/settings` — Storage Mode Switcher (Hosted vs BYODB Database Gateway)

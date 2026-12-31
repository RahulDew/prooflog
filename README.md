<div align="center">
  <img src="./apps/web/public/logo.svg" alt="ProofLog Logo" width="120" height="120">
  <h1 align="center">ProofLog</h1>
  <p align="center">
    <strong>Zero-trust cryptographic audit log ledger for typescript applications</strong>
  </p>
  <p align="center">
    <a href="https://github.com/RahulDew/prooflog/actions"><img src="https://img.shields.io/badge/build-passing-brightgreen" alt="Build Status"></a>
    <a href="https://www.npmjs.com/package/@prooflog/node"><img src="https://img.shields.io/npm/v/@prooflog/node.svg" alt="NPM Version"></a>
  </p>
</div>

---

**ProofLog** records application events in a per-workspace audit trail. Each record links to the previous hash so verification can detect changes that break the chain.

[One-day MVP plan](plan.md) · [Current progress](progress.md) · [Deployment guide](deployment_guide.md)

The hosted demo uses Clerk Development. Event delivery currently requires Redis and a running queue consumer. Check the release checklist before relying on hosted writes.

## 📦 Monorepo Workspace Packages

Managed with `pnpm` workspaces:

| Package                                 | Description                                                 | Version   |
| --------------------------------------- | ----------------------------------------------------------- | --------- |
| [`@prooflog/node`](./packages/sdk)      | Client SDK for log ingestion and cryptographic verification | `0.1.2`   |
| [`@prooflog/react`](./packages/react)   | Component library for secure audit timeline displays        | `0.1.0`   |
| [`@prooflog/crypto`](./packages/crypto) | SHA-384/512 cryptographic hashing operations                | `0.0.1`   |
| [`@prooflog/db`](./packages/db)         | Drizzle ORM schema mappings for PostgreSQL                  | `0.0.1`   |
| [`@prooflog/web`](./apps/web)           | Public website and developer documentation       | `private` |
| [Dashboard](./apps/dashboard) | Workspace, API keys, audit trail and verification | `private` |
| [API](./apps/api) | Cloudflare Worker handling authenticated requests | `private` |
| [Queue consumer](./apps/worker) | NestJS worker that processes queued events | `private` |

## ⚙️ Key Primitives

1. **Cryptographic Integrity**: Links event blocks sequentially using CNSA 2.0-aligned hashing configurations (SHA-384 default, or SHA-512).
2. **Safe Retry Delivery**: Utilizes unique idempotency keys to recover from concurrent network retries without creating duplicate log writes.
3. **Serverless Infrastructure**: Built using Hono Workers on Cloudflare edge context and optimized Neon Serverless drivers over HTTP connections.

---

## 💻 Installation

```bash
pnpm add @prooflog/node @prooflog/react
```

## 🛠️ Implementation Example

### 1. Ingestion (Cloudflare Worker or Node.js server)

Initialize the SDK client and pass payload attributes along with idempotency and hardening parameters:

```typescript
import { ProofLog } from "@prooflog/node";

const client = new ProofLog({
  apiKey: process.env.PROOFLOG_API_KEY,
  baseUrl: "https://prooflog-api.rahul-9c0.workers.dev",
});
const workspaceId = process.env.PROOFLOG_ORG_ID;
if (!workspaceId) throw new Error("Set PROOFLOG_ORG_ID");

// Submit one event. Reuse its idempotency key only when retrying this event.
await client.ingest(workspaceId, {
  action: "billing.invoice.paid",
  actor: { id: "usr_99" },
  idempotencyKey: "invoice_payment_req_xyz",
  chainVersion: 2, // binds ledger version metadata
  hashAlgorithm: "sha512", // options: sha384 | sha512
});

// High-throughput batch ingestion (up to 100 entries per HTTP payload)
await client.ingestBatch(workspaceId, [
  { action: "auth.mfa.enabled", actor: { id: "usr_1" } },
  { action: "user.password.reset", actor: { id: "usr_2" } },
]);
```

### 2. Cryptographic Chain Verification

Wait for the event to appear in the workspace before checking the chain. Verification requires the `logs:verify` scope or an authorized workspace session.

```typescript
const result = await client.verify(workspaceId);

if (!result.valid) {
  console.error(`Tampering detected at sequence: ${result.tamperedAt}`);
  console.error(
    `Expected: ${result.expectedHash} | Stored: ${result.actualHash}`,
  );
} else {
  console.log(`Success: All ${result.totalEntries} event blocks verified.`);
}
```

### 3. Frontend Timeline Interface

Import the styling sheet and embed the timeline widget:

```tsx
import { ProofLogTimeline } from "@prooflog/react";
import "@prooflog/react/dist/index.css";

function LogViewer({ logs }) {
  return (
    <div className="min-h-screen bg-zinc-950 p-8">
      <ProofLogTimeline logs={logs} title="Audit Trail" />
    </div>
  );
}
```

---

## 🐳 Self-Hosted Deployment (Docker Compose)

Run the full ProofLog backend stack locally or on your own VPS with a single command:

```bash
docker-compose up -d
```

This spins up:

- **PostgreSQL 16**: Database storage for audit log chains (`postgres://postgres:postgrespassword@localhost:5432/prooflog`).
- **Redis 7**: Idempotency cache and BullMQ job broker.
- **ProofLog API Gateway**: Ingestion & verification REST endpoints on port `3000`.
- **ProofLog Worker**: NestJS background worker for SHA-384/512 hash chaining.

---

## 🤝 Local Setup & Contribution

1. Clone the repository and install workspace dependencies:
   ```bash
   pnpm install
   ```
2. Configure environment credentials in `.env` inside target package paths.
3. Push database tables and run migration tasks:
   ```bash
   pnpm --filter @prooflog/db run push
   ```
4. Start local development watch loops:
   ```bash
   pnpm -r dev
   ```

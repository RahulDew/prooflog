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
pnpm add @prooflog/node@0.1.2
```

## 🛠️ Implementation Example

### 1. Ingestion (Cloudflare Worker or Node.js server)

Run on the server. Use a workspace key with `logs:write`. Set `PROOFLOG_EVENT_ID` to a unique ID from your application and reuse it only when retrying the same event.

```typescript
import { ProofLog } from "@prooflog/node";

const baseUrl = process.env.PROOFLOG_API_URL;
if (!baseUrl) throw new Error("Set PROOFLOG_API_URL to the trusted API origin");
const client = new ProofLog({ apiKey: process.env.PROOFLOG_API_KEY, baseUrl });
const workspaceId = process.env.PROOFLOG_WORKSPACE_ID;
const eventId = process.env.PROOFLOG_EVENT_ID;
if (!workspaceId || !eventId) throw new Error("Set PROOFLOG_WORKSPACE_ID and PROOFLOG_EVENT_ID");

// Submit one event. Reuse its idempotency key only when retrying this event.
await client.ingest(workspaceId, {
  action: "billing.invoice.paid",
  actor: { id: "usr_99" },
  idempotencyKey: eventId,
  chainVersion: 2, // binds ledger version metadata
  hashAlgorithm: "sha512", // options: sha384 | sha512
});

```

The published 0.1.2 SDK supports single writes. Batch ingestion in the repository SDK requires a running queue consumer. See the [backend testing guide](BACKEND-TESTING.md) for a local exercise.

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

Install `@prooflog/react` separately for the optional timeline widget.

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

## Local development

Start with the [backend testing guide](BACKEND-TESTING.md). It includes an isolated SDK-to-worker test and a manual dashboard checklist. The Compose file references missing application Dockerfiles, so use the workspace commands for the API and worker.

import type { DocCategory, DocSection } from "../types/docs.types";

export type SidebarCategory = DocCategory;
export type { DocSection };

export const DOC_CATEGORIES: SidebarCategory[] = [
  {
    title: "Getting Started",
    links: [
      { name: "Introduction", id: "introduction" },
      { name: "Quick Installation", id: "installation" },
      { name: "Quickstart Guide", id: "quickstart" },
      { name: "Bring your own database", id: "byodb" },
    ],
  },
  {
    title: "Core Architecture & Security",
    links: [
      { name: "Cryptographic Hashing", id: "hashing-algorithms" },
      { name: "Verify an audit trail", id: "sdk-verify" },
      { name: "Idempotency & Retry Safety", id: "idempotency" },
    ],
  },
  {
    title: "API & Framework Reference",
    links: [
      { name: "Record an event", id: "sdk-ingest" },
      { name: "Framework Integrations", id: "nestjs-integration" },
      { name: "REST Endpoints", id: "rest-api" },
      { name: "Queue processing", id: "performance-benchmarks" },
    ],
  },
];

export const DOC_SECTIONS: DocSection[] = [
  {
    id: "introduction",
    category: "Getting Started",
    title: "Introduction to ProofLog",
    description:
      "Send events from your backend, retrieve a history of changes, and check the links between records. Start here to add ProofLog to a Node.js application.",
    callout: {
      type: "note",
      text: "Keep your API key on the server. Never include it in a browser bundle or a public repository.",
    },
  },
  {
    id: "installation",
    category: "Getting Started",
    title: "Quick Installation",
    description:
      "Install the official ProofLog Node.js SDK using your package manager of choice:",
    codeBlock:
      "$ npm install @prooflog/node\n$ pnpm add @prooflog/node\n$ yarn add @prooflog/node\n$ bun add @prooflog/node",
    codeLanguage: "terminal",
  },
  {
    id: "quickstart",
    category: "Getting Started",
    title: "Quickstart Guide",
    description:
      "Install @prooflog/node on your server. Use a key with write access and your workspace ID to record a sign-in. The hosted API queues the event before it appears in the audit trail.",
    codeBlock: `import { ProofLog } from '@prooflog/node';

// Initialize ProofLog client
const client = new ProofLog({
  apiKey: process.env.PROOFLOG_API_KEY
});

// Ingest an audit event
await client.ingest('org_1234', {
  action: 'user.login',
  actor: { id: 'usr_99', email: 'alice@example.com' },
  metadata: { ip: '192.168.1.1', userAgent: 'Mozilla/5.0' }
});`,
    codeLanguage: "typescript",
    callout: {
      type: "tip",
      text: "Store PROOFLOG_API_KEY securely in your environment variables. Never expose private API keys in client-side code.",
    },
  },
  {
    id: "byodb",
    category: "Getting Started",
    title: "Bring your own database",
    description:
      "For direct writes, install @prooflog/node on your server. Apply the ProofLog database schema from packages/db to a Neon Postgres database and create the workspace row first. Set PROOFLOG_ORG_ID to its ID. The SDK uses your connection to write and verify records without sending them to the hosted API.",
    callout: {
      type: "important",
      text: "Store DATABASE_URL in your server’s secret manager. Limit the database role to the workspace and operations it needs. You manage access, backups and retention.",
    },
    codeBlock: `import { ProofLog } from '@prooflog/node';

const databaseUrl = process.env.DATABASE_URL;
const workspace = process.env.PROOFLOG_ORG_ID;
if (!databaseUrl || !workspace) throw new Error('Missing database configuration');

const client = new ProofLog({ databaseUrl });
await client.ingest(workspace, {
  action: 'user.role.changed',
  actor: { id: 'alex' },
  target: { id: 'sarah' },
  metadata: { from: 'member', to: 'admin' }
});

const report = await client.verify(workspace);`,
    codeLanguage: "typescript",
  },
  {
    id: "hashing-algorithms",
    category: "Core Architecture & Security",
    title: "Cryptographic Hashing Algorithms",
    description:
      "Each entry includes a hash of its contents and the previous entry’s hash. Set hashAlgorithm when sending an event if you need SHA-512.",
    table: {
      headers: ["Algorithm", "Digest size", "SDK option"],
      rows: [
        ["SHA-384", "48 bytes", "sha384 (default)"],
        ["SHA-512", "64 bytes", "sha512"],
      ],
    },
  },
  {
    id: "sdk-verify",
    category: "Core Architecture & Security",
    title: "Verify an audit trail",
    description:
      "Call verify with your workspace ID. ProofLog recalculates the hashes in sequence and checks the links between entries. Investigate the first mismatch it reports.",
    codeBlock: `const verification = await client.verify('org_1234');

if (verification.valid) {
  console.log(\`Entries checked: \${verification.totalEntries}\`);
} else {
  console.error(\`Mismatch at entry #\${verification.tamperedAt}\`);
  console.error(\`Expected: \${verification.expectedHash}, Got: \${verification.actualHash}\`);
}`,
    codeLanguage: "typescript",
    callout: {
      type: "important",
      text: "Verification checks the available entries. Keep the last trusted sequence number and hash separately if you need to detect a rewritten or shortened history.",
    },
  },
  {
    id: "idempotency",
    category: "Core Architecture & Security",
    title: "Idempotency & Retry Safety",
    description:
      "Give each event a unique idempotencyKey. Reuse it when retrying the same event after a timeout. This helps prevent duplicate audit entries. It does not retry or deduplicate the operation in your app.",
    codeBlock: `// Passing a unique UUID or request ID as idempotencyKey
await client.ingest('org_1234', {
  action: 'org.member.removed',
  actor: { id: 'usr_1' },
  idempotencyKey: 'req_88f12-uuid-v4'
});`,
    codeLanguage: "typescript",
  },
  {
    id: "sdk-ingest",
    category: "API & Framework Reference",
    title: "client.ingest(orgId, payload)",
    description:
      "Send an event after your application commits the change. The hosted API queues it for a worker. With a direct database connection, the SDK writes the entry itself.",
    codeBlock: `await client.ingest('org_1234', {
  action: 'billing.invoice.paid',
  actor: { id: 'usr_88' },
  idempotencyKey: 'req_invoice_99a81',
  chainVersion: 1
});`,
    codeLanguage: "typescript",
    table: {
      headers: ["Parameter", "Type", "Required", "Description"],
      rows: [
        [
          "orgId",
          "string",
          "Yes",
          "Unique tenant / organization context identifier",
        ],
        [
          "action",
          "string",
          "Yes",
          "Lowercase words separated by dots, such as auth.mfa.enabled",
        ],
        [
          "actor",
          "Record<string, unknown>",
          "Yes",
          "User or service that performed the action. Include its id.",
        ],
        [
          "idempotencyKey",
          "string",
          "No",
          "Unique request key for safe deduplication retries",
        ],
        [
          "chainVersion",
          "number",
          "No",
          "Explicit ledger block version metadata (default: 1)",
        ],
      ],
    },
  },
  {
    id: "nestjs-integration",
    category: "API & Framework Reference",
    title: "Share a client across request handlers",
    description:
      "In Express or NestJS, create a ProofLog client once on the server. Pass it to the services that save changes. Use the authenticated user or service ID as the actor.",
    codeBlock: `import { ProofLog } from '@prooflog/node';

export const audit = new ProofLog({
  apiKey: process.env.PROOFLOG_API_KEY
});`,
    codeLanguage: "typescript",
  },
  {
    id: "rest-api",
    category: "API & Framework Reference",
    title: "REST API Endpoints Reference",
    description:
      "Send a bearer token. Reads and verification accept a Clerk session for the active workspace or an API key with the required scope. Any supplied organization ID must match the authenticated workspace.",
    table: {
      headers: ["Method", "Endpoint", "Auth Header", "Description"],
      rows: [
        [
          "POST",
          "/v1/ingest",
          "Bearer pl_live_...",
          "Ingest a new audit log event payload",
        ],
        [
          "GET",
          "/v1/verify",
          "Session or logs:verify key",
          "Verify the workspace audit trail",
        ],
        [
          "GET",
          "/v1/entries",
          "Session or logs:read key",
          "Read workspace audit entries",
        ],
      ],
    },
  },
  {
    id: "performance-benchmarks",
    category: "API & Framework Reference",
    title: "When does an event appear in the audit trail?",
    description:
      "The hosted API accepts an event before the worker records it. If an event is missing, check the response status and the worker processing the queue.",
    table: {
      headers: ["Write path", "SDK status", "Meaning"],
      rows: [
        [
          "Hosted API",
          "enqueued",
          "Waiting for the worker to record the event",
        ],
        [
          "Direct database",
          "completed",
          "The SDK returned the sequence number and hash",
        ],
      ],
    },
  },
];

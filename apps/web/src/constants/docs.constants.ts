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
      { name: "Zero-Trust Verification", id: "sdk-verify" },
      { name: "Idempotency & Retry Safety", id: "idempotency" },
    ],
  },
  {
    title: "API & Framework Reference",
    links: [
      { name: "SDK Ingestion & Querying", id: "sdk-ingest" },
      { name: "Framework Integrations", id: "nestjs-integration" },
      { name: "REST Endpoints", id: "rest-api" },
      { name: "Performance & Queue Scale", id: "performance-benchmarks" },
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
      "ProofLog supports dynamic cryptographic hashing primitives. Choose the algorithm that satisfies your compliance mandate:",
    table: {
      headers: ["Algorithm", "Digest Size", "Performance", "Use Case"],
      rows: [
        [
          "SHA-384",
          "384 bits (48 bytes)",
          "High Security (Default)",
          "CNSA 2.0, HIPAA & SOC-2 compliance",
        ],
        [
          "SHA-512",
          "512 bits (64 bytes)",
          "Maximum Security",
          "Financial & Defense grade ledgers",
        ],
      ],
    },
  },
  {
    id: "sdk-verify",
    category: "Core Architecture & Security",
    title: "Zero-Trust Chain Verification",
    description:
      "Performs a complete zero-trust mathematical verification over historical tenant blocks. Recomputes every block hash sequentially from Genesis to present.",
    codeBlock: `const verification = await client.verify('org_1234');

if (verification.valid) {
  console.log(\`Chain intact! Total blocks verified: \${verification.totalEntries}\`);
} else {
  console.error(\`TAMPERING DETECTED at block #\${verification.tamperedAt}\`);
  console.error(\`Expected: \${verification.expectedHash}, Got: \${verification.actualHash}\`);
}`,
    codeLanguage: "typescript",
    callout: {
      type: "important",
      text: "Run client.verify() periodically in background cron jobs to verify database compliance and generate automated audit attestations.",
    },
  },
  {
    id: "idempotency",
    category: "Core Architecture & Security",
    title: "Idempotency & Retry Safety",
    description:
      "Under high-concurrency network failures, API clients may retry HTTP requests. Passing an idempotencyKey ensures duplicate requests return the existing block hash without creating duplicate ledger records.",
    codeBlock: `// Passing a unique UUID or request ID as idempotencyKey
await client.ingest('org_1234', {
  action: 'org.member_removed',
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
      "Appends an immutable audit block to the tenant ledger queue. Computes SHA-384/512 signatures incorporating the previous block's hash signature.",
    codeBlock: `await client.ingest('org_1234', {
  action: 'billing.invoice_paid',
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
          "Dot-delimited action tag (e.g. auth.mfa_enabled)",
        ],
        [
          "actor",
          "Record<string, unknown>",
          "Yes",
          "User or system agent payload metadata",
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
    title: "NestJS & Express Framework Integration",
    description:
      "Integrate ProofLog into NestJS or Express applications using dedicated providers and middleware:",
    codeBlock: `@Module({
  imports: [
    ProofLogModule.forRoot({
      apiKey: process.env.PROOFLOG_API_KEY,
    }),
  ],
})
export class AppModule {}`,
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
    title: "Ultra-Low Latency & High Scale Architecture",
    description:
      "ProofLog decouples event ingestion from database persistence. Client SDK calls execute asynchronously without blocking API responses, offloading event payloads directly to Redis BullMQ worker queues.",
    callout: {
      type: "note",
      text: "Coming Soon: Sub-millisecond queue telemetry metrics, BullMQ worker throughput dashboards, and Prometheus exporter metrics.",
    },
    table: {
      headers: ["Metric", "Target", "Status"],
      rows: [
        ["Ingestion Latency", "< 2ms p99", "Active"],
        ["Queue Throughput", "50,000+ events/sec", "Active"],
        ["Prometheus Metrics", "Real-time exporter", "Coming Soon"],
      ],
    },
  },
];

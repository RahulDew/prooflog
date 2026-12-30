import {
  Zap,
  Cpu,
  Database,
  Shield,
  Key,
  FileText,
  RefreshCw,
} from "lucide-react";

export const LIFECYCLE_CONTENT = {
  title: "How ProofLog builds an audit trail",
  cards: [
    {
      step: "01",
      title: "Capture the action",
      desc: "Alex makes Sarah an admin. Your backend sends the old role, the new role and who made the change.",
      href: "/docs#sdk-ingest",
      icon: Zap,
    },
    {
      step: "02",
      title: "Link the events",
      desc: "ProofLog combines the event with the previous entry’s hash to calculate a new hash.",
      href: "/docs#hashing-algorithms",
      icon: Cpu,
    },
    {
      step: "03",
      title: "Save it once",
      desc: "Each entry gets a sequence number. Reuse the same idempotency key on retries to avoid duplicates.",
      href: "/docs#idempotency",
      icon: Database,
    },
    {
      step: "04",
      title: "Verify the trail",
      desc: "Run the verifier to check the links and find out where a record no longer matches its hash.",
      href: "/docs#sdk-verify",
      icon: Shield,
    },
  ],
};

export const roleChangeExample = `import { ProofLog } from '@prooflog/node';

const log = new ProofLog({
  apiKey: process.env.PROOFLOG_API_KEY
});

await log.ingest('your-org-id', {
  action: 'user.role.changed',
  actor: { id: 'alex' },
  target: { id: 'sarah', type: 'user' },
  metadata: { from: 'member', to: 'admin' }
});`;

export const METRICS_CONTENT = {
  tag: "Performance",
  title: "Built for Ultra-Low Latency & High Scale",
  description:
    "Zero-blocking client SDK execution coupled with high-efficiency BullMQ queue workers.",
  metrics: [
    {
      label: "P99 INGESTION LATENCY",
      value: "4.2ms",
      detail: "Asynchronous queue submission",
    },
    {
      label: "CHAIN VERIFICATION ACCURACY",
      value: "100%",
      detail: "Zero false positive tamper detection",
    },
    {
      label: "THROUGHPUT CAPACITY",
      value: "50,000+",
      detail: "Events per second per worker node",
    },
  ],
};

export const REFERENCE_CONTENT = {
  tag: "API Reference",
  title: "Comprehensive SDK Methods & Types",
  description:
    "Fully typed TypeScript SDK with end-to-end support for custom event structures, client credentials, and verification primitives.",
  tabs: [
    { id: "auth", label: "Authentication", icon: Key },
    { id: "ingest", label: "Log Ingestion", icon: FileText },
    { id: "dedupe", label: "Deduplication", icon: RefreshCw },
    { id: "verify", label: "Cryptographic Verification", icon: Shield },
  ],
};

// Backwards compatibility export
export const LIFECYCLE_CARDS = LIFECYCLE_CONTENT.cards;
export const REFERENCE_TABS = REFERENCE_CONTENT.tabs;

export const VERIFICATION_CONTENT = {
  badge: "Live Verification Engine",
  title: "Cryptographic Chain Verification",
  description:
    "Inspect live tenant audit trails and verify SHA-256/384/512 hash-chain integrity in real time via the ProofLog Verification API or Node.js SDK.",
  pipelineTag: "Cryptographic Verification Pipeline (SHA-256)",
  pipelineBadge: "VERIFICATION ENGINE ACTIVE",
  featureCards: [
    {
      title: "Sequential Hash Linking",
      desc: "Re-computes deterministic SHA digests across historical event payloads."
    },
    {
      title: "Zero-Trust Tamper Alert",
      desc: "Detects modified, reordered, or deleted database rows instantly with zero false positives."
    }
  ],
  sdkSection: {
    tag: "Programmatic Verification",
    title: "Execute Verification via Node.js SDK",
    description:
      "Run zero-trust cryptographic chain validation programmatically in your microservices or background health checks:",
    codeSnippet: `import { ProofLog } from '@prooflog/node';

const client = new ProofLog({ apiKey: process.env.PROOFLOG_API_KEY });

// Execute zero-trust cryptographic chain verification
const result = await client.verify('org_1234');
console.log('Chain Intact:', result.valid);`,
    linkText: "Read Documentation",
    linkUrl: "/docs",
    linkPrompt: "Need documentation on client.verify()?"
  }
};

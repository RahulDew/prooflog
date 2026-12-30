export const VERIFICATION_CONTENT = {
  sdkSection: {
    tag: "Programmatic Verification",
    title: "Verify from your backend",
    description:
      "Use the Node.js SDK to check an organization’s history. Replace the example ID with your own.",
    codeSnippet: `import { ProofLog } from '@prooflog/node';

const client = new ProofLog({ apiKey: process.env.PROOFLOG_API_KEY });

// Execute zero-trust cryptographic chain verification
const result = await client.verify('org_1234');
console.log('Chain Intact:', result.valid);`,
    linkText: "Read Documentation",
    linkUrl: "/docs",
    linkPrompt: "Need documentation on client.verify()?",
  },
};

import type { ReleaseInfo } from "../types/changelog.types";

export type { ReleaseInfo };

export const RELEASES: ReleaseInfo[] = [
  {
    version: "v0.1.2",
    date: "July 5, 2026",
    title: "Hash selection and safer retries",
    type: "patch",
    commitSha: "e8f23a9",
    description:
      "Choose SHA-384 or SHA-512 for new entries. A request ID lets your application retry an event without adding it twice.",
    changes: [
      "SHA-384 and SHA-512 hash chains",
      "Idempotency constraints for log ingestion safety",
      "Detailed chain verification failure diagnostics",
      "Outfit typography integration and custom branding logo",
    ],
  },
  {
    version: "v0.1.1",
    date: "June 29, 2026",
    title: "Faster page loads and React support",
    type: "patch",
    commitSha: "d7e12b8",
    description:
      "Added code-splitting via React.lazy and optimized the Vite build process. The SDK now uses highly optimized cryptographic hashing algorithms internally.",
    changes: [
      "Introduced @prooflog/web core landing page",
      "Code splitting and lazy loading for web client",
      "Removed unnecessary dependencies (clsx, tailwind-merge)",
    ],
  },
  {
    version: "v0.1.0",
    date: "June 25, 2026",
    title: "First Node.js SDK release",
    type: "minor",
    commitSha: "38fbb48",
    description:
      "The very first release of the ProofLog Node.js SDK. Introduces the core primitives for zero-trust immutable audit logging.",
    changes: [
      "log.ingest() for appending secure logs",
      "log.verify() for cryptographic chain validation",
      "log.getEntries() to fetch history",
    ],
  },
];

import { sha384, sha512 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import stringify from "fast-json-stable-stringify";
import type {
  AuditEvent,
  ChainEntry,
  HashAlgorithm,
  VerificationResult,
} from "./types";

/**
 * ProofLog Cryptographic Core Utility
 *
 * This module is responsible for computing and verifying CNSA 2.0-aligned
 * SHA-384 and SHA-512 hash chains to ensure audit log integrity.
 *
 * SHA-256 has been removed; SHA-384 is the default algorithm and SHA-512
 * is selectable per event.
 */

export const SUPPORTED_HASH_ALGORITHMS = ["sha384", "sha512"] as const;
export const DEFAULT_HASH_ALGORITHM: HashAlgorithm = "sha384";

// The starting link for any organization's audit trail (SHA-384 = 96 hex chars).
export const GENESIS_HASH = "0".repeat(96);

// Reused across hashing invocations to avoid performance overhead in loops.
const encoder = new TextEncoder();

/**
 * Resolves a hash algorithm string to a CNSA 2.0-approved SHA-2 hash function.
 * Throws on unsupported or deprecated algorithms (including sha256).
 */
function resolveHashFunction(algorithm?: string): {
  algo: HashAlgorithm;
  hashFn: (message: Uint8Array) => Uint8Array;
} {
  const normalized = (algorithm ?? DEFAULT_HASH_ALGORITHM).toLowerCase();

  if (normalized === "sha384") {
    return { algo: "sha384", hashFn: sha384 };
  }

  if (normalized === "sha512") {
    return { algo: "sha512", hashFn: sha512 };
  }

  throw new Error(
    `Unsupported hash algorithm "${normalized}". Only "sha384" and "sha512" are permitted.`,
  );
}

/**
 * Computes a deterministic hash for a given audit event.
 *
 * Uses stable JSON stringification so different runtime environments or
 * object key orderings produce the exact same byte sequence.
 *
 * @param event The audit log event containing data to hash
 * @param previousHash The hash of the previous log entry (or GENESIS_HASH if first)
 * @returns The hexadecimal hash string (96 chars for SHA-384, 128 for SHA-512)
 */
export function computeHash(event: AuditEvent, previousHash: string): string {
  const { algo, hashFn } = resolveHashFunction(event.hashAlgorithm);
  const version = event.chainVersion ?? 1;
  const payloadObj: Record<string, unknown> = {
    organisationId: event.organisationId,
    sequence: event.sequence,
    action: event.action,
    actor: event.actor,
    target: event.target ?? null,
    metadata: event.metadata ?? null,
    createdAt: event.createdAt,
    previousHash,
  };

  // For version 2 and above, bind configuration parameters to the payload
  if (version >= 2) {
    payloadObj.chainVersion = version;
    payloadObj.hashAlgorithm = algo;
  }

  const payload = stringify(payloadObj);
  return bytesToHex(hashFn(encoder.encode(payload)));
}

/**
 * Mathematically verifies an entire chain of audit log entries.
 *
 * It sorts the logs by sequence number, then checks:
 * 1. That each log's `previousHash` matches the actual hash of the previous log.
 * 2. That each log's current hash matches a recomputed hash of its contents.
 *
 * @param entries The array of chained audit logs to verify
 * @returns A VerificationResult object stating validity, entry count, and error details if broken
 */
export function verifyChain(entries: ChainEntry[]): VerificationResult {
  if (entries.length === 0) {
    return { valid: true, totalEntries: 0 };
  }

  const sorted = [...entries].sort((a, b) => a.sequence - b.sequence);

  for (let i = 0; i < sorted.length; i++) {
    const entry = sorted[i];
    const expectedPreviousHash = i === 0 ? GENESIS_HASH : sorted[i - 1].hash;

    if (entry.previousHash !== expectedPreviousHash) {
      return {
        valid: false,
        totalEntries: entries.length,
        tamperedAt: entry.sequence,
        reason: `Chain broken at sequence ${entry.sequence}`,
        expectedHash: expectedPreviousHash,
        actualHash: entry.previousHash,
        failedTimestamp: entry.createdAt,
      };
    }

    const recomputed = computeHash(entry, entry.previousHash);

    if (recomputed !== entry.hash) {
      return {
        valid: false,
        totalEntries: entries.length,
        tamperedAt: entry.sequence,
        reason: `Hash mismatch at sequence ${entry.sequence} — data tampered`,
        expectedHash: recomputed,
        actualHash: entry.hash,
        failedTimestamp: entry.createdAt,
      };
    }
  }

  return { valid: true, totalEntries: entries.length };
}

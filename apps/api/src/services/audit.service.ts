import { eq, asc, and, gt } from "drizzle-orm";
import { auditLogs } from "@prooflog/db";
import { GENESIS_HASH, computeHash } from "@prooflog/crypto";
import type { DbClient } from "../connections/db";
import type { IngestRequest } from "../schemas/ingest.schema";
import { getChainTip, buildHash } from "./hash.service";

export class LedgerBusyError extends Error {}
export class IdempotencyConflictError extends Error {}

export async function ingestEvent(
  db: DbClient,
  organisationId: string,
  body: IngestRequest,
  apiKeyId: string,
) {
  const event = {
    organisationId,
    action: body.action,
    actor: body.actor,
    target: body.target ?? null,
    metadata: body.metadata ?? null,
    chainVersion: body.chainVersion ?? 1,
    hashAlgorithm: body.hashAlgorithm ?? "sha384",
  };

  // The unique workspace/sequence constraint arbitrates competing appends.
  // Never retry an ambiguous database failure as if it were a sequence race.
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise(resolve => setTimeout(resolve, Math.random()*10*2**attempt));
    if (body.idempotencyKey) {
      const [existing] = await db.select({
        sequence: auditLogs.sequence,
        hash: auditLogs.hash,
        previousHash: auditLogs.previousHash,
        createdAt: auditLogs.createdAt,
      }).from(auditLogs).where(and(
        eq(auditLogs.organisationId, organisationId),
        eq(auditLogs.idempotencyKey, body.idempotencyKey),
      )).limit(1);
      if (existing) {
        const replayHash = buildHash({
          ...event,
          sequence: existing.sequence,
          previousHash: existing.previousHash,
          createdAt: existing.createdAt.toISOString(),
        });
        if (replayHash !== existing.hash) throw new IdempotencyConflictError();
        return { sequence: existing.sequence, hash: existing.hash };
      }
    }
    const tip = await getChainTip(db, organisationId);
    const sequence = tip.sequence + 1;
    const previousHash = tip.previousHash;
    const createdAt = new Date();
    const hash = buildHash({
      ...event, sequence, previousHash, createdAt: createdAt.toISOString(),
    });
    const [inserted] = await db.insert(auditLogs).values({
      ...event, sequence, hash, previousHash, createdAt, apiKeyId,
      idempotencyKey: body.idempotencyKey ?? null,
    }).onConflictDoNothing({target:[auditLogs.organisationId,auditLogs.sequence]}).returning({
      sequence: auditLogs.sequence, hash: auditLogs.hash,
    }).catch((error: unknown) => {
      const cause = (error as { cause?: unknown })?.cause ?? error;
      const pg = cause as {code?:string; constraint?:string};
      if (body.idempotencyKey && pg?.code === "23505" && pg.constraint === "audit_logs_org_idempotency_idx") return [];
      throw error;
    });
    if (inserted) return inserted;

  }
  throw new LedgerBusyError();
}

export async function verifyOrgChain(db: DbClient, organisationId: string) {
  const batchSize = 1000;
  let hasMore = true;
  let currentSequence = 0;
  let totalEntries = 0;
  let expectedPreviousHash = GENESIS_HASH;

  while (hasMore) {
    // Process chain verification in chunked batches to protect memory allocation bounds.
    const batch = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.organisationId, organisationId),
          gt(auditLogs.sequence, currentSequence)
        )
      )
      .orderBy(asc(auditLogs.sequence))
      .limit(batchSize);

    if (batch.length === 0) {
      hasMore = false;
      break;
    }

    for (const entry of batch) {
      if (entry.previousHash !== expectedPreviousHash) {
        return {
          valid: false,
          totalEntries,
          tamperedAt: entry.sequence,
          reason: `Chain broken at sequence ${entry.sequence}`,
          expectedHash: expectedPreviousHash,
          actualHash: entry.previousHash,
          failedTimestamp: entry.createdAt.toISOString(),
        };
      }

      const recomputed = computeHash({
        organisationId: entry.organisationId,
        sequence: entry.sequence,
        action: entry.action,
        actor: entry.actor,
        target: entry.target,
        metadata: entry.metadata,
        createdAt: entry.createdAt.toISOString(),
        chainVersion: entry.chainVersion,
        hashAlgorithm: entry.hashAlgorithm,
      }, entry.previousHash);

      if (recomputed !== entry.hash) {
        return {
          valid: false,
          totalEntries,
          tamperedAt: entry.sequence,
          reason: `Hash mismatch at sequence ${entry.sequence} — data tampered`,
          expectedHash: recomputed,
          actualHash: entry.hash,
          failedTimestamp: entry.createdAt.toISOString(),
        };
      }

      expectedPreviousHash = entry.hash;
      currentSequence = entry.sequence;
      totalEntries++;
    }
  }

  return { valid: true, totalEntries, tipHash: totalEntries ? expectedPreviousHash : undefined };
}

import { Inject, Injectable } from '@nestjs/common';
import { DrizzleConnection } from '../database/database.provider';
import { eq, desc, and } from 'drizzle-orm';
import { auditLogs } from '@prooflog/db';
import { computeHash, GENESIS_HASH } from '@prooflog/crypto';

@Injectable()
export class LedgerService {
  constructor(
    @Inject(DrizzleConnection) private readonly db: DrizzleConnection,
  ) {}

  /**
   * Appends an audit log entry cryptographically.
   * Handles duplicate detection and automatic concurrency retries under database conflicts.
   */
  async appendLog(
    organisationId: string,
    body: any,
    apiKeyId?: string,
  ): Promise<{ sequence: number; hash: string }> {
    // 2. Core ledger sequencing execution with concurrency retry loop
    const maxRetries = 3;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // 1. Double check idempotency key in DB
        if (body.idempotencyKey) {
          const existing = await this.db
            .select({ sequence: auditLogs.sequence, hash: auditLogs.hash })
            .from(auditLogs)
            .where(
              and(
                eq(auditLogs.organisationId, organisationId),
                eq(auditLogs.idempotencyKey, body.idempotencyKey),
              ),
            )
            .limit(1);

          if (existing.length > 0) {
            return { sequence: existing[0].sequence, hash: existing[0].hash };
          }
        }

        const lastEntry = await this.db
          .select({ sequence: auditLogs.sequence, hash: auditLogs.hash })
          .from(auditLogs)
          .where(eq(auditLogs.organisationId, organisationId))
          .orderBy(desc(auditLogs.sequence))
          .limit(1);

        const previousHash = lastEntry.length
          ? lastEntry[0].hash
          : GENESIS_HASH;
        const sequence = lastEntry.length ? lastEntry[0].sequence + 1 : 1;
        const createdAt = new Date().toISOString();
        const chainVersion = body.chainVersion ?? 1;
        const hashAlgorithm = body.hashAlgorithm ?? 'sha384';

        // Cryptographically hash the block
        const hash = computeHash(
          {
            organisationId,
            sequence,
            action: body.action,
            actor: body.actor,
            target: body.target ?? null,
            metadata: body.metadata ?? null,
            createdAt,
            chainVersion,
            hashAlgorithm,
          },
          previousHash,
        );

        // Store ledger block row
        await this.db.insert(auditLogs).values({
          organisationId,
          sequence,
          action: body.action,
          actor: body.actor,
          target: body.target ?? null,
          metadata: body.metadata ?? null,
          hash,
          previousHash,
          idempotencyKey: body.idempotencyKey ?? null,
          apiKeyId: apiKeyId ?? null,
          chainVersion,
          hashAlgorithm,
          createdAt: new Date(createdAt),
        });

        return { sequence, hash };
      } catch (error: any) {
        // Handle postgres unique constraint (concurrency check)
        const isUniqueViolation =
          error.cause?.code === '23505' ||
          error.code === '23505' ||
          error.message?.includes('23505') ||
          error.message?.includes('unique constraint');

        if (isUniqueViolation) {
          if (attempt === maxRetries - 1) {
            throw new Error(
              'Failed to process audit log due to high concurrency lock conflicts.',
            );
          }

          continue;
        }

        throw error;
      }
    }
    throw new Error('Unreachable');
  }
}

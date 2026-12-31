import type { Context } from "hono";
import { and, eq } from "drizzle-orm";
import { auditLogs } from "@prooflog/db";
import { ingestEvent, IdempotencyConflictError, LedgerBusyError } from "../services/audit.service";
import { Queue } from "bullmq";
import type { AppEnv } from "../config/env";
import type {
  IngestRequest,
  BatchIngestRequest,
} from "../schemas/ingest.schema";
import { logEvent } from "../log-event";
import { getDb } from "../connections/db";
import { HttpStatus } from "../config/http-status";

type IngestContext = Context<AppEnv, "/", { out: { json: IngestRequest } }>;
type BatchIngestContext = Context<
  AppEnv,
  "/",
  { out: { json: BatchIngestRequest } }
>;

// Module-level cache to keep the Redis connection alive between requests
let auditLogQueue: Queue | null = null;

function getQueue(redisUrl: string) {
  if (!auditLogQueue) {
    auditLogQueue = new Queue("audit-logs", {
      connection: {
        url: redisUrl,
      },
    });
  }

  return auditLogQueue;
}

export async function ingestHandler(context: IngestContext) {
  const db = getDb(context.env.DATABASE_URL);
  const organisationId = context.var.organisationId;
  const apiKeyId = context.var.apiKeyId;

  if (!organisationId) {
    return context.json(
      { success: false, error: "Unauthorized: Missing organization ID" },
      HttpStatus.UNAUTHORIZED,
    );
  }

  const body = context.req.valid("json");

  if (context.env.ENABLE_DIRECT_INGESTION === "true") {
    if (!apiKeyId) return context.json({ success: false, error: "Missing API key" }, 401);
    const started = Date.now();
    try {
      const record = await ingestEvent(db, organisationId, body, apiKeyId);
      const durationMs = Date.now() - started;
      if (durationMs >= 1000) {
        logEvent(context, "INGEST", "The direct write took at least one second.", {
          sequence: record.sequence, durationMs, status: 200,
        }, "warn");
      }
      return context.json({
        success: true,
        data: { received: true, status: "completed", idempotencyKey: body.idempotencyKey ?? null, ...record },
      }, 200);
    } catch (error) {
      const durationMs = Date.now() - started;
      if (error instanceof IdempotencyConflictError) {
        logEvent(context, "INGEST", "A retry used a different event for the same idempotency key.", { status: 409, durationMs }, "warn");
        return context.json({ success: false, error: "Idempotency key already used for a different event" }, 409);
      }
      if (error instanceof LedgerBusyError) {
        logEvent(context, "INGEST", "The ledger exhausted its write retries.", { status: 503, durationMs }, "warn");
        return context.json({ success: false, error: "Ledger busy. Retry with the same idempotency key." }, 503);
      }
      throw error;
    }
  }

  // 1. Double check idempotency in DB before enqueuing to prevent duplicates.
  if (body.idempotencyKey) {
    const existing = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.organisationId, organisationId),
          eq(auditLogs.idempotencyKey, body.idempotencyKey),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      return context.json(
        {
          success: true,
          data: {
            received: true,
            status: "completed",
            sequence: existing[0].sequence,
            hash: existing[0].hash,
          },
        },
        HttpStatus.ACCEPTED,
      );
    }
  }

  // 2. Enqueue the ingestion job into BullMQ
  const redisUrl = context.env.REDIS_URL;
  if (!redisUrl) return context.json({ success: false, error: "Queue unavailable" }, 503);

  try {
    const queue = getQueue(redisUrl);

    // Set the jobId to the idempotencyKey if provided to use BullMQ's built-in deduplication
    await queue.add(
      "ingest",
      { organisationId, apiKeyId, body },
      {
        jobId: body.idempotencyKey ?? undefined,
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    return context.json(
      {
        success: true,
        data: {
          received: true,
          status: "enqueued",
          idempotencyKey: body.idempotencyKey ?? null,
        },
      },
      HttpStatus.ACCEPTED,
    );
  } catch (error: any) {
    console.error("Queue ingestion failed:", error);
    return context.json(
      {
        success: false,
        error: "Failed to queue audit log event for ingestion.",
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export async function batchIngestHandler(context: BatchIngestContext) {
  const db = getDb(context.env.DATABASE_URL);
  const organisationId = context.var.organisationId;
  const apiKeyId = context.var.apiKeyId;

  if (!organisationId) {
    return context.json(
      { success: false, error: "Unauthorized: Missing organization ID" },
      HttpStatus.UNAUTHORIZED,
    );
  }

  if (context.env.ENABLE_DIRECT_INGESTION === "true") {
    return context.json({ success: false, error: "Batch ingestion is disabled in direct mode. Send single events." }, 422);
  }
  if (!context.env.REDIS_URL) return context.json({ success: false, error: "Queue unavailable" }, 503);
  const { events } = context.req.valid("json");
  const queue = getQueue(context.env.REDIS_URL);

  let enqueuedCount = 0;
  let duplicatesSkipped = 0;

  const queueJobs = [];

  for (const body of events) {
    if (body.idempotencyKey) {
      const existing = await db
        .select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.organisationId, organisationId),
            eq(auditLogs.idempotencyKey, body.idempotencyKey),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        duplicatesSkipped += 1;
        continue;
      }
    }

    queueJobs.push({
      name: "ingest",
      data: { organisationId, apiKeyId, body },
      opts: {
        jobId: body.idempotencyKey ?? undefined,
        removeOnComplete: true,
        removeOnFail: false,
      },
    });
    enqueuedCount += 1;
  }

  if (queueJobs.length > 0) {
    await Promise.all(
      queueJobs.map((job) => queue.add(job.name, job.data, job.opts)),
    );
  }

  return context.json(
    {
      success: true,
      data: {
        status: "enqueued",
        totalReceived: events.length,
        enqueuedCount,
        duplicatesSkipped,
      },
    },
    HttpStatus.ACCEPTED,
  );
}

import { auditJob, withAuditQueue } from "../connections/queue";
import type { Context } from "hono";
import { and, eq } from "drizzle-orm";
import { auditLogs } from "@prooflog/db";
import { Queue } from "bullmq";
import type { AppEnv } from "../config/env";
import type {
  IngestRequest,
  BatchIngestRequest,
} from "../schemas/ingest.schema";
import { getDb } from "../connections/db";
import { HttpStatus } from "../config/http-status";

type IngestContext = Context<AppEnv, "/", { out: { json: IngestRequest } }>;
type BatchIngestContext = Context<
  AppEnv,
  "/",
  { out: { json: BatchIngestRequest } }
>;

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

  try {
    const job = auditJob(organisationId, apiKeyId, body);
    await withAuditQueue(redisUrl, (queue) => queue.add(job.name, job.data, job.opts));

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
  } catch {
    return context.json(
      {
        success: false,
        error: "Failed to queue audit log event for ingestion.",
      },
      HttpStatus.SERVICE_UNAVAILABLE,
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

  const { events } = context.req.valid("json");

  let enqueuedCount = 0;
  let duplicatesSkipped = 0;

  const queueJobs: Parameters<Queue["addBulk"]>[0] = [];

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

    queueJobs.push(auditJob(organisationId, apiKeyId, body));
    enqueuedCount += 1;
  }

  if (queueJobs.length > 0) {
    try {
      await withAuditQueue(context.env.REDIS_URL, (queue) => queue.addBulk(queueJobs));
    } catch {
      return context.json({ success: false, error: "Batch delivery unconfirmed." }, 503);
    }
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

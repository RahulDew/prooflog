import { auditJob, withAuditQueue } from "../connections/queue";
import type { Context } from "hono";
import { and, eq, inArray } from "drizzle-orm";
import { auditLogs } from "@prooflog/db";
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
    const job = await auditJob(organisationId, apiKeyId, body);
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
    logEvent(context, "QUEUE", "Redis did not confirm the audit job.", { status: 503, count: 1 }, "error");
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

  const keys = [...new Set(events.flatMap(event => event.idempotencyKey ? [event.idempotencyKey] : []))];
  const existing = keys.length
    ? await db.select({ key: auditLogs.idempotencyKey }).from(auditLogs)
        .where(and(eq(auditLogs.organisationId, organisationId), inArray(auditLogs.idempotencyKey, keys)))
        .limit(keys.length)
    : [];
  const seen = new Set(existing.map(row => row.key));
  const queueJobs: Parameters<Queue["addBulk"]>[0] = [];
  for (const body of events) {
    if (body.idempotencyKey) {
      if (seen.has(body.idempotencyKey)) continue;
      seen.add(body.idempotencyKey);
    }
    queueJobs.push(await auditJob(organisationId, apiKeyId, body));
  }

  if (queueJobs.length > 0) {
    try {
      await withAuditQueue(context.env.REDIS_URL, (queue) => queue.addBulk(queueJobs));
    } catch {
      logEvent(context, "QUEUE", "Redis did not confirm the audit batch.", { status: 503, count: queueJobs.length }, "error");
      return context.json({ success: false, error: "Batch delivery unconfirmed." }, 503);
    }
  }

  return context.json(
    {
      success: true,
      data: {
        status: "enqueued",
        totalReceived: events.length,
        submittedCount: queueJobs.length,
        duplicatesSkipped: events.length - queueJobs.length,
      },
    },
    HttpStatus.ACCEPTED,
  );
}

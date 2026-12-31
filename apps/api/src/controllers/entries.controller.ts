import type { Context } from "hono";
import { and, eq, gt, lt, asc, desc, sql } from "drizzle-orm";
import { auditLogs } from "@prooflog/db";
import type { AppEnv } from "../config/env";
import { getDb } from "../connections/db";
import { HttpStatus } from "../config/http-status";

export async function getEntriesHandler(context: Context<AppEnv>) {
  const db = getDb(context.env.DATABASE_URL);
  const organisationId = context.var.organisationId;

  if (!organisationId) {
    return context.json(
      { success: false, error: "Unauthorized: Missing organization ID" },
      HttpStatus.UNAUTHORIZED,
    );
  }

  const query = context.req.query();
  const limit = Number(query.limit ?? 50);
  const cursor = query.cursor === undefined ? undefined : Number(query.cursor);
  const q = query.q?.trim();
  const category = query.category;
  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    (cursor !== undefined && (!Number.isSafeInteger(cursor) || cursor < 0)) ||
    (q && q.length > 160) ||
    (category && category.length > 256)
  ) {
    return context.json(
      { success: false, error: "Invalid audit log filters" },
      400,
    );
  }
  const limitCount = Math.min(limit, 100);
  const order = query.order === "asc" ? "asc" : "desc";
  const orderDirection = order === "asc" ? asc : desc;

  let cursorCondition = undefined;
  if (cursor !== undefined) {
    cursorCondition =
      order === "asc"
        ? gt(auditLogs.sequence, cursor)
        : lt(auditLogs.sequence, cursor);
  }

  const workspace = eq(auditLogs.organisationId, organisationId);
  const eventType = sql`split_part(${auditLogs.action}, '.', 1)`;
  const search =
    q && /^#\d+$/.test(q)
      ? Number.isSafeInteger(Number(q.slice(1)))
        ? eq(auditLogs.sequence, Number(q.slice(1)))
        : sql`false`
      : q
        ? sql`strpos(lower(concat_ws(' ', ${auditLogs.action}, ${auditLogs.actor}->>'id',
        ${auditLogs.actor}->>'email', ${auditLogs.target}->>'id', ${auditLogs.sequence},
        ${auditLogs.apiKeyId})), lower(${q}::text)) > 0`
        : undefined;
  const conditions = and(
    workspace,
    cursorCondition,
    search,
    category ? sql`${eventType} = ${category}` : undefined,
  );

  const results = await db
    .select({
      sequence: auditLogs.sequence,
      chainVersion: auditLogs.chainVersion,
      hashAlgorithm: auditLogs.hashAlgorithm,
      action: auditLogs.action,
      actor: auditLogs.actor,
      target: auditLogs.target,
      metadata: auditLogs.metadata,
      hash: auditLogs.hash,
      previousHash: auditLogs.previousHash,
      apiKeyId: auditLogs.apiKeyId,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(conditions)
    .orderBy(orderDirection(auditLogs.sequence))
    .limit(limitCount + 1);

  // Workspace totals are independent of the page and filters. Skip on live polls.
  const [summary] =
    query.summary === "1"
      ? await db
          .select({
            total: sql<number>`count(*)`.mapWith(Number),
            last24h:
              sql<number>`count(*) filter (where ${auditLogs.createdAt} >=
          (now() at time zone 'UTC') - interval '24 hours')`.mapWith(Number),
            actors:
              sql<number>`count(distinct ${auditLogs.actor}->>'id')`.mapWith(
                Number,
              ),
            categories: sql<
              string[]
            >`coalesce(array_agg(distinct ${eventType} order by ${eventType}), ARRAY[]::text[])`,
          })
          .from(auditLogs)
          .where(workspace)
      : [];

  const hasMore = results.length > limitCount;
  const data = hasMore ? results.slice(0, limitCount) : results;

  return context.json({
    success: true,
    data: {
      data,
      hasMore,
      summary,
    },
  });
}

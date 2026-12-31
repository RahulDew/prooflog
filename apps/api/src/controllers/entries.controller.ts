import type { Context } from "hono";
import { and, eq, gt, lt, asc, desc, sql } from "drizzle-orm";
import { auditLogs } from "@prooflog/db";
import type { AppEnv } from "../config/env";
import { getDb } from "../connections/db";
import { HttpStatus } from "../config/http-status";

type Summary = {
  total: number;
  last24h: number;
  actors: number;
  categories: string[];
};
const summaries = new Map<string, { expires: number; value: Summary }>();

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
        ? sql`lower(action || ' ' || coalesce(actor->>'id','') || ' ' || coalesce(actor->>'email','') || ' ' || coalesce(target->>'id','') || ' ' || sequence::text || ' ' || coalesce(api_key_id,'')) like lower(${"%" + q.replace(/[\\%_]/g, "\\$&") + "%"}::text)`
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
  let summary: Summary | undefined;
  if (query.summary === "1") {
    const cached = summaries.get(organisationId);
    if (cached && cached.expires > Date.now()) summary = cached.value;
    else {
      [summary] = await db
        .select({
          total: sql<number>`count(*)`.mapWith(Number),
          last24h: sql<number>`count(*) filter (where ${auditLogs.createdAt} >=
          (now() at time zone 'UTC') - interval '24 hours')`.mapWith(Number),
          actors:
            sql<number>`count(distinct ${auditLogs.actor}->>'id')`.mapWith(
              Number,
            ),
          categories: sql<
            string[]
          >`(coalesce(array_agg(distinct ${eventType} order by ${eventType}), ARRAY[]::text[]))[1:100]`,
        })
        .from(auditLogs)
        .where(workspace);
      if (summary) {
        if (summaries.size >= 256)
          summaries.delete(summaries.keys().next().value!);
        summaries.set(organisationId, {
          expires: Date.now() + 15000,
          value: summary,
        });
      }
    }
  }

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

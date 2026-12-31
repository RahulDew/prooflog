import { withAuditQueue } from "../connections/queue";
import type { Context } from "hono";
import type { AppEnv } from "../config/env";
import { getDb } from "../connections/db";
import { sql } from "drizzle-orm";

async function probeDependencies(context: Context<AppEnv>) {
  let dbStatus = "up";
  let redisStatus = "up";
  let errorMsg: string | undefined = undefined;

  // 1. Probe the Postgres database using a lightweight SELECT 1 query
  try {
    const db = getDb(context.env.DATABASE_URL);
    await db.execute(sql`SELECT 1`);
  } catch (err: unknown) {
    dbStatus = "down";
    const msg = err instanceof Error ? err.message : String(err);
    errorMsg = `Database connection failed: ${msg}`;
  }

  // 2. Probe Redis configuration availability
  if (!context.env.REDIS_URL) {
    redisStatus = "down";
    const msg = "REDIS_URL is not configured in the environment";
    errorMsg = errorMsg ? `${errorMsg}; ${msg}` : msg;
  } else if (redisStatus === "up") {
    try {
      await withAuditQueue(context.env.REDIS_URL, (queue) => queue.getWaitingCount());
    } catch {
      redisStatus = "down";
      errorMsg = "Redis connection failed";
    }
  }

  return {
    isHealthy: dbStatus === "up" && redisStatus === "up",
    dbStatus,
    redisStatus,
    errorMsg,
  };
}

export async function healthHandler(context: Context<AppEnv>) {
  const { isHealthy, dbStatus, redisStatus, errorMsg } = await probeDependencies(context);

  return context.json(
    {
      success: isHealthy,
      data: {
        status: isHealthy ? "ok" : "degraded",
        service: "prooflog-api",
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        details: {
          database: dbStatus,
          redis: redisStatus,
        },
      },
      ...(errorMsg ? { error: errorMsg } : {}),
    },
    isHealthy ? 200 : 503,
  );
}

export async function readyHandler(context: Context<AppEnv>) {
  const { isHealthy, dbStatus, redisStatus, errorMsg } = await probeDependencies(context);

  return context.json(
    {
      success: isHealthy,
      data: {
        ready: isHealthy,
        timestamp: new Date().toISOString(),
        details: {
          database: dbStatus,
          redis: redisStatus,
        },
      },
      ...(errorMsg ? { error: errorMsg } : {}),
    },
    isHealthy ? 200 : 503,
  );
}

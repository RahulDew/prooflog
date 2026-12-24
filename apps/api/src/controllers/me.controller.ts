import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { organisations } from "@prooflog/db";
import type { AppEnv } from "../config/env";
import { getDb } from "../connections/db";
import { HttpStatus } from "../config/http-status";

/**
 * Returns the authenticated Clerk user and their active ProofLog organisation.
 */
export async function getMeHandler(context: Context<AppEnv>) {
  const organisationId = context.var.organisationId;
  const clerkUserId = context.var.clerkUserId;

  if (!organisationId || !clerkUserId) {
    return context.json(
      { success: false, error: "Unauthorized" },
      HttpStatus.UNAUTHORIZED,
    );
  }

  const db = getDb(context.env.DATABASE_URL);
  const rows = await db
    .select({
      id: organisations.id,
      clerkOrgId: organisations.clerkOrgId,
      name: organisations.name,
      slug: organisations.slug,
      plan: organisations.plan,
      dbMode: organisations.dbMode,
      createdAt: organisations.createdAt,
    })
    .from(organisations)
    .where(eq(organisations.id, organisationId))
    .limit(1);

  if (rows.length === 0) {
    return context.json(
      { success: false, error: "Organisation not found" },
      HttpStatus.NOT_FOUND,
    );
  }

  return context.json({
    success: true,
    data: {
      clerkUserId,
      clerkOrgId: context.var.clerkOrgId ?? null,
      role: context.var.clerkOrgRole ?? null,
      organisation: rows[0],
    },
  });
}

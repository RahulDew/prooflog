import { logEvent } from "../log-event";
import type { Context } from "hono";
import { and, desc, eq, sql } from "drizzle-orm";
import { apiKeys } from "@prooflog/db";
import { ApiKeyStatus } from "@prooflog/enums";
import type { AppEnv } from "../config/env";
import { getDb } from "../connections/db";
import { HttpStatus } from "../config/http-status";
import { generateApiKey } from "../services/clerk.service";
import type {
  ApiKeyIdParam,
  CreateApiKeyRequest,
} from "../schemas/api-keys.schema";

type CreateKeyContext = Context<
  AppEnv,
  "/",
  { out: { json: CreateApiKeyRequest } }
>;

type RevokeKeyContext = Context<
  AppEnv,
  "/:id",
  { out: { param: ApiKeyIdParam } }
>;

/**
 * Lists all API keys belonging to the authenticated organisation.
 * Never returns `hashedKey`.
 */
export async function listApiKeysHandler(context: Context<AppEnv>) {
  const organisationId = context.var.organisationId;
  if (!organisationId) {
    return context.json(
      { success: false, error: "Unauthorized" },
      HttpStatus.UNAUTHORIZED,
    );
  }

  const db = getDb(context.env.DATABASE_URL);
  const rows = await db
    .select({
      id: apiKeys.id,
      name: apiKeys.name,
      prefix: apiKeys.prefix,
      scopes: apiKeys.scopes,
      status: apiKeys.status,
      createdByUserId: apiKeys.createdByUserId,
      revokedAt: apiKeys.revokedAt,
      expiresAt: apiKeys.expiresAt,
      createdAt: apiKeys.createdAt,
      updatedAt: apiKeys.updatedAt,
    })
    .from(apiKeys)
    .where(eq(apiKeys.organisationId, organisationId))
    .orderBy(desc(apiKeys.createdAt));

  return context.json({
    success: true,
    data: {
      keys: rows,
    },
  });
}

/**
 * Creates a new scoped API key for the authenticated organisation.
 * The plaintext `key` is returned once and only its SHA-384 hash is persisted.
 */
export async function createApiKeyHandler(context: CreateKeyContext) {
  const organisationId = context.var.organisationId;
  const clerkUserId = context.var.clerkUserId;
  if (!organisationId || !clerkUserId) {
    return context.json(
      { success: false, error: "Unauthorized" },
      HttpStatus.UNAUTHORIZED,
    );
  }

  const body = context.req.valid("json");
  const { rawKey, prefix, hashedKey } = await generateApiKey("pl_live_");
  const db = getDb(context.env.DATABASE_URL);

  const inserted = await db
    .insert(apiKeys)
    .values({
      organisationId,
      id: body.operationId,
      name: body.name,
      prefix,
      hashedKey,
      scopes: body.scopes,
      status: ApiKeyStatus.ACTIVE,
      createdByUserId: clerkUserId,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
    })
    .returning({
      id: apiKeys.id,
      name: apiKeys.name,
      prefix: apiKeys.prefix,
      scopes: apiKeys.scopes,
      status: apiKeys.status,
      createdByUserId: apiKeys.createdByUserId,
      expiresAt: apiKeys.expiresAt,
      createdAt: apiKeys.createdAt,
      updatedAt: apiKeys.updatedAt,
    });

  logEvent(context, "KEYS", "The workspace issued an API key.", {
    keyId: inserted[0].id,
    scopeCount: body.scopes.length,
    status: 201,
  });
  return context.json(
    {
      success: true,
      data: {
        key: rawKey,
        apiKey: inserted[0],
      },
    },
    HttpStatus.CREATED,
  );
}

/**
 * Revokes an API key scoped to the authenticated organisation.
 */
export async function revokeApiKeyHandler(context: RevokeKeyContext) {
  const organisationId = context.var.organisationId;
  if (!organisationId) {
    return context.json(
      { success: false, error: "Unauthorized" },
      HttpStatus.UNAUTHORIZED,
    );
  }

  const { id } = context.req.valid("param");
  const db = getDb(context.env.DATABASE_URL);
  const now = new Date();

  const updated = await db
    .update(apiKeys)
    .set({
      status: ApiKeyStatus.REVOKED,
      revokedAt: sql`coalesce(${apiKeys.revokedAt}, now())`,
      updatedAt: now,
    })
    .where(and(eq(apiKeys.id, id), eq(apiKeys.organisationId, organisationId)))
    .returning({
      id: apiKeys.id,
      name: apiKeys.name,
      prefix: apiKeys.prefix,
      scopes: apiKeys.scopes,
      status: apiKeys.status,
      revokedAt: apiKeys.revokedAt,
      expiresAt: apiKeys.expiresAt,
      createdAt: apiKeys.createdAt,
      updatedAt: apiKeys.updatedAt,
    });

  if (updated.length === 0) {
    logEvent(context, "KEYS", "The workspace could not find the key to revoke.", { status: 404 }, "warn");
    return context.json(
      { success: false, error: "API key not found" },
      HttpStatus.NOT_FOUND,
    );
  }

  logEvent(context, "KEYS", "The workspace revoked an API key.", {
    keyId: updated[0].id,
    status: 200,
  });
  return context.json({
    success: true,
    data: {
      apiKey: updated[0],
    },
  });
}

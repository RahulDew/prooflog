import { verifyToken } from "@clerk/backend";
import { eq } from "drizzle-orm";
import { organisations } from "@prooflog/db";
import type { Bindings } from "../config/env";
import type { DbClient } from "../connections/db";

export interface VerifiedClerkSession {
  clerkUserId: string;
  clerkOrgId?: string;
  clerkOrgRole?: string;
  clerkOrgSlug?: string;
  workspaceKey: string;
  workspaceName: string;
}

/**
 * Computes a SHA-256 hex digest using the Web Crypto API (Cloudflare Workers compatible).
 */
export async function hashApiKey(rawKey: string): Promise<string> {
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(rawKey),
  );
  return Array.from(new Uint8Array(hashBuffer), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

/**
 * Generates a cryptographically secure API key and its SHA-256 hash.
 * Plaintext `rawKey` must only be returned once at creation time.
 */
export async function generateApiKey(prefix = "pl_live_") {
  const randomBytes = new Uint8Array(24);
  crypto.getRandomValues(randomBytes);
  const secretPart = Array.from(randomBytes, (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const rawKey = `${prefix}${secretPart}`;
  const hashedKey = await hashApiKey(rawKey);
  const displayPrefix = `${prefix}${secretPart.slice(0, 6)}...`;

  return { rawKey, prefix: displayPrefix, hashedKey };
}

/**
 * Verifies a Clerk session JWT using @clerk/backend.
 * Supports networkless verification via CLERK_JWT_KEY (recommended on Cloudflare Workers)
 * and standard verification via CLERK_SECRET_KEY.
 */
export async function verifyClerkSessionToken(
  token: string,
  env: Pick<Bindings, "CLERK_SECRET_KEY" | "CLERK_JWT_KEY" | "ALLOWED_ORIGINS">,
): Promise<VerifiedClerkSession> {
  const authorizedParties = env.ALLOWED_ORIGINS
    ? env.ALLOWED_ORIGINS.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    : undefined;

  const payload = await verifyToken(token, {
    secretKey: env.CLERK_SECRET_KEY,
    jwtKey: env.CLERK_JWT_KEY,
    authorizedParties:
      authorizedParties && authorizedParties.length > 0
        ? authorizedParties
        : undefined,
  });

  if (!payload.sub) {
    throw new Error("Token missing subject claim");
  }

  // Handle both Clerk JWT v1 (org_id, org_role, org_slug) and v2 (o: { id, rol, slg })
  const claims = payload as Record<string, unknown>;
  const v2Org =
    claims.o && typeof claims.o === "object"
      ? (claims.o as Record<string, unknown>)
      : undefined;

  const clerkOrgId =
    typeof claims.org_id === "string"
      ? claims.org_id
      : typeof v2Org?.id === "string"
        ? v2Org.id
        : undefined;

  const clerkOrgRole =
    typeof claims.org_role === "string"
      ? claims.org_role
      : typeof v2Org?.rol === "string"
        ? v2Org.rol
        : undefined;

  const clerkOrgSlug =
    typeof claims.org_slug === "string"
      ? claims.org_slug
      : typeof v2Org?.slg === "string"
        ? v2Org.slg
        : undefined;

  // Map active Clerk Organization if present; otherwise isolate a personal workspace per user
  const workspaceKey = clerkOrgId ?? payload.sub;
  const workspaceName = clerkOrgSlug ?? (clerkOrgId ? clerkOrgId : "Personal Workspace");

  return {
    clerkUserId: payload.sub,
    clerkOrgId,
    clerkOrgRole,
    clerkOrgSlug,
    workspaceKey,
    workspaceName,
  };
}

/**
 * Finds or auto-provisions the Postgres `organisations` record for a Clerk org/workspace ID.
 * Uses `onConflictDoNothing` + re-select to safely handle concurrent first requests.
 */
export async function ensureOrganisation(
  db: DbClient,
  params: { clerkOrgId: string; name: string; slug?: string },
) {
  const existing = await db
    .select()
    .from(organisations)
    .where(eq(organisations.clerkOrgId, params.clerkOrgId))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  await db
    .insert(organisations)
    .values({
      clerkOrgId: params.clerkOrgId,
      name: params.name,
      slug: params.slug ?? null,
    })
    .onConflictDoNothing({ target: organisations.clerkOrgId });

  const resolved = await db
    .select()
    .from(organisations)
    .where(eq(organisations.clerkOrgId, params.clerkOrgId))
    .limit(1);

  if (resolved.length === 0) {
    throw new Error("Failed to provision organisation record");
  }

  return resolved[0];
}

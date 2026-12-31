import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../config/env";
import { getDb } from "../connections/db";
import { HttpStatus } from "../config/http-status";
import {
  ensureOrganisation,
  verifyClerkSessionToken,
} from "../services/clerk.service";

/**
 * Authenticates dashboard/management requests using a Clerk session JWT.
 *
 * Extracts the Bearer JWT, verifies it against Clerk keys, resolves the active
 * Clerk organization (or personal workspace), auto-provisions the corresponding
 * Postgres `organisations` row if needed, and populates request context.
 */
export function requireClerkAuth() {
  return createMiddleware<AppEnv>(async (context, next) => {
    context.header("Cache-Control", "private, no-store");
    if (!context.env.CLERK_SECRET_KEY && !context.env.CLERK_JWT_KEY) {
      return context.json(
        {
          success: false,
          error: "Clerk authentication is not configured on the server",
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const authHeader = context.req.header("Authorization");
    if (!authHeader) {
      return context.json(
        { success: false, error: "Missing Authorization header" },
        HttpStatus.UNAUTHORIZED,
      );
    }

    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer" || !parts[1]) {
      return context.json(
        { success: false, error: "Malformed Authorization header" },
        HttpStatus.UNAUTHORIZED,
      );
    }

    let session;
    try {
      session = await verifyClerkSessionToken(parts[1], context.env);
    } catch {
      return context.json(
        { success: false, error: "Invalid or expired session token" },
        HttpStatus.UNAUTHORIZED,
      );
    }

    const db = getDb(context.env.DATABASE_URL);
    const org = await ensureOrganisation(db, {
      clerkOrgId: session.workspaceKey,
      name: session.workspaceName,
      slug: session.clerkOrgSlug,
    });

    context.set("clerkUserId", session.clerkUserId);
    context.set("clerkOrgId", session.clerkOrgId);
    context.set("clerkOrgRole", session.clerkOrgRole);
    context.set("organisationId", org.id);

    await next();
  });
}

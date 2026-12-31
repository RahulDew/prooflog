import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../config/env";
import { requireAuth } from "./auth.middleware";
import { requireClerkAuth } from "./clerk-auth.middleware";

// Only read and verify routes accept user sessions. Ingestion stays API-key only.
export function requireLogAccess(scope: "logs:read" | "logs:verify") {
  const session = requireClerkAuth();
  const apiKey = requireAuth(scope);
  const authenticate = createMiddleware<AppEnv>((context, next) => {
    context.header("Cache-Control", "private, no-store");
    const authorization = context.req.header("Authorization") ?? "";
    // Token shape selects the validator only. Never retry a failed JWT as a key.
    const isJwt = /^Bearer [\w-]+\.[\w-]+\.[\w-]+$/i.test(authorization);
    return isJwt ? session(context, next) : apiKey(context, next);
  });

  return [authenticate, matchWorkspace] as const;
}

export const matchWorkspace = createMiddleware<AppEnv>(async (context, next) => {
  const workspace = context.get("organisationId");
  // SDK headers and query parameters can only narrow authenticated access.
  const requested = [
    context.req.header("X-Org-Id"),
    ...(context.req.queries("organisationId") ?? []),
  ];
  if (
    !workspace ||
    requested.some((id) => id !== undefined && id !== workspace)
  ) {
    return context.json(
      {
        success: false,
        error: "Workspace does not match the authenticated organization",
      },
      403,
    );
  }
  await next();
});

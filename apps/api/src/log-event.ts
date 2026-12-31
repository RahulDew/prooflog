import type { Context } from "hono";
import type { AppEnv } from "./config/env";

type Fields = {
  status?: number;
  durationMs?: number;
  keyId?: string;
  scopeCount?: number;
  sequence?: number;
  count?: number;
  failedSequence?: number;
};

export function logEvent(
  context: { var: Pick<Context<AppEnv>["var"], "requestId" | "organisationId">; req: Pick<Context<AppEnv>["req"], "method" | "routePath"> },
  module: "AUTH" | "API" | "KEYS" | "LEDGER" | "INGEST" | "QUEUE",
  message: string,
  fields: Fields,
  level: "info" | "warn" | "error" = "info",
) {
  const { requestId, organisationId } = context.var;
  // Request IDs can come from arbitrary caller headers.
  const safeId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(requestId)
    ? requestId : "[redacted]";
  console[level](JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    module: `[${module}]`,
    message,
    requestId: safeId,
    method: context.req.method,
    route: context.req.routePath,
    workspaceId: organisationId,
    ...fields,
  }));
}

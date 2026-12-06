import type { ErrorHandler } from "hono";
import type { AppEnv } from "../config/env";
import { HttpStatus } from "../config/http-status";

export const errorHandler: ErrorHandler<AppEnv> = (err, context) => {
  const requestId = context.get("requestId") || crypto.randomUUID();
  const message = err instanceof Error ? err.message : String(err);

  console.error(
    JSON.stringify({
      level: "error",
      event: "unhandled_exception",
      requestId,
      method: context.req.method,
      path: context.req.path,
      message,
      stack: err instanceof Error ? err.stack : undefined,
      timestamp: new Date().toISOString(),
    }),
  );

  context.header("X-Request-Id", requestId);

  return context.json(
    {
      success: false,
      error: "Internal server error",
      requestId,
    },
    HttpStatus.INTERNAL_SERVER_ERROR,
  );
};

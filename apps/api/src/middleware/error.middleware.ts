import { logEvent } from "../log-event";
import type { ErrorHandler } from "hono";
import type { AppEnv } from "../config/env";
import { HttpStatus } from "../config/http-status";

export const errorHandler: ErrorHandler<AppEnv> = (_err, context) => {
  const requestId = context.get("requestId") || crypto.randomUUID();
  // Database exceptions can contain SQL parameters and credentials.
  logEvent(context, "API", "The API could not complete the request.", { status: 500 }, "error");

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

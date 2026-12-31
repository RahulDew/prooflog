import { logEvent } from "./log-event";
import { Hono } from "hono";
import type { AppEnv } from "./config/env";
import { cors } from "hono/cors";
import { errorHandler } from "./middleware/error.middleware";
import health from "./routes/health.routes";
import ingest from "./routes/ingest.routes";
import verify from "./routes/verify.routes";
import entries from "./routes/entries.routes";
import me from "./routes/me.routes";
import apiKeys from "./routes/api-keys.routes";
import webhooks from "./routes/webhooks.routes";

const app = new Hono<AppEnv>();

// Register CORS to allow frontend dashboard integrations
app.use(
  "*",
  cors({
    origin: (origin, context) => {
      const allowed = context.env?.ALLOWED_ORIGINS;
      if (!allowed) {
        return origin || "*";
      }

      const list = allowed
        .split(",")
        .map((item: string) => item.trim())
        .filter(Boolean);
      return list.includes(origin) ? origin : "";
    },
    exposeHeaders: ["X-RateLimit-Reset"],
    allowHeaders: ["Content-Type", "Authorization", "X-Org-Id", "X-Request-Id"],
    allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
  }),
);

// Assign a correlation request ID to every request
app.use("*", async (context, next) => {
  const started = Date.now();
  const requestId = context.req.header("X-Request-Id") || crypto.randomUUID();
  context.set("requestId", requestId);
  context.header("X-Request-Id", requestId);
  await next();
  if (context.res.status === 401 || context.res.status === 403) {
    const status = context.res.status;
    logEvent(context, "AUTH", status === 401
      ? "The API could not authenticate the request."
      : "The API denied access to the requested resource.",
      { status, durationMs: Date.now() - started }, "warn");

  }
});

// Catches any unhandled errors from routes
app.onError(errorHandler);

app.route("/", health);
app.route("/v1/ingest", ingest);
app.route("/v1/verify", verify);
app.route("/v1/entries", entries);
app.route("/v1/me", me);
app.route("/v1/api-keys", apiKeys);
app.route("/v1/webhooks", webhooks);

export default app;

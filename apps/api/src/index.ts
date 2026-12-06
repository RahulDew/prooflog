import { Hono } from "hono";
import type { AppEnv } from "./config/env";
import { cors } from "hono/cors";
import { errorHandler } from "./middleware/error.middleware";
import health from "./routes/health.routes";
import ingest from "./routes/ingest.routes";
import verify from "./routes/verify.routes";
import entries from "./routes/entries.routes";

const app = new Hono<AppEnv>();

// Register CORS to allow frontend dashboard integrations
app.use("*", cors());

// Assign a correlation request ID to every request
app.use("*", async (context, next) => {
  const requestId = context.req.header("X-Request-Id") || crypto.randomUUID();
  context.set("requestId", requestId);
  context.header("X-Request-Id", requestId);
  await next();
});

// Catches any unhandled errors from routes
app.onError(errorHandler);

app.route("/", health);
app.route("/v1/ingest", ingest);
app.route("/v1/verify", verify);
app.route("/v1/entries", entries);

export default app;

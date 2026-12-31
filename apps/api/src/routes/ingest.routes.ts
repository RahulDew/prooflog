import { matchWorkspace } from "../middleware/log-access.middleware";
import { Hono } from "hono";
import type { AppEnv } from "../config/env";

import { validate } from "../middleware/validator.middleware";
import {
  IngestRequestSchema,
  BatchIngestRequestSchema,
} from "../schemas/ingest.schema";
import {
  ingestHandler,
  batchIngestHandler,
} from "../controllers/ingest.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { rateLimit } from "../middleware/rate-limit.middleware";

const ingest = new Hono<AppEnv>();
const orgRateLimit = rateLimit({ windowMs: 60_000, maxRequests: 100 });

ingest.post(
  "/",
  requireAuth("logs:write"),
  matchWorkspace,
  orgRateLimit,
  validate("json", IngestRequestSchema),
  ingestHandler,
);

ingest.post(
  "/batch",
  requireAuth("logs:write"),
  matchWorkspace,
  orgRateLimit,
  validate("json", BatchIngestRequestSchema),
  batchIngestHandler,
);

export default ingest;

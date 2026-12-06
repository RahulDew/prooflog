import { Hono } from "hono";
import type { AppEnv } from "../config/env";
import { getEntriesHandler } from "../controllers/entries.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { rateLimit } from "../middleware/rate-limit.middleware";

const entries = new Hono<AppEnv>();

entries.get(
  "/",
  requireAuth("logs:read"),
  rateLimit({ windowMs: 60_000, maxRequests: 100 }),
  getEntriesHandler,
);

export default entries;

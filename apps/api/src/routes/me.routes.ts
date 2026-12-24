import { Hono } from "hono";
import type { AppEnv } from "../config/env";
import { getMeHandler } from "../controllers/me.controller";
import { requireClerkAuth } from "../middleware/clerk-auth.middleware";
import { rateLimit } from "../middleware/rate-limit.middleware";

const me = new Hono<AppEnv>();

me.get(
  "/",
  requireClerkAuth(),
  rateLimit({ windowMs: 60_000, maxRequests: 60 }),
  getMeHandler,
);

export default me;

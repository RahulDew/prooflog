import { Hono } from "hono";
import type { AppEnv } from "../config/env";

import { verifyHandler } from "../controllers/verify.controller";
import { requireLogAccess } from "../middleware/log-access.middleware";
import { rateLimit } from "../middleware/rate-limit.middleware";

const verify = new Hono<AppEnv>();

verify.get(
  "/",
  ...requireLogAccess("logs:verify"),
  rateLimit({ windowMs: 60_000, maxRequests: 100 }),
  verifyHandler,
);

export default verify;

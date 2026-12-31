import { matchWorkspace } from "../middleware/log-access.middleware";
import { Hono } from "hono";
import type { AppEnv } from "../config/env";
import {
  createApiKeyHandler,
  listApiKeysHandler,
  revokeApiKeyHandler,
} from "../controllers/api-keys.controller";
import { requireClerkAuth } from "../middleware/clerk-auth.middleware";
import { rateLimit } from "../middleware/rate-limit.middleware";
import { validate } from "../middleware/validator.middleware";
import {
  ApiKeyIdParamSchema,
  CreateApiKeySchema,
} from "../schemas/api-keys.schema";

const apiKeys = new Hono<AppEnv>();
const keyRateLimit = rateLimit({ windowMs: 60_000, maxRequests: 60 });

apiKeys.use("*", async (context, next) => {
  context.header("Cache-Control", "private, no-store");
  await next();
}, requireClerkAuth(), matchWorkspace, keyRateLimit);

apiKeys.get("/", listApiKeysHandler);
apiKeys.post("/", validate("json", CreateApiKeySchema), createApiKeyHandler);
apiKeys.delete(
  "/:id",
  validate("param", ApiKeyIdParamSchema),
  revokeApiKeyHandler,
);

export default apiKeys;

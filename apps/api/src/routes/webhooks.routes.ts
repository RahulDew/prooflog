import { Hono } from "hono";
import type { AppEnv } from "../config/env";
import { clerkWebhookHandler } from "../controllers/webhooks.controller";

const webhooks = new Hono<AppEnv>();

webhooks.post("/clerk", clerkWebhookHandler);

export default webhooks;

export type Bindings = {
  DATABASE_URL: string;
  ENABLE_DIRECT_INGESTION?: "true" | "false";
  REDIS_URL?: string;
  WEBHOOK_URL?: string;
  CLERK_SECRET_KEY?: string;
  CLERK_JWT_KEY?: string;
  CLERK_WEBHOOK_SECRET?: string;
  /** Comma-separated origins (Workers env bindings are string-only; set separately per env). */
  ALLOWED_ORIGINS?: string;
};

export type Variables = {
  organisationId: string;
  scopes: string[];
  requestId: string;
  apiKeyId?: string;
  clerkUserId?: string;
  clerkOrgId?: string;
  clerkOrgRole?: string;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: Variables;
};

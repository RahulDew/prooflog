export type Bindings = {
  DATABASE_URL: string;
  REDIS_URL: string;
  WEBHOOK_URL?: string;
  CLERK_SECRET_KEY?: string;
  CLERK_JWT_KEY?: string;
  CLERK_WEBHOOK_SECRET?: string;
  ALLOWED_ORIGINS?: string;
};

export type Variables = {
  organisationId: string;
  scopes: string[];
  requestId: string;
  clerkUserId?: string;
  clerkOrgId?: string;
  clerkOrgRole?: string;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: Variables;
};

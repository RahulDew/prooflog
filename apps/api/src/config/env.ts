export type Bindings = {
  DATABASE_URL: string;
  REDIS_URL: string;
  WEBHOOK_URL?: string;
};

export type Variables = {
  organisationId: string;
  scopes: string[];
  requestId: string;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: Variables;
};

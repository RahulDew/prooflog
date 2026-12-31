/**
 * Reusable test stubs and fixtures for Hono API integration tests.
 *
 * Provides mock data shapes and request builders to avoid duplication
 * across different test suites.
 */

export const mockEnv = { REDIS_URL: "redis://localhost:6379", DATABASE_URL: "postgresql://mock-db-url" };

export const mockActiveKey = {
  id: "key_123",
  organisationId: "org_123",
  hashedKey: "mock-hash",
  prefix: "pl_live_",
  name: "Production Key",
  scopes: ["logs:write", "logs:verify"],
  status: "active",
  expiresAt: null,
  createdAt: new Date("2026-07-05T00:00:00.000Z"),
  updatedAt: new Date("2026-07-05T00:00:00.000Z"),
};

export const clerkEnv = {
  DATABASE_URL: "postgresql://mock-db-url",
  REDIS_URL: "redis://localhost:6379",
  CLERK_SECRET_KEY: "sk_test_mock_secret",
  CLERK_WEBHOOK_SECRET: "whsec_dGVzdHNlY3JldGtleWZvcndlYmhvb2t2ZXJpZmljYXRpb24=",
};

export const mockOrg = {
  id: "11111111-1111-4111-8111-111111111111",
  clerkOrgId: "org_clerk_123",
  name: "Acme Corp",
  slug: "acme-corp",
  plan: "free",
  dbMode: "HOSTED",
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
};

export const mockApiKeyRow = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Production Key",
  prefix: "pl_live_abcdef...",
  scopes: ["logs:write", "logs:verify"],
  status: "ACTIVE",
  createdByUserId: "user_clerk_123",
  revokedAt: null,
  expiresAt: null,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T00:00:00.000Z"),
};

/**
 * Generates a standard request body for the ingestion endpoint.
 */
export function createIngestBody(action = "user.login", actorId = "usr_1") {
  return {
    action,
    actor: { id: actorId },
    target: { id: "project_99" },
    metadata: { ip: "127.0.0.1" },
  };
}

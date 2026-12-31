import { describe, it, expect, vi, beforeEach } from "vitest";
import { Webhook } from "svix";
import app from "../index";
import { resetRateLimitStore } from "../middleware/rate-limit.middleware";
import { clerkEnv, mockOrg, mockApiKeyRow } from "./stubs";

const mockVerifyToken = vi.fn();

vi.mock("@clerk/backend", () => ({
  verifyToken: (...args: unknown[]) => mockVerifyToken(...args),
}));

vi.mock("@neondatabase/serverless", () => ({
  neon: vi.fn(() => "mock-sql"),
}));

vi.mock("bullmq", () => ({
  Queue: class {
      on = vi.fn();
      disconnect = vi.fn().mockResolvedValue(undefined);
      addBulk = vi.fn().mockResolvedValue([]);
      getWaitingCount = vi.fn().mockResolvedValue(0);
    add = vi.fn().mockResolvedValue({ id: "mock_job_id" });
  },
}));

const mockLimit = vi.fn();
const mockOrderBy = vi.fn();
const mockReturning = vi.fn();
const mockOnConflictDoNothing = vi.fn();
const mockOnConflictDoUpdate = vi.fn();
const mockDeleteWhere = vi.fn();
const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();

vi.mock("drizzle-orm/neon-http", () => ({
  drizzle: vi.fn(() => ({
    select: mockSelect.mockImplementation(() => ({
      from: () => ({
        where: () => ({
          limit: mockLimit,
          orderBy: mockOrderBy,
        }),
      }),
    })),
    insert: mockInsert.mockImplementation(() => ({
      values: () => ({
        onConflictDoNothing: mockOnConflictDoNothing,
        onConflictDoUpdate: mockOnConflictDoUpdate,
        returning: mockReturning,
      }),
    })),
    update: mockUpdate.mockImplementation(() => ({
      set: () => ({
        where: () => ({
          returning: mockReturning,
        }),
      }),
    })),
    delete: mockDelete.mockImplementation(() => ({
      where: mockDeleteWhere,
    })),
  })),
}));

describe("ProofLog API - Clerk Auth & API Key Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
  });

  it("returns 500 when Clerk env keys are not configured", async () => {
    const res = await app.request(
      "/v1/me",
      { method: "GET" },
      { DATABASE_URL: "postgresql://mock-db-url", REDIS_URL: "redis://localhost:6379" },
    );

    expect(res.status).toBe(500);
    const json = (await res.json()) as { success: boolean; error: string };
    expect(json.success).toBe(false);
    expect(json.error).toContain("not configured");
  });

  it("returns 401 when Authorization header is missing on /v1/me", async () => {
    const res = await app.request("/v1/me", { method: "GET" }, clerkEnv);
    expect(res.status).toBe(401);
  });

  it("returns 401 when Clerk session JWT verification fails", async () => {
    mockVerifyToken.mockRejectedValueOnce(new Error("Token expired"));

    const res = await app.request(
      "/v1/me",
      {
        method: "GET",
        headers: { Authorization: "Bearer bad.jwt.token" },
      },
      clerkEnv,
    );

    expect(res.status).toBe(401);
    const json = (await res.json()) as { error: string };
    expect(json.error).toBe("Invalid or expired session token");
  });

  it("keeps a personal session separate from an organization on the same user", async () => {
    const personal = { ...mockOrg, id: "personal", clerkOrgId: "user_one" };
    for (const org of [personal, mockOrg, personal]) {
      const orgId = org === personal ? null : org.clerkOrgId;
      mockVerifyToken.mockResolvedValueOnce({ sub: "user_one", org_id: orgId });
      mockLimit.mockResolvedValueOnce([org]).mockResolvedValueOnce([org]);
      const response = await app.request("/v1/me", {
        headers: { Authorization: "Bearer valid.jwt.token" },
      }, clerkEnv);
      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toContain("no-store");
      expect(await response.json()).toMatchObject({
        data: { clerkOrgId: orgId, organisation: { id: org.id } },
      });
    }
  });

  it("auto-provisions organisation for Clerk JWT v2 org claim on /v1/me", async () => {
    mockVerifyToken.mockResolvedValueOnce({
      sub: "user_clerk_123",
      o: { id: "org_clerk_123", rol: "org:admin", slg: "acme-corp" },
    });

    /*
     * Simulates the three sequential organisation queries for a first-time user:
     * 1. ensureOrganisation() initial lookup returns [] (org does not exist yet).
     * 2. After insert with onConflictDoNothing(), re-select returns the created org.
     * 3. GET /v1/me fetches the organisation details to build the response payload.
     */
    mockLimit
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([mockOrg])
      .mockResolvedValueOnce([mockOrg]);
    mockOnConflictDoNothing.mockResolvedValueOnce(undefined);

    const res = await app.request(
      "/v1/me",
      {
        method: "GET",
        headers: { Authorization: "Bearer valid.jwt.token" },
      },
      clerkEnv,
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: {
        clerkUserId: string;
        clerkOrgId: string;
        role: string;
        organisation: { id: string; clerkOrgId: string };
      };
    };
    expect(json.success).toBe(true);
    expect(json.data.clerkUserId).toBe("user_clerk_123");
    expect(json.data.clerkOrgId).toBe("org_clerk_123");
    expect(json.data.role).toBe("org:admin");
    expect(json.data.organisation.id).toBe(mockOrg.id);
    expect(mockInsert).toHaveBeenCalledTimes(1);
  });

  it.each(["GET", "POST", "DELETE"])("rejects stale workspace selection on %s keys", async (method) => {
    mockVerifyToken.mockResolvedValueOnce({ sub: "user_one", org_id: mockOrg.clerkOrgId });
    mockLimit.mockResolvedValueOnce([mockOrg]);
    const path = method === "DELETE" ? "/v1/api-keys/" + mockApiKeyRow.id : "/v1/api-keys";
    const res = await app.request(path, {
      method,
      headers: { Authorization: "Bearer valid.jwt.token", "X-Org-Id": "other" },
    }, clerkEnv);
    expect(res.status).toBe(403);
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockOrderBy).not.toHaveBeenCalled();
  });

  it.each([["org:member",403],[null,200]] as const)("checks key access for %s", async (role,status) => {
    mockVerifyToken.mockResolvedValueOnce({sub:"user_one", ...(role ? {org_id:mockOrg.clerkOrgId,org_role:role}:{})});
    mockLimit.mockResolvedValueOnce([mockOrg]);
    if (!role) mockOrderBy.mockResolvedValueOnce([]);
    const res = await app.request("/v1/api-keys",{headers:{Authorization:"Bearer valid.jwt.token"}},clerkEnv);
    expect(res.status).toBe(status);
  });

  it("lists API keys without returning hashedKey", async () => {
    mockVerifyToken.mockResolvedValueOnce({
      sub: "user_clerk_123",
      org_id: "org_clerk_123", org_role: "org:admin",
    });
    mockLimit.mockResolvedValueOnce([mockOrg]);
    mockOrderBy.mockResolvedValueOnce([mockApiKeyRow]);

    const res = await app.request(
      "/v1/api-keys",
      {
        method: "GET",
        headers: { Authorization: "Bearer valid.jwt.token" },
      },
      clerkEnv,
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: { keys: Array<Record<string, unknown>> };
    };
    expect(json.success).toBe(true);
    expect(json.data.keys).toHaveLength(1);
    expect(json.data.keys[0].hashedKey).toBeUndefined();
    expect(json.data.keys[0].prefix).toBe("pl_live_abcdef...");
  });

  it("creates a scoped API key and returns plaintext once", async () => {
    mockVerifyToken.mockResolvedValueOnce({
      sub: "user_clerk_123",
      org_id: "org_clerk_123", org_role: "org:admin",
    });
    mockLimit.mockResolvedValueOnce([mockOrg]);
    mockReturning.mockResolvedValueOnce([mockApiKeyRow]);

    const res = await app.request(
      "/v1/api-keys",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid.jwt.token",
        },
        body: JSON.stringify({
          name: "Production Key",
          scopes: ["logs:write", "logs:verify"],
        }),
      },
      clerkEnv,
    );

    expect(res.status).toBe(201);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    const json = (await res.json()) as {
      success: boolean;
      data: { key: string; apiKey: { id: string } };
    };
    expect(json.success).toBe(true);
    expect(json.data.key).toMatch(/^pl_live_[0-9a-f]{48}$/);
    expect(json.data.apiKey.id).toBe(mockApiKeyRow.id);
  });

  it("rejects invalid scopes when creating an API key", async () => {
    mockVerifyToken.mockResolvedValueOnce({
      sub: "user_clerk_123",
      org_id: "org_clerk_123", org_role: "org:admin",
    });
    mockLimit.mockResolvedValueOnce([mockOrg]);

    const res = await app.request(
      "/v1/api-keys",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid.jwt.token",
        },
        body: JSON.stringify({
          name: "Bad Key",
          scopes: ["admin:all"],
        }),
      },
      clerkEnv,
    );

    expect(res.status).toBe(400);
  });

  it("revokes an API key scoped to the caller organisation", async () => {
    mockVerifyToken.mockResolvedValueOnce({
      sub: "user_clerk_123",
      org_id: "org_clerk_123", org_role: "org:admin",
    });
    mockLimit.mockResolvedValueOnce([mockOrg]);
    mockReturning.mockResolvedValueOnce([
      { ...mockApiKeyRow, status: "REVOKED", revokedAt: new Date() },
    ]);

    const res = await app.request(
      `/v1/api-keys/${mockApiKeyRow.id}`,
      {
        method: "DELETE",
        headers: { Authorization: "Bearer valid.jwt.token" },
      },
      clerkEnv,
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: { apiKey: { status: string } };
    };
    expect(json.data.apiKey.status).toBe("REVOKED");
  });

  it("returns 404 when revoking an API key that does not exist in the org", async () => {
    mockVerifyToken.mockResolvedValueOnce({
      sub: "user_clerk_123",
      org_id: "org_clerk_123", org_role: "org:admin",
    });
    mockLimit.mockResolvedValueOnce([mockOrg]);
    mockReturning.mockResolvedValueOnce([]);

    const res = await app.request(
      `/v1/api-keys/${mockApiKeyRow.id}`,
      {
        method: "DELETE",
        headers: { Authorization: "Bearer valid.jwt.token" },
      },
      clerkEnv,
    );

    expect(res.status).toBe(404);
  });
});

describe("ProofLog API - Clerk Svix Webhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
  });

  it("returns 503 when CLERK_WEBHOOK_SECRET is missing", async () => {
    const res = await app.request(
      "/v1/webhooks/clerk",
      { method: "POST", body: "{}" },
      { DATABASE_URL: "postgresql://mock-db-url", REDIS_URL: "redis://localhost:6379" },
    );

    expect(res.status).toBe(503);
  });

  it("rejects webhooks missing Svix signature headers", async () => {
    const res = await app.request(
      "/v1/webhooks/clerk",
      { method: "POST", body: JSON.stringify({ type: "user.created", data: {} }) },
      clerkEnv,
    );

    expect(res.status).toBe(400);
  });

  it("verifies valid Svix signature and upserts organisation.created", async () => {
    const payload = JSON.stringify({
      type: "organization.created",
      data: {
        id: "org_webhook_1",
        name: "Webhook Org",
        slug: "webhook-org",
      },
    });
    const wh = new Webhook(clerkEnv.CLERK_WEBHOOK_SECRET);
    const msgId = "msg_test_1";
    const now = new Date();
    const signature = wh.sign(msgId, now, payload);
    const timestamp = Math.floor(now.getTime() / 1000).toString();

    mockOnConflictDoUpdate.mockResolvedValueOnce(undefined);

    const res = await app.request(
      "/v1/webhooks/clerk",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "svix-id": msgId,
          "svix-timestamp": timestamp,
          "svix-signature": signature,
        },
        body: payload,
      },
      clerkEnv,
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: { received: boolean; type: string };
    };
    expect(json.success).toBe(true);
    expect(json.data.type).toBe("organization.created");
    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockOnConflictDoUpdate).toHaveBeenCalledTimes(1);
  });

  it("verifies valid Svix signature and handles user.deleted", async () => {
    const payload = JSON.stringify({
      type: "user.deleted",
      data: { id: "user_deleted_1" },
    });
    const wh = new Webhook(clerkEnv.CLERK_WEBHOOK_SECRET);
    const msgId = "msg_test_2";
    const now = new Date();
    const signature = wh.sign(msgId, now, payload);
    const timestamp = Math.floor(now.getTime() / 1000).toString();

    mockDeleteWhere.mockResolvedValueOnce(undefined);

    const res = await app.request(
      "/v1/webhooks/clerk",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "svix-id": msgId,
          "svix-timestamp": timestamp,
          "svix-signature": signature,
        },
        body: payload,
      },
      clerkEnv,
    );

    expect(res.status).toBe(200);
    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it("logs only safe session details after signature verification", async () => {
    const payload = JSON.stringify({
      type: "session.created",
      data: { id: "sess_private_1234", user_id: "user_test", token: "private-token" },
    });
    const now = new Date();
    const msgId = "msg_session";
    const signature = new Webhook(clerkEnv.CLERK_WEBHOOK_SECRET).sign(msgId, now, payload);
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    try {
      const send = (body: string) => app.request("/v1/webhooks/clerk", {
        method: "POST", body,
        headers: {
          "svix-id": msgId,
          "svix-timestamp": String(Math.floor(now.getTime() / 1000)),
          "svix-signature": signature,
        },
      }, clerkEnv);
      expect((await send(payload + " ")).status).toBe(400);
      expect(log).not.toHaveBeenCalled();
      expect((await send(payload)).status).toBe(200);
      const line = log.mock.calls[0][0];
      expect(line).not.toContain("private");
      expect(JSON.parse(line)).toMatchObject({ sessionId: "…1234", userId: "user_test" });
    } finally {
      log.mockRestore();
    }
  });

  it("rejects webhooks with tampered payload or invalid signature", async () => {
    const payload = JSON.stringify({
      type: "organization.created",
      data: { id: "org_tampered", name: "Tampered" },
    });
    const wh = new Webhook(clerkEnv.CLERK_WEBHOOK_SECRET);
    const msgId = "msg_test_3";
    const now = new Date();
    const signature = wh.sign(msgId, now, JSON.stringify({ type: "other", data: {} }));
    const timestamp = Math.floor(now.getTime() / 1000).toString();

    const res = await app.request(
      "/v1/webhooks/clerk",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "svix-id": msgId,
          "svix-timestamp": timestamp,
          "svix-signature": signature,
        },
        body: payload,
      },
      clerkEnv,
    );

    expect(res.status).toBe(400);
    expect(mockInsert).not.toHaveBeenCalled();
  });
});

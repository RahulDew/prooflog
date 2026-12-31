import { describe, it, expect, vi, beforeEach } from "vitest";
import app from "../index";
import { clerkEnv, mockOrg, mockEnv, mockActiveKey, createIngestBody } from "./stubs";
import { GENESIS_HASH } from "@prooflog/crypto";
import { resetRateLimitStore } from "../middleware/rate-limit.middleware";

const mockVerifyToken = vi.fn();
vi.mock("@clerk/backend", () => ({
  verifyToken: (...args: unknown[]) => mockVerifyToken(...args),
}));

// Mock the Neon serverless driver and drizzle connection to avoid real DB hits
vi.mock("@neondatabase/serverless", () => ({
  neon: vi.fn(() => "mock-sql"),
}));

// Mock the BullMQ Queue class so we don't try to connect to a live Redis during tests
const mockWaiting = vi.fn().mockResolvedValue(0);
const mockQueueAdd = vi.fn().mockResolvedValue({ id: "mock_job_id" });
vi.mock("bullmq", () => {
  return {
    Queue: class {
      on = vi.fn();
      disconnect = vi.fn().mockResolvedValue(undefined);
      addBulk = vi.fn().mockResolvedValue([]);
      getWaitingCount = mockWaiting;
      add = mockQueueAdd;
    },
  };
});

const mockInsert = vi.fn();
const mockValues = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();
const mockWhere = vi.fn();
const mockOrderBy = vi.fn();
const mockLimit = vi.fn();
const mockExecute = vi.fn();

vi.mock("drizzle-orm/neon-http", () => ({
  drizzle: vi.fn(() => ({
    execute: mockExecute,
    insert: mockInsert.mockReturnValue({ values: mockValues }),
    select: mockSelect.mockReturnValue({
      from: mockFrom.mockReturnValue({
        where: mockWhere.mockReturnValue({
          orderBy: mockOrderBy.mockReturnValue({
            limit: mockLimit,
          }),
          limit: mockLimit,
        }),
        limit: mockLimit,
      }),
    }),
  })),
}));

describe("ProofLog API - Authentication Middleware & Routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
  });

  it("should reject request with 401 if Authorization header is missing", async () => {
    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(createIngestBody()),
      },
      mockEnv,
    );

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json).toEqual({
      success: false,
      error: "Missing Authorization header",
    });
  });

  it("should reject request with 401 if Authorization header is malformed", async () => {
    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Basic dummy-token",
        },
        body: JSON.stringify(createIngestBody()),
      },
      mockEnv,
    );

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json).toEqual({
      success: false,
      error: "Malformed Authorization header",
    });
  });

  it("should reject request with 401 if API key is not found in database", async () => {
    mockLimit.mockResolvedValueOnce([]); // No key record matched

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_invalidkey",
        },
        body: JSON.stringify(createIngestBody()),
      },
      mockEnv,
    );

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json).toEqual({
      success: false,
      error: "Invalid API key",
    });
  });

  it("should reject request with 401 if API key is revoked", async () => {
    mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, status: "revoked" }]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_revokedkey",
        },
        body: JSON.stringify(createIngestBody()),
      },
      mockEnv,
    );

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json).toEqual({
      success: false,
      error: "API key has been revoked",
    });
  });

  it("should reject request with 401 if API key is expired", async () => {
    mockLimit.mockResolvedValueOnce([
      {
        ...mockActiveKey,
        expiresAt: new Date(Date.now() - 5000).toISOString(),
      },
    ]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_expiredkey",
        },
        body: JSON.stringify(createIngestBody()),
      },
      mockEnv,
    );

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json).toEqual({
      success: false,
      error: "API key has expired",
    });
  });

  it("should reject request with 403 if API key lacks required scope", async () => {
    mockLimit.mockResolvedValueOnce([
      { ...mockActiveKey, scopes: ["logs:read"] }, // lacks logs:write
    ]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_wrongscope",
        },
        body: JSON.stringify(createIngestBody()),
      },
      mockEnv,
    );

    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json).toEqual({
      success: false,
      error: "Forbidden: API key lacks required scope logs:write",
    });
  });

  it.each(["/v1/ingest", "/v1/ingest/batch"])("rejects a mismatched SDK workspace on %s", async (path) => {
    mockLimit.mockResolvedValueOnce([mockActiveKey]);
    const res = await app.request(path, {
      method: "POST",
      headers: { Authorization: "Bearer test", "X-Org-Id": "other" },
    }, mockEnv);
    expect(res.status).toBe(403);
  });

  it("should accept ingest and return 202 if authenticated with valid scope", async () => {
    // mock api keys fetch
    mockLimit.mockResolvedValueOnce([mockActiveKey]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_goodkey",
        },
        body: JSON.stringify(createIngestBody()),
      },
      mockEnv,
    );

    expect(res.status).toBe(202);
    const json = (await res.json()) as any;
    expect(json.success).toBe(true);
    expect(json.data.received).toBe(true);
    expect(json.data.status).toBe("enqueued");
    expect(mockQueueAdd).toHaveBeenCalledWith(
      "ingest",
      expect.objectContaining({
        organisationId: mockActiveKey.organisationId,
        apiKeyId: mockActiveKey.id,
      }),
      expect.any(Object),
    );
  });

  it("should accept API key with uppercase ACTIVE database default status", async () => {
    mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, status: "ACTIVE" }]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_goodkey",
        },
        body: JSON.stringify(createIngestBody()),
      },
      mockEnv,
    );

    expect(res.status).toBe(202);
  });

  it("should reject invalid ingest payload with 400 and structured error details", async () => {
    mockLimit.mockResolvedValueOnce([mockActiveKey]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_goodkey",
        },
        body: JSON.stringify({
          action: "INVALID_FORMAT",
          actor: {},
        }),
      },
      mockEnv,
    );

    expect(res.status).toBe(400);
    const json = (await res.json()) as any;
    expect(json.success).toBe(false);
    expect(json.error).toBeTypeOf("string");
    expect(Array.isArray(json.details)).toBe(true);
  });

  it("should accept verify and return 200 if authenticated with valid scope", async () => {
    // mock api keys fetch
    mockLimit.mockResolvedValueOnce([mockActiveKey]);
    // mock verify audit logs batch fetch (empty result means valid verify with 0 logs)
    mockLimit.mockResolvedValueOnce([]);

    const res = await app.request(
      "/v1/verify",
      {
        method: "GET",
        headers: {
          Authorization: "Bearer pl_live_goodkey",
        },
      },
      mockEnv,
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as any;
    expect(json.success).toBe(true);
    expect(json.data).toEqual({ valid: true, totalEntries: 0 });
  });

  it("queues a new idempotency key without reporting a committed write", async () => {
    mockLimit.mockResolvedValueOnce([mockActiveKey]);
    mockLimit.mockResolvedValueOnce([]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_goodkey",
        },
        body: JSON.stringify({
          ...createIngestBody(),
          idempotencyKey: "idem_1",
        }),
      },
      mockEnv,
    );

    expect(res.status).toBe(202);
    const json = (await res.json()) as any;
    expect(json.success).toBe(true);
    expect(json.data.status).toBe("enqueued");
    expect(json.data.idempotencyKey).toBe("idem_1");
  });

  it("should bypass DB insert and return cached result when duplicate idempotencyKey is used", async () => {
    mockLimit.mockResolvedValueOnce([mockActiveKey]);
    mockLimit.mockResolvedValueOnce([
      {
        sequence: 42,
        hash: "cached_hash_123",
      },
    ]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_goodkey",
        },
        body: JSON.stringify({
          ...createIngestBody(),
          idempotencyKey: "idem_1",
        }),
      },
      mockEnv,
    );

    expect(res.status).toBe(202);
    const json = (await res.json()) as any;
    expect(json.success).toBe(true);
    expect(json.data.status).toBe("completed");
    expect(json.data.sequence).toBe(42);
    expect(json.data.hash).toBe("cached_hash_123");
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("should support ingestion with custom hashAlgorithm and chainVersion", async () => {
    mockLimit.mockResolvedValueOnce([mockActiveKey]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_goodkey",
        },
        body: JSON.stringify({
          ...createIngestBody(),
          chainVersion: 2,
          hashAlgorithm: "sha512",
        }),
      },
      mockEnv,
    );

    expect(res.status).toBe(202);
    const json = (await res.json()) as any;
    expect(json.success).toBe(true);
    expect(json.data.status).toBe("enqueued");
  });

  it("should return a detailed report on chain verification mismatch/tampering", async () => {
    mockLimit.mockResolvedValueOnce([mockActiveKey]);
    mockLimit.mockResolvedValueOnce([
      {
        sequence: 1,
        action: "user.login",
        actor: { id: "u_1" },
        target: null,
        metadata: null,
        hash: "tampered_stored_hash_value",
        previousHash: GENESIS_HASH,
        createdAt: new Date("2026-07-05T12:00:00.000Z"),
        chainVersion: 1,
        hashAlgorithm: "sha384",
      },
    ]);

    const res = await app.request(
      "/v1/verify",
      {
        method: "GET",
        headers: {
          Authorization: "Bearer pl_live_goodkey",
        },
      },
      mockEnv,
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as any;
    expect(json.success).toBe(true);
    expect(json.data.valid).toBe(false);
    expect(json.data.tamperedAt).toBe(1);
    expect(json.data.expectedHash).toBeTypeOf("string");
    expect(json.data.expectedHash.length).toBe(96);
    expect(json.data.actualHash).toBe("tampered_stored_hash_value");
    expect(json.data.failedTimestamp).toBe("2026-07-05T12:00:00.000Z");
  });

  it("should reject deprecated sha256 hashAlgorithm on ingest with 400", async () => {
    mockLimit.mockResolvedValueOnce([mockActiveKey]);

    const res = await app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer pl_live_goodkey",
        },
        body: JSON.stringify({
          ...createIngestBody(),
          hashAlgorithm: "sha256",
        }),
      },
      mockEnv,
    );

    expect(res.status).toBe(400);
  });

  describe("ProofLog API - Health Check Probes", () => {
    const healthMockEnv = {
      ...mockEnv,
      REDIS_URL: "redis://localhost:6379",
    };

    it("should return HTML operational dashboard on root GET", async () => {
      const res = await app.request("/", { method: "GET" }, healthMockEnv);
      expect(res.status).toBe(200);
      const text = await res.text();
      expect(text).toContain("operational");
    });

    it("fails readiness if Redis cannot read the queue", async () => {
      mockWaiting.mockRejectedValueOnce(new Error("private endpoint"));
      const res = await app.request("/ready", {}, healthMockEnv);
      expect(res.status).toBe(503);
      expect(await res.text()).not.toContain("private endpoint");
    });

    it("should return 200 OK when database and Redis are operational", async () => {
      mockExecute.mockResolvedValueOnce({ rows: [[1]] });

      const res = await app.request(
        "/health",
        { method: "GET" },
        healthMockEnv,
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.success).toBe(true);
      expect(json.data.status).toBe("ok");
      expect(json.data.details.database).toBe("up");
    });

    it("should return 503 Service Unavailable when database probe fails", async () => {
      mockExecute.mockRejectedValueOnce(new Error("Connection reset"));

      const res = await app.request(
        "/health",
        { method: "GET" },
        healthMockEnv,
      );
      expect(res.status).toBe(503);
      const json = (await res.json()) as any;
      expect(json.success).toBe(false);
      expect(json.data.status).toBe("degraded");
      expect(json.data.details.database).toBe("down");
      expect(json.error).toContain("connection failed");
    });

    it("should return 200 on /ready when dependencies are healthy and 503 when DB fails", async () => {
      mockExecute.mockResolvedValueOnce({ rows: [[1]] });

      const okRes = await app.request("/ready", { method: "GET" }, healthMockEnv);
      expect(okRes.status).toBe(200);
      const okJson = (await okRes.json()) as any;
      expect(okJson.success).toBe(true);
      expect(okJson.data.ready).toBe(true);

      mockExecute.mockRejectedValueOnce(new Error("DB timeout"));

      const failRes = await app.request("/ready", { method: "GET" }, healthMockEnv);
      expect(failRes.status).toBe(503);
      const failJson = (await failRes.json()) as any;
      expect(failJson.success).toBe(false);
      expect(failJson.data.ready).toBe(false);
    });
  });

  describe("ProofLog API - Request ID, Error Masking & Entries", () => {
    it("should attach X-Request-Id header and mask internal error details on 500", async () => {
      mockLimit.mockRejectedValueOnce(new Error("Sensitive Postgres secret error"));

      const res = await app.request(
        "/v1/ingest",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer pl_live_goodkey",
          },
          body: JSON.stringify(createIngestBody()),
        },
        mockEnv,
      );

      expect(res.status).toBe(500);
      expect(res.headers.get("X-Request-Id")).toBeTruthy();
      const json = (await res.json()) as any;
      expect(json.success).toBe(false);
      expect(json.error).toBe("Internal server error");
      expect(json.requestId).toBe(res.headers.get("X-Request-Id"));
      expect(json.debug).toBeUndefined();
    });

    it.each(["limit=0", "cursor=-1", "cursor=abc", "q=" + "x".repeat(161)])(
      "rejects invalid ledger filters %s", async (query) => {
        mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, scopes: ["logs:read"] }]);
        const response = await app.request("/v1/entries?" + query, {
          headers: { Authorization: "Bearer pl_live_readkey" },
        }, mockEnv);
        expect(response.status).toBe(400);
      },
    );

    it("includes workspace statistics only on request, independent of the page", async () => {
      const summary = { total: 120, last24h: 11, actors: 3, categories: ["role", "user"] };
      mockWhere
        .mockReturnValueOnce({ limit: mockLimit })
        .mockReturnValueOnce({ orderBy: mockOrderBy })
        .mockResolvedValueOnce([summary]);
      mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, scopes: ["logs:read"] }]);
      mockLimit.mockResolvedValueOnce([]);
      const response = await app.request("/v1/entries?summary=1&cursor=50&q=none&category=role", {
        headers: { Authorization: "Bearer pl_live_readkey" },
      }, mockEnv);
      expect(await response.json()).toEqual({
        success: true, data: { data: [], hasMore: false, summary },
      });
    });

    it("should fetch entries with pagination and hasMore flag", async () => {
      mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, scopes: ["logs:read"] }]);
      mockLimit.mockResolvedValueOnce([
        { sequence: 3, action: "user.login", actor: { id: "u1" }, target: null, metadata: null, hash: "h3", previousHash: "h2", createdAt: new Date("2026-07-05T12:02:00.000Z") },
        { sequence: 2, action: "user.login", actor: { id: "u1" }, target: null, metadata: null, hash: "h2", previousHash: "h1", createdAt: new Date("2026-07-05T12:01:00.000Z") },
        { sequence: 1, action: "user.login", actor: { id: "u1" }, target: null, metadata: null, hash: "h1", previousHash: GENESIS_HASH, createdAt: new Date("2026-07-05T12:00:00.000Z") },
      ]);

      const res = await app.request(
        "/v1/entries?limit=2&order=desc",
        {
          method: "GET",
          headers: { Authorization: "Bearer pl_live_readkey" },
        },
        mockEnv,
      );

      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.success).toBe(true);
      expect(json.data.data).toHaveLength(2);
      expect(json.data.hasMore).toBe(true);
      expect(json.data.summary).toBeUndefined();
    });
  });

  describe("ProofLog API - Rate Limiting Middleware", () => {
    it("should inject rate limit headers (X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset)", async () => {
      const res = await app.request("/", { method: "GET" }, mockEnv);
      expect(res.headers.get("X-RateLimit-Limit")).toBe("100");
      expect(res.headers.get("X-RateLimit-Remaining")).toBeDefined();
      expect(res.headers.get("X-RateLimit-Reset")).toBeDefined();
    });

    it("should isolate rate limits per organisation and return 429 when limit exceeded", async () => {
      for (let i = 0; i < 100; i++) {
        mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, organisationId: "org_ratelimit_a" }]);
        const okRes = await app.request(
          "/v1/ingest",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer pl_live_goodkey",
            },
            body: JSON.stringify(createIngestBody()),
          },
          mockEnv,
        );
        expect(okRes.status).toBe(202);
      }

      // 101st request for org_ratelimit_a should be 429
      mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, organisationId: "org_ratelimit_a" }]);
      const limitedRes = await app.request(
        "/v1/ingest",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer pl_live_goodkey",
          },
          body: JSON.stringify(createIngestBody()),
        },
        mockEnv,
      );
      expect(limitedRes.status).toBe(429);

      // Different org should still be allowed
      mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, organisationId: "org_ratelimit_b" }]);
      const otherOrgRes = await app.request(
        "/v1/ingest",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer pl_live_otherkey",
          },
          body: JSON.stringify(createIngestBody()),
        },
        mockEnv,
      );
      expect(otherOrgRes.status).toBe(202);
    });
  });

  describe("ProofLog API - Batch Ingestion Endpoint", () => {
    it("checks stored and repeated batch keys with one workspace lookup", async () => {
      mockLimit.mockResolvedValueOnce([mockActiveKey]).mockResolvedValueOnce([{ key: "stored" }]);
      const events = ["stored", "new", "new"].map(idempotencyKey => ({ ...createIngestBody(), idempotencyKey }));
      const res = await app.request("/v1/ingest/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer pl_live_goodkey" },
        body: JSON.stringify({ events }),
      }, mockEnv);
      expect(await res.json()).toMatchObject({ data: { submittedCount: 1, duplicatesSkipped: 2 } });
      expect(mockLimit).toHaveBeenCalledTimes(2);
    });

    it("should accept batch log ingestion and return 202 status", async () => {
      mockLimit.mockResolvedValueOnce([mockActiveKey]);


      const res = await app.request(
        "/v1/ingest/batch",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer pl_live_goodkey",
          },
          body: JSON.stringify({
            events: [createIngestBody(), createIngestBody()],
          }),
        },
        mockEnv,
      );

      expect(res.status).toBe(202);
      const json = (await res.json()) as any;
      expect(json.success).toBe(true);
      expect(json.data.totalReceived).toBe(2);
      expect(json.data.submittedCount).toBe(2);
    });
  });
});

describe.each([
  ["/v1/entries", "logs:read", "logs:verify"],
  ["/v1/verify", "logs:verify", "logs:read"],
])("%s workspace access", (path, scope, otherScope) => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLimit.mockReset();
    resetRateLimitStore();
  });

  it("rejects an organization ID alone in either query or header", async () => {
    const query = await app.request(
      path + "?organisationId=other",
      {},
      clerkEnv,
    );
    const header = await app.request(
      path,
      { headers: { "X-Org-Id": "other" } },
      clerkEnv,
    );
    expect([query.status, header.status]).toEqual([401, 401]);
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it("rejects an invalid session without trying key authentication", async () => {
    mockVerifyToken.mockRejectedValueOnce(new Error("Expired"));
    const res = await app.request(
      path,
      { headers: { Authorization: "Bearer bad.jwt.token" } },
      clerkEnv,
    );
    expect(res.status).toBe(401);
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it("accepts the session's active workspace", async () => {
    mockVerifyToken.mockResolvedValueOnce({
      sub: "user_1",
      o: { id: mockOrg.clerkOrgId },
    });
    mockLimit.mockResolvedValueOnce([mockOrg]).mockResolvedValueOnce([]);
    const res = await app.request(
      path + "?organisationId=" + mockOrg.id,
      {
        headers: { Authorization: "Bearer valid.jwt.token" },
      },
      clerkEnv,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
  });

  it("rejects conflicting organization selectors for a session", async () => {
    mockVerifyToken.mockResolvedValueOnce({
      sub: "user_1",
      o: { id: mockOrg.clerkOrgId },
    });
    mockLimit.mockResolvedValueOnce([mockOrg]);
    const res = await app.request(
      path + "?organisationId=other",
      {
        headers: {
          Authorization: "Bearer valid.jwt.token",
          "X-Org-Id": mockOrg.id,
        },
      },
      clerkEnv,
    );
    expect(res.status).toBe(403);
    expect(mockOrderBy).not.toHaveBeenCalled();
  });

  it("accepts a matching workspace and scoped API key", async () => {
    mockLimit
      .mockResolvedValueOnce([{ ...mockActiveKey, scopes: [scope] }])
      .mockResolvedValueOnce([]);
    const res = await app.request(
      path,
      {
        headers: {
          Authorization: "Bearer pl_live_test",
          "X-Org-Id": mockActiveKey.organisationId,
        },
      },
      mockEnv,
    );
    expect(res.status).toBe(200);
  });

  it("requires the specific API key scope", async () => {
    mockLimit.mockResolvedValueOnce([
      { ...mockActiveKey, scopes: [otherScope] },
    ]);
    const res = await app.request(
      path,
      { headers: { Authorization: "Bearer pl_live_test" } },
      mockEnv,
    );
    expect(res.status).toBe(403);
    expect(mockOrderBy).not.toHaveBeenCalled();
  });

  it("rejects a different workspace even with the correct scope", async () => {
    mockLimit.mockResolvedValueOnce([{ ...mockActiveKey, scopes: [scope] }]);
    const res = await app.request(
      path,
      {
        headers: { Authorization: "Bearer pl_live_test", "X-Org-Id": "other" },
      },
      mockEnv,
    );
    expect(res.status).toBe(403);
    expect(mockOrderBy).not.toHaveBeenCalled();
  });
});

describe("Direct ingestion", () => {
  const direct = { DATABASE_URL: mockEnv.DATABASE_URL, ENABLE_DIRECT_INGESTION: "true" };
  const event = { ...createIngestBody(), idempotencyKey: "retry-1" };
  function send(body: object, path = "/v1/ingest") {
    return app.request(path, {
      method: "POST",
      headers: { Authorization: "Bearer test", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }, direct);
  }

  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
    mockLimit.mockReset().mockResolvedValueOnce([mockActiveKey]);
  });

  it("returns only committed data and records the calling key", async () => {
    mockLimit.mockResolvedValueOnce([]);
    mockLimit.mockResolvedValueOnce([]);
    const returning = vi.fn().mockResolvedValue([{ sequence: 1, hash: "stored" }]);
    mockValues.mockReturnValueOnce({ onConflictDoNothing: () => ({ returning }) });
    const response = await send(event);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: { status: "completed", sequence: 1, hash: "stored", idempotencyKey: "retry-1" },
    });
    expect(mockValues).toHaveBeenCalledWith(expect.objectContaining({
      organisationId: mockActiveKey.organisationId,
      apiKeyId: mockActiveKey.id,
      previousHash: GENESIS_HASH,
    }));
    expect(mockQueueAdd).not.toHaveBeenCalled();
  });

  it("reuses the committed sequence on replay and rejects a different payload", async () => {
    mockLimit.mockResolvedValueOnce([]);
    mockLimit.mockResolvedValueOnce([]);
    let stored: Record<string, unknown>;
    mockValues.mockImplementationOnce((row) => {
      stored = row;
      return { onConflictDoNothing: () => ({ returning: async () => [row] }) };
    });
    await send(event);
    for (const action of [event.action, "user.logout"]) {
      mockLimit.mockResolvedValueOnce([mockActiveKey])
        .mockResolvedValueOnce([stored!]);
      const response = await send({ ...event, action });
      expect(response.status).toBe(action === event.action ? 200 : 409);
    }
    expect(mockQueueAdd).not.toHaveBeenCalled();
  });

  it("keeps unexpected constraint failures private", async () => {
    const spy = vi.spyOn(console,"error").mockImplementation(()=>{});
    try {
      mockLimit.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
      mockValues.mockReturnValueOnce({onConflictDoNothing:()=>({returning:async()=>{throw Object.assign(new Error("private-parameter"),{code:"23505",constraint:"other"})}})});
      const res=await send(event);
      expect(res.status).toBe(500);
      expect(await res.text()).not.toContain("private-parameter");
      expect(JSON.stringify(spy.mock.calls)).not.toContain("private-parameter");
      expect(mockValues).toHaveBeenCalledTimes(1);
    } finally {spy.mockRestore()}
  });

  it("bounds retries on contention without acknowledging a missing write", async () => {
    for (let i = 0; i < 4; i++) {
      mockLimit.mockResolvedValueOnce([]);
      mockValues.mockReturnValueOnce({ onConflictDoNothing: () => ({ returning: async () => [] }) });
    }
    expect((await send(createIngestBody())).status).toBe(503);
    expect(mockValues).toHaveBeenCalledTimes(4);
    expect(mockQueueAdd).not.toHaveBeenCalled();
  });

  it("rejects batches before performing any writes", async () => {
    expect((await send({ events: [event] }, "/v1/ingest/batch")).status).toBe(422);
    expect(mockValues).not.toHaveBeenCalled();
    expect(mockQueueAdd).not.toHaveBeenCalled();
  });

  it.each(["/ready", "/health"])("requires Redis only in queue mode at %s", async (path) => {
    mockExecute.mockResolvedValue({ rows: [[1]] });
    const response = await app.request(path, {}, direct);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: { details: { database: "up", redis: "not_required" } },
    });
    expect((await app.request(path, {}, { DATABASE_URL: direct.DATABASE_URL })).status).toBe(503);
    const disabled = { ...direct, ENABLE_DIRECT_INGESTION: "false" };
    expect((await app.request(path, {}, disabled)).status).toBe(503);
  });
});

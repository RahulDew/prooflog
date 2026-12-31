import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { Worker } from "bullmq";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { ProofLog } from "../../../packages/sdk/src/client";
import { AuditConsumer } from "../../worker/src/queue/audit.consumer";
import { LedgerService } from "../../worker/src/ledger/ledger.service";
import app from "../src/index";
import { startRedis } from "./redis.mjs";

const pg = new PGlite();
const db = drizzle(pg);
const producers = new Set();
const sessions = new Map([
  ["test.a.jwt", "org_a"],
  ["test.b.jwt", "org_b"],
]);
const env = { CLERK_SECRET_KEY: "fixture", DATABASE_URL: "in-memory" };
let redis, worker;

vi.mock("../src/connections/db", () => ({ getDb: () => db }));
vi.mock("@clerk/backend", () => ({
  verifyToken: async (token) => {
    const org_id = sessions.get(token);
    if (!org_id) throw new Error("Unknown test session");
    return { sub: "user_test", org_id, org_role: "org:admin" };
  },
}));
// Track real producer connections so even cached queues close before Redis exits.
vi.mock("bullmq", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    Queue: class extends actual.Queue {
      constructor(...args) {
        super(...args);
        producers.add(this);
      }
    },
  };
});

beforeAll(async () => {
  await pg.exec(
    await readFile(new URL("./fixture.sql", import.meta.url), "utf8"),
  );
  redis = await startRedis();
  env.REDIS_URL = redis.url;
  const consumer = new AuditConsumer(new LedgerService(db));
  worker = new Worker("audit-logs", (job) => consumer.process(job), {
    connection: { url: redis.url },
  });
  await worker.waitUntilReady();
  vi.stubGlobal("fetch", (url, init) => {
    expect(new URL(url).origin).toBe("https://flow.invalid");
    return app.request(url, init, env);
  });
});

afterAll(async () => {
  vi.unstubAllGlobals();
  try {
    await worker?.close();
    await Promise.all([...producers].map((queue) => queue.close()));
  } finally {
    await redis?.stop();
    await pg.close();
  }
});

function request(path, token, method = "GET", data) {
  return app.request(
    path,
    {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
    env,
  );
}

async function issue(session, scopes) {
  const res = await request("/v1/api-keys", session, "POST", {
    name: "Flow test",
    scopes,
  });
  expect(res.status).toBe(201);
  const { key, apiKey } = (await res.json()).data;
  const sdk = new ProofLog({
    apiKey: key,
    baseUrl: "https://flow.invalid",
    retry: { maxRetries: 0 },
  });
  return { key, id: apiKey.id, sdk };
}

it("records, reads and verifies queued events with isolated workspace keys", async () => {
  expect((await app.request("/ready", {}, env)).status).toBe(200);
  expect((await app.request("/v1/me", {}, env)).status).toBe(401);
  const session = "test.a.jwt";
  const me = await request("/v1/me", session);
  const workspace = (await me.json()).data.organisation.id;
  const write = await issue(session, ["logs:write"]);
  const read = await issue(session, ["logs:read", "logs:verify"]);
  const other = await issue("test.b.jwt", ["logs:read"]);
  const event = {
    action: "project.created",
    actor: { id: "developer" },
    idempotencyKey: "first",
  };

  const keys = await request("/v1/api-keys", session);
  expect(await keys.text()).not.toContain(write.key);
  expect((await request("/v1/entries", write.key)).status).toBe(403);
  expect((await request("/v1/verify", write.key)).status).toBe(403);
  expect(
    (await request("/v1/verify?organisationId=" + workspace, session)).status,
  ).toBe(200);
  expect((await request("/v1/ingest", read.key, "POST", event)).status).toBe(
    403,
  );
  expect((await request("/v1/ingest", "invalid", "POST", event)).status).toBe(
    401,
  );
  expect((await request("/v1/ingest", write.key, "POST", {})).status).toBe(400);
  expect(
    (await request("/v1/entries?organisationId=" + workspace, other.key))
      .status,
  ).toBe(403);
  expect(
    (await request("/v1/api-keys/" + write.id, "test.b.jwt", "DELETE")).status,
  ).toBe(404);

  expect((await write.sdk.ingest(workspace, event)).status).toBe("enqueued");
  await Promise.all(
    ["second", "third"].map((idempotencyKey) =>
      write.sdk.ingest(workspace, { ...event, idempotencyKey }),
    ),
  );
  const batch = ["fourth", "fifth"].map((idempotencyKey) => ({
    ...event,
    idempotencyKey,
  }));
  const otherWorkspace = (await (await request("/v1/me", "test.b.jwt")).json())
    .data.organisation.id;
  const writerB = await issue("test.b.jwt", ["logs:write"]);
  await worker.pause();
  try {
    await write.sdk.ingest(workspace, batch[0]);
    const original = globalThis.fetch;
    const retrying = new ProofLog({
      apiKey: write.key,
      baseUrl: "https://flow.invalid",
      retry: { maxRetries: 1, delay: 1 },
    });
    let attempts = 0;
    try {
      globalThis.fetch = async (...args) => {
        const response = await original(...args);
        if (++attempts === 1 && response.ok)
          throw new TypeError("Lost response");
        return response;
      };
      await retrying.ingestBatch(workspace, batch);
      expect(attempts).toBe(2);
    } finally {
      globalThis.fetch = original;
    }
    await writerB.sdk.ingest(otherWorkspace, batch[1]);
  } finally {
    await worker.resume();
  }

  await vi.waitFor(
    async () => {
      expect((await read.sdk.getEntries(workspace)).data).toHaveLength(5);
    },
    { timeout: 10000, interval: 150 },
  );

  const page = await read.sdk.getEntries(workspace, {
    limit: 2,
    order: "desc",
  });
  expect(page.hasMore).toBe(true);
  const next = await read.sdk.getEntries(workspace, {
    limit: 2,
    cursor: page.data[1].sequence,
    order: "desc",
  });
  expect(next.data.map((row) => row.sequence)).toEqual([3, 2]);
  const replay = await write.sdk.ingest(workspace, event);
  expect(replay).toMatchObject({ status: "completed", sequence: 1 });
  const rows = (await read.sdk.getEntries(workspace, { order: "asc" })).data;
  expect(rows.map((row) => row.sequence)).toEqual([1, 2, 3, 4, 5]);
  expect(rows[0].actor.id).toBe("developer");
  for (const [i, row] of rows.slice(1).entries())
    expect(row.previousHash).toBe(rows[i].hash);
  expect(await read.sdk.verify(workspace)).toMatchObject({
    valid: true,
    totalEntries: 5,
  });
  const dashboard = await request(
    "/v1/entries?organisationId=" + workspace,
    session,
  );
  expect((await dashboard.json()).data.data).toHaveLength(5);
  expect(
    (await (await request("/v1/entries", other.key)).json()).data.data,
  ).toMatchObject([{ sequence: 1 }]);
  const search = await request(
    "/v1/entries?q=developer&category=project&summary=1&cursor=4",
    read.key,
  );
  expect(await search.json()).toMatchObject({
    data: {
      summary: { total: 5, actors: 1, categories: ["project"] },
      data: [{ sequence: 3 }, { sequence: 2 }, { sequence: 1 }],
    },
  });
  const directEnv = { ...env, ENABLE_DIRECT_INGESTION: "true" };
  const direct = () =>
    app.request(
      "/v1/ingest",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + writerB.key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(event),
      },
      directEnv,
    );
  const writes = await Promise.all([direct(), direct()]);
  for (const res of writes)
    expect(await res.json()).toMatchObject({
      data: { sequence: 2, status: "completed" },
    });

  expect(
    (await request("/v1/api-keys/" + write.id, session, "DELETE")).status,
  ).toBe(200);
  expect(
    (
      await request("/v1/ingest", write.key, "POST", {
        ...event,
        idempotencyKey: "revoked",
      })
    ).status,
  ).toBe(401);
  await pg.exec(
    "UPDATE audit_logs SET action = 'fixture.changed' WHERE sequence = 2",
  );
  expect(await read.sdk.verify(workspace)).toMatchObject({
    valid: false,
    tamperedAt: 2,
  });
});

// Run after building the SDK. Only a loopback server receives the synthetic key.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("the quickstart distinguishes a commit from a queue acknowledgement", async (t) => {
  const requests = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    requests.push({
      path: req.url,
      headers: req.headers,
      event: JSON.parse(body),
    });
    if (requests.length === 4) {
      res.writeHead(401).end("synthetic-write-key");
      return;
    }
    const data =
      requests.length <= 2
        ? { status: "completed", sequence: 7, hash: "fixture" }
        : { status: "enqueued" };
    res.end(JSON.stringify({ success: true, data: { received: true, ...data } }));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());

  for (const [exit, message] of [
    [0, /ledger recorded/],
    [0, /ledger recorded/],
    [2, /queued the event/],
    [1, /request failed/],
  ]) {
    const child = spawn(
      process.execPath,
      [fileURLToPath(new URL("./first-event.mjs", import.meta.url))],
      {
        env: {
          PROOFLOG_API_URL: `http://127.0.0.1:${server.address().port}`,
          PROOFLOG_WORKSPACE_ID: "workspace",
          PROOFLOG_API_KEY: "synthetic-write-key",
          PROOFLOG_EVENT_ID: "repeatable-event",
        },
        timeout: 15000,
      },
    );
    let output = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.on("data", (chunk) => {
        output += chunk;
      });
    }
    const [code] = await once(child, "close");
    assert.equal(code, exit, output);
    const records = output.trim().split("\n").map(line => JSON.parse(line));
    const outcome = records.find(record => message.test(record.message));
    assert.equal(outcome.eventId, "repeatable-event");
    assert.equal(outcome.sequence, exit === 0 ? 7 : undefined);
    assert.equal(outcome.level, exit === 1 ? "error" : "info");
    assert.doesNotMatch(output, /synthetic-write-key/);
  }
  assert.equal(requests.length, 4);
  assert.deepEqual(requests[0].event, requests[1].event);
  assert.equal(requests[0].event.idempotencyKey, "repeatable-event");
  assert.equal(requests[0].headers["x-org-id"], "workspace");
  assert.equal(requests[0].headers.authorization, "Bearer synthetic-write-key");
  assert.equal(requests[0].path, "/v1/ingest");
});

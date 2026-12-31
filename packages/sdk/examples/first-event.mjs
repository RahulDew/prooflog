import { randomUUID } from "node:crypto";
import { ProofLog } from "@prooflog/node";

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} before running this example`);
  return value;
}

const endpoint = new URL(required("PROOFLOG_API_URL"));
if (
  endpoint.protocol !== "https:" &&
  !(
    endpoint.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(endpoint.hostname)
  )
) {
  throw new Error("Use HTTPS or a local development server");
}
const workspace = required("PROOFLOG_WORKSPACE_ID");
const log = new ProofLog({
  apiKey: required("PROOFLOG_API_KEY"),
  baseUrl: endpoint.origin,
});

const eventId = process.env.PROOFLOG_EVENT_ID?.trim() || randomUUID();
const started = Date.now();
function report(level, message, sequence) {
  console[level](JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    module: "[SDK]",
    message,
    workspaceId: workspace,
    eventId,
    sequence,
    durationMs: Date.now() - started,
  }));
}

report("info", "The SDK is sending a project.created event. Reuse this event ID for retries.");
try {
  const result = await log.ingest(workspace, {
    action: "project.created",
    actor: { id: "quickstart-developer" },
    target: { type: "project", id: eventId },
    idempotencyKey: eventId,
  });
  if (result.received === true && result.status === "completed" && Number.isSafeInteger(result.sequence) && result.sequence > 0 && typeof result.hash === "string" && result.hash.trim()) {
    report("info", "The ledger recorded the project.created event.", result.sequence);
  } else if (result.received === true && result.status === "enqueued") {
    report("info", "The API queued the event. Check Audit logs before verifying.");
    process.exitCode = 2;
  } else {
    report("error", "The API did not confirm delivery. Check Audit logs before retrying.");
    process.exitCode = 1;
  }
} catch {
  // SDK errors can include raw response bodies.
  report("error", "The request failed. Check API readiness and the workspace key before retrying.");
  process.exitCode = 1;
}

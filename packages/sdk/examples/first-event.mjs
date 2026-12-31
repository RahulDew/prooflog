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
console.log("Event ID for retries", eventId);
const result = await log.ingest(workspace, {
  action: "project.created",
  actor: { id: "quickstart-developer" },
  target: { type: "project", id: eventId },
  idempotencyKey: eventId,
});

if (
  result.status === "completed" &&
  Number.isSafeInteger(result.sequence) &&
  result.hash
) {
  console.log(`Recorded project.created at #${result.sequence}`);
} else if (result.status === "enqueued") {
  console.log("Queued. Check Audit logs for the event before verifying.");
  process.exitCode = 2;
} else {
  throw new Error("The API did not confirm a recorded event");
}

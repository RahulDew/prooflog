import { Queue } from "bullmq";

// Worker sockets belong to a single request. Never reuse them across requests.
export async function withAuditQueue<T>(
  url: string,
  operation: (queue: Queue) => Promise<T>,
) {
  if (!url || !["redis:", "rediss:"].includes(new URL(url).protocol)) {
    throw new Error("Invalid Redis configuration");
  }
  const queue = new Queue("audit-logs", {
    connection: {
      url,
      connectTimeout: 3000,
      commandTimeout: 4000,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    },
    skipWaitingForReady: true,
    skipVersionCheck: true,
  });
  // Report failures through the request without logging the connection URL.
  queue.on("error", () => {});
  try {
    return await operation(queue);
  } finally {
    await queue.disconnect().catch(() => {});
  }
}

export async function auditJob(
  organisationId: string,
  apiKeyId: string | undefined,
  body: import("../schemas/ingest.schema").IngestRequest,
) {
  // Keep the same key across worker retries, even for unkeyed HTTP requests.
  const idempotencyKey = body.idempotencyKey || crypto.randomUUID();
  const bytes = new TextEncoder().encode(JSON.stringify([organisationId,idempotencyKey]));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
  const jobId = "audit-" + Array.from(digest, byte => byte.toString(16).padStart(2,"0")).join("");
  return {
    name: "ingest",
    data: { organisationId, apiKeyId, body: { ...body, idempotencyKey } },
    opts: {
      jobId,
      attempts: 4,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: true,
      removeOnFail: true,
    },
  };
}

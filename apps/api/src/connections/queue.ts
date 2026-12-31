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

export function auditJob(
  organisationId: string,
  apiKeyId: string | undefined,
  body: import("../schemas/ingest.schema").IngestRequest,
) {
  // Keep the same key across worker retries, even for unkeyed HTTP requests.
  const idempotencyKey = body.idempotencyKey || crypto.randomUUID();
  return {
    name: "ingest",
    data: { organisationId, apiKeyId, body: { ...body, idempotencyKey } },
    opts: {
      jobId: `audit-${encodeURIComponent(organisationId)}-${encodeURIComponent(idempotencyKey)}`,
      attempts: 4,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: true,
      removeOnFail: { age: 86400, count: 1000 },
    },
  };
}

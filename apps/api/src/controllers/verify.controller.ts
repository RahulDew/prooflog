import { logEvent } from "../log-event";
import type { Context } from "hono";
import type { AppEnv } from "../config/env";
import { getDb } from "../connections/db";
import { verifyOrgChain } from "../services/audit.service";
import { HttpStatus } from "../config/http-status";

async function dispatchTamperWebhook(
  context: Parameters<typeof logEvent>[0],
  webhookUrl: string,
  payload: Record<string, unknown>,
) {
  try {
    const response = await fetch(webhookUrl, {
      signal: AbortSignal.timeout(4000),
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "audit.tamper_detected",
        ...payload,
        detectedAt: new Date().toISOString(),
      }),
    });
    await response.body?.cancel();
    if (!response.ok) {
      logEvent(
        context,
        "LEDGER",
        "The webhook rejected the integrity alert.",
        { status: response.status },
        "warn",
      );
    }
  } catch {
    logEvent(
      context,
      "LEDGER",
      "The integrity alert could not reach the webhook.",
      {},
      "warn",
    );
  }
}

export async function verifyHandler(context: Context<AppEnv>) {
  const db = getDb(context.env.DATABASE_URL);

  const organisationId = context.var.organisationId;
  if (!organisationId) {
    return context.json(
      { success: false, error: "Unauthorized: Missing organization ID" },
      HttpStatus.UNAUTHORIZED,
    );
  }

  const started = Date.now();
  const result = await verifyOrgChain(db, organisationId);
  logEvent(
    context,
    "LEDGER",
    result.valid
      ? "The ledger verification completed successfully."
      : "The ledger verification detected an integrity mismatch.",
    {
      count: result.totalEntries,
      failedSequence: result.tamperedAt,
      durationMs: Date.now() - started,
    },
    result.valid ? "info" : "warn",
  );

  // If tampering detected and webhook URL configured, trigger alert
  if (!result.valid && context.env.WEBHOOK_URL) {
    const delivery = dispatchTamperWebhook(
      {
        var: { requestId: context.var.requestId, organisationId },
        req: { method: context.req.method, routePath: context.req.routePath },
      },
      context.env.WEBHOOK_URL,
      {
        organisationId,
        tamperedAtSequence: result.tamperedAt,
        expectedHash: result.expectedHash,
        actualHash: result.actualHash,
        failedTimestamp: result.failedTimestamp,
      },
    );
    try {
      context.executionCtx.waitUntil(delivery);
    } catch {
      // Local Hono requests can run without a Worker execution context.
      await delivery;
    }
  }

  return context.json({ success: true, data: result });
}

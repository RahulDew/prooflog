import { afterEach, expect, it, vi } from "vitest";
import { ProofLog } from "../client";
import { ValidationError } from "../errors";

const sdk = new ProofLog({ apiKey: "test", retry: { maxRetries: 1, delay: 0 } });
const event = { action: "project.created", actor: { id: "test" } };

afterEach(() => { vi.unstubAllGlobals(); });

it("reuses distinct keys after an ambiguous batch response", async () => {
  const send = vi.fn()
    .mockRejectedValueOnce(new TypeError("Connection closed"))
    .mockResolvedValue(Response.json({ success: true, data: { status: "enqueued" } }));
  vi.stubGlobal("fetch", send);
  await sdk.ingestBatch("workspace", [event, event, { ...event, idempotencyKey: "existing" }]);
  expect(send).toHaveBeenCalledTimes(2);
  const body = send.mock.calls[0][1].body;
  expect(send.mock.calls[1][1].body).toBe(body);
  const { events } = JSON.parse(body);
  expect(events[0].idempotencyKey).toBeTruthy();
  expect(events[1].idempotencyKey).toBeTruthy();
  expect(events[0].idempotencyKey).not.toBe(events[1].idempotencyKey);
  expect(events[2].idempotencyKey).toBe("existing");
  expect(event).not.toHaveProperty("idempotencyKey");
});

it("rejects invalid batches before submitting any events", async () => {
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  const keyed = { ...event, idempotencyKey: "same" };
  for (const batch of [[], Array(101).fill(event), [keyed, keyed], [{ ...event, idempotencyKey: "" }]]) {
    await expect(sdk.ingestBatch("workspace", batch)).rejects.toBeInstanceOf(ValidationError);
  }
  expect(send).not.toHaveBeenCalled();
});

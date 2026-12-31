import { expect, it } from "vitest";
import { auditJob, withAuditQueue } from "../connections/queue";

const event = {
  action: "project.created",
  actor: { id: "dev" },
  idempotencyKey: "same:key",
};

it("scopes stable BullMQ job IDs to the workspace and escapes reserved separators", () => {
  const job = auditJob("a", "key", event);
  expect(job.opts.jobId).toBe(auditJob("a", "other", event).opts.jobId);
  expect(job.opts.jobId).not.toBe(auditJob("b", "key", event).opts.jobId);
  expect(job.opts.jobId).not.toContain(":");
  expect(job.opts.attempts).toBe(4);
});

it("keeps a distinct durable retry key per unkeyed submission", () => {
  const make = () =>
    auditJob("a", "key", { ...event, idempotencyKey: undefined });
  const job = make();
  expect(job.data.body.idempotencyKey).toBeTruthy();
  expect(job.opts.jobId).not.toBe(make().opts.jobId);
});

it("rejects a REST URL before opening a queue connection", async () => {
  await expect(
    withAuditQueue("https://example.com", async () => 0),
  ).rejects.toThrow("Redis");
});

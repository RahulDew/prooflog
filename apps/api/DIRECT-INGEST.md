# Direct ingestion for the one-day demo

With `ENABLE_DIRECT_INGESTION=true`, the Worker commits a single event to Neon before replying. No Redis connection or background consumer is required. This adds database latency to the request. Queue mode remains the default when the setting is `false` or absent.

## Before enabling

- Confirm the test database has the [audit log schema](../../packages/db/src/db/schema/audit_logs.ts), including both unique constraints on workspace plus sequence and workspace plus idempotency key. They are necessary for concurrent writes.
- Use the API with the workspace selector checks in [PR #27](https://github.com/RahulDew/prooflog/pull/27). Keep the Clerk bindings, database secret and allowed origins in Cloudflare.
- Drain outstanding queue jobs and pause other writers before changing modes. Save the last working Worker version and its bindings.

## Enable and verify

After merging, set the Worker text variable `ENABLE_DIRECT_INGESTION` to `true` in Cloudflare. Run these commands from the repository root.

```sh
pnpm --filter @prooflog/api exec wrangler deploy --keep-vars
curl -fsS https://prooflog-api.rahul-9c0.workers.dev/ready
```

Expect HTTP 200, database up and Redis marked `not_required`. This checks connectivity only. Confirm the actual write in a disposable test workspace.

1. Create a key with `logs:write`. Keep it on your server. Use the dashboard workspace ID as `X-Org-Id` and the key as a bearer token.
2. POST the JSON below to `/v1/ingest` twice with the same key. Use a new idempotency key for each independent test run.
3. Expect HTTP 200, `data.status = completed` and identical sequence and hash on replay. Search the dashboard for one entry, refresh, then run verification.
4. Repeat with another action and the same idempotency key. Expect HTTP 409. Revoke the key and confirm a new request is denied.

```json
{
  "action": "invoice.paid",
  "actor": { "id": "demo-user" },
  "idempotencyKey": "demo-payment-001"
}
```

The updated SDK generates a key once per hosted single-event call when omitted. For retries across calls or process restarts, supply your own stable key. Raw requests without a key can create duplicates. After four competing append attempts the API returns 503. Retry with the same key. Direct mode rejects batches with 422 before writing.

## Rollback

Pause writes, restore the saved Worker version and bindings, and verify readiness again. To use queue mode, configure Redis and start the matching consumer first. A 202 response means queued. Check that the entry appears before treating it as committed.

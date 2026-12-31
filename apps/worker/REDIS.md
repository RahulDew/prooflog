# Run the ProofLog queue

Use a separate Redis database per environment. Choose a region near Postgres and the worker. Require Redis 6.2 or newer, TCP with TLS, persistence, Lua scripts, blocking commands and a no-eviction policy. Check connection and command quotas before using a free plan. BullMQ polls even when idle.

## Set up the two services

1. In the Redis provider console, copy the TLS connection URI beginning with `rediss://`. A REST endpoint or token cannot connect BullMQ. Store the URI as a secret. Never put it in Vite, the repository or logs.
2. Create a continuously running background service with the repository root as its working directory. Use Node 22 and pnpm 10.30.1. Install with `pnpm install --frozen-lockfile` including development dependencies for tsx. Start with `pnpm --filter @prooflog/worker start`. Disable sleep and HTTP health checks. Start with one replica.
3. Give this service `DATABASE_URL` for the migrated Neon database and `REDIS_URL` for the queue. Use the same database and Redis instance as the API. Check the startup logs and watch for reconnect errors.
4. In Cloudflare Workers, open the API worker settings and save the same `REDIS_URL` as a secret. Preserve the existing database and Clerk secrets. Leave `ENABLE_DIRECT_INGESTION` unset or false when using the queue. Deploy the API revision with these settings.

## Acceptance check

- Request `GET /ready`. A 200 confirms the database and queue respond. It cannot prove the consumer is running.
- Use the [Node quickstart](../../packages/sdk/README.md) with a disposable workspace and write key. HTTP 202 means queued. Check the worker logs and find the target ID in Audit logs. Reload and verify the chain.
- Repeat with the same ID and confirm a single row. Use a different workspace with its own key and confirm the same ID can be recorded there independently.
- Revoke the test keys. Confirm rejected requests create no rows.

## Recovery

The producer sets four total attempts with exponential delays starting at one second. Completed jobs are removed. BullMQ lazily prunes failed jobs using a one-day age limit and a 1,000-job cap. Treat queue data as sensitive. Monitor failed jobs and waiting age. After fixing the underlying issue, retry the failed job using BullMQ Job.retry(). Submitting the same ID while a failed job still exists can be deduplicated.

Keep stable client idempotency keys for HTTP retries, including every batch item. A timeout can occur after delivery. If rolling back, pause new submissions and drain pending work before stopping the worker. Keep the same Redis database until all outstanding jobs have been reconciled.

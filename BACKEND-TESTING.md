# ProofLog backend testing

## Run the local flow

Use Node 22.12+ and the repository's pnpm version. Install Redis 6.2+ so the `redis-server` binary is on PATH. No running Redis service, Clerk account or database credentials are required.

From the repository root on the branch under review, run

```bash
redis-server --version
pnpm install --frozen-lockfile
pnpm --filter @prooflog/api run test:flow
```

Expect one passing flow test. It creates a temporary password-protected Redis process on loopback and an in-memory PostgreSQL database. It uses the repository SDK, Hono routes, BullMQ and the worker's consumer and ledger service. Clerk identity is simulated and SDK fetch calls go directly to Hono. The SQL fixture covers the relevant tables only.

| Check | Expected result |
| --- | --- |
| Readiness and sign-in | Ready returns 200. Missing session returns 401. |
| Key lifecycle | Create write and read/verify keys. Listing hides the secret. Revoked writes return 401. |
| Workspace boundaries | Another workspace sees no entries, cannot read the first workspace and cannot revoke its key. |
| Delivery | One single event, two concurrent events and a two-event batch produce five linked rows. |
| Replay and pagination | A repeated key returns the original sequence. Cursor pages contain distinct rows. |
| Verification | All five entries verify. An edit in the disposable database triggers a mismatch at entry 2. |

If Redis fails to start, check the executable version and local socket permissions. The test never uses your configured Redis URL. Keep fixture edits confined to the disposable database.

## Check the dashboard manually

Use a disposable development workspace with synthetic events. This step requires the real development services. Keep secret values out of the browser, screenshots and git.

1. Set the test database URL in `packages/db/.env`. Review the target and schema diff before using `pnpm --filter @prooflog/db run push`. Use a migrated Neon development database for the API and worker.
2. Use `apps/api/.dev.vars.example` as a template for `apps/api/.dev.vars`. Set the same `DATABASE_URL` and `REDIS_URL` in `apps/worker/.env`. Use the Clerk development instance for authentication. Keep direct ingestion disabled for this test.
3. In `apps/dashboard/.env.local`, set the Clerk publishable key, `VITE_API_URL=http://localhost:8787` and `VITE_WEB_URL=http://localhost:5173`. Include the local browser origins in the API's allowed origins.
4. Start the apps with `pnpm run dev:all`. Confirm the worker starts. Check the API with `curl -i http://localhost:8787/ready`. A 200 alone cannot confirm delivery.
5. Sign in at http://localhost:5174. Copy the workspace ID from Settings. Create a disposable write key. Send the README example from your backend with the local API origin and a fresh event ID. Wait for the event in Audit logs, reload and verify the chain.
6. Retry the same event ID. Confirm a single row. Switch workspaces and confirm the previous workspace's data clears. Switch back, revoke the key and retry with a new event ID. Expect 401 and no new row.

For a hosted release, repeat the manual checks against the deployed revision. Record the revision and test outcome in [progress.md](progress.md). See the [deployment guide](deployment_guide.md) for rollback.

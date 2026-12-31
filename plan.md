# ProofLog one-day MVP plan

**Target by hour 24** — A developer signs in, creates a workspace key, sends a real event through the Node SDK, finds it in the dashboard and verifies the chain. The demo uses test data and Clerk Development.

[Progress and release checklist](progress.md) · [Deployment guide](deployment_guide.md) · [Earlier long-term roadmap](https://github.com/RahulDew/prooflog/blob/8feb05a51d9b12a93fd10cbfd8c07bb701e59e83/plan.md)

## Schedule

Hours are elapsed from kickoff. Move on early when a check passes. Track actual results in [progress.md](progress.md). Use a separate branch and PR targeting main for each change.

| Hours | Work | Exit check |
| --- | --- | --- |
| 0–2 | Sign in on Pages and load two test workspaces | Each session sees its own workspace. Switching clears the previous data. |
| 2–4 | Create, copy and revoke scoped keys | A write key cannot read logs. A revoked key cannot submit events. |
| 4–7 | Choose and test a single-event ingestion path | One SDK request produces a committed row. Repeating it produces no duplicate. |
| 7–9 | Check ordering and verification | Concurrent writes form one chain per workspace. Verification detects a changed record in a disposable fixture. |
| 9–11 | Connect dashboard reads and search | Find the recorded event by action, confirm actor and sequence, then reload. |
| 11–13 | Run the SDK from a clean Node app | The documented example works with the hosted API and a fresh test key. |
| 13–15 | Repeat the full flow and test failure cases | Invalid, revoked and cross-workspace requests fail without writing data. |
| 15–17 | Deploy the tested revision and repeat the checks | Record the deployed revision, results and rollback version. |
| 17–24 | Reserve for fixes, retesting and handoff | Decide whether to share the demo using the checklist. Freeze new features. |

## Ingestion decision by hour 4

The [hosted controller](apps/api/src/controllers/ingest.controller.ts) queues events in Redis through BullMQ. The [NestJS consumer](apps/worker/src/queue) must run separately. A queued response alone cannot prove that a row exists.

1. If Redis and a consumer are available, keep the queue and confirm completion through the entries API.
2. Otherwise, evaluate the existing [direct write service](apps/api/src/services/audit.service.ts) behind an explicit API configuration for single events. This is proposed work. Keep authentication, workspace scoping, validation and rate limits on the API. Keep database credentials on the server.
3. In direct mode, report success only after commit. Test simultaneous writes and repeated idempotency keys against the [database constraints](packages/db/src/db/schema/audit_logs.ts). Bound retries and surface write failures. Check SDK response handling, latency and readiness for the selected mode. Explicitly reject unavailable batch ingestion.
4. If neither path passes, keep hosted ingestion blocked. Demonstrate read-only test fixtures separately and record what failed. Never label sample data as a successful SDK write.

## After the demo

Schedule batch delivery, queue recovery and load tests, advanced BYODB, exports, analytics and UI polish separately. Before a public launch, configure owned domains and production Clerk, rotate exposed credentials, review tenant isolation and verify backups and monitoring.

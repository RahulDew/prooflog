# ProofLog MVP progress

**Release decision — blocked on hosted ingestion.** The last live check confirmed database connectivity. A developer still needs to complete the [one-day plan](plan.md) with a real test event.

## Baseline after [PR #24](https://github.com/RahulDew/prooflog/pull/24)

| Area | Last observed result | Still to prove |
| --- | --- | --- |
| [Website](https://prooflog.pages.dev) and [dashboard login](https://prooflog-dashboard.pages.dev/login) | Both returned HTTP 200. Both builds use the same Clerk development instance. | Check Sign in, Dashboard and sign-out across the two sites. Confirm the dashboard returns to the correct Pages URL. |
| Worker API v1.0.0 | The dashboard origin received CORS headers. A request without credentials to /v1/me returned 401. | Confirm a signed-in request returns the expected workspace. |
| Neon Postgres | The health probe passed SELECT 1. | Confirm tables, unique constraints and workspace writes. |
| Hosted ingestion | The API reported missing REDIS_URL. Both /health and /ready returned 503. | Prove a write through the chosen [ingestion path](plan.md#ingestion-decision-by-hour-4). |
| Automated tests | Previous local run passed 52 API, 8 crypto, 11 SDK and 10 worker tests. | Rerun after changes and test against the deployed services. |

## Release checklist

Check each item only after observing the result. Use a disposable workspace and synthetic data.

- [ ] Sign in, switch workspaces and sign out. No stale workspace data remains.
- [ ] Create a scoped key. Verify the full key appears only once.
- [ ] Submit a single event with a unique idempotency key using the hosted SDK. Find the committed row after refresh.
- [ ] Retry the same request and confirm one row. Send concurrent distinct events and confirm ordered, unique sequences.
- [ ] Search for the event in the dashboard and verify the chain. Confirm an altered test fixture fails verification.
- [ ] Deny requests with insufficient scopes, another workspace ID or a revoked key.
- [ ] Check readiness, rerun tests and repeat the flow on the deployed revision. Revoke test keys.

## Handoff

Record evidence here as checks pass. Exclude tokens, connection strings and personal data.

| Check | Branch or PR | Deployed revision | Evidence or blocker |
| --- | --- | --- | --- |
| Session navigation | [#24](https://github.com/RahulDew/prooflog/pull/24) | Confirm in Pages | Signed-in navbar tested locally with a mock session |
| Hosted event round trip | Pending | Pending | Queue dependency missing |
| Release decision | Pending | Pending | Complete the checklist first |

[Deployment checks](deployment_guide.md) · [Earlier progress notes](https://github.com/RahulDew/prooflog/blob/8feb05a51d9b12a93fd10cbfd8c07bb701e59e83/progress.md)

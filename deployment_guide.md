# Deploy and check the ProofLog demo

Use this guide with the [one-day plan](plan.md) and [release checklist](progress.md). The two Cloudflare Pages sites use Clerk Development. Use synthetic data only.

## Preflight

Run from the repository root with Node 22.12+ and pnpm. Check the target account and save the current deployment IDs for rollback.

```sh
git switch main
git pull --ff-only origin main
pnpm install --frozen-lockfile
pnpm --filter @prooflog/api exec wrangler whoami
pnpm --filter @prooflog/api exec wrangler secret list
```

Check the API Worker settings in Cloudflare. The secret list shows names only. Plain text variables appear separately in Settings.

| Setting | Purpose |
| --- | --- |
| DATABASE_URL | Neon test database with the [ProofLog schema](packages/db/src/db/schema). Review schema changes before applying them. |
| CLERK_SECRET_KEY or CLERK_JWT_KEY | Verify tokens from the same development instance as the dashboard. |
| ALLOWED_ORIGINS | Set to `https://prooflog-dashboard.pages.dev,https://prooflog.pages.dev` without trailing slashes. |
| REDIS_URL | Required for the current BullMQ ingestion path. Configure the same queue and database on the separate NestJS worker. |

Keep credentials in the relevant service's secret store. Never put database URLs, API keys or Clerk secret keys in Vite variables. Rotate credentials that have been shared.

## Test and deploy

```sh
pnpm --filter @prooflog/api test &&
pnpm --filter @prooflog/crypto test &&
pnpm --filter @prooflog/node test &&
pnpm --filter @prooflog/worker test --runInBand &&
pnpm --filter @prooflog/api exec wrangler deploy --dry-run
```

After reviewing the dry run, deploy the API while preserving dashboard-managed variables.

```sh
pnpm --filter @prooflog/api exec wrangler deploy --keep-vars
```

Deploying the API does not start the NestJS consumer. For queued ingestion, confirm the consumer is processing the `audit-logs` queue before testing writes.

Set these values in the ignored `apps/dashboard/.env.production` file. Replace the placeholder with the Clerk development publishable key.

```dotenv
VITE_CLERK_PUBLISHABLE_KEY=pk_test_REPLACE_ME
VITE_WEB_URL=https://prooflog.pages.dev
VITE_API_URL=https://prooflog-api.rahul-9c0.workers.dev
```

Follow the [connected Pages deployment steps](apps/web/PUBLIC-LAUNCH.md#connect-the-two-pages-sites-for-development-testing). Deploy the dashboard before the website. Use `build:connected` to show session-aware navigation. The standalone `build:public` hides account links.

## Verify the release

```sh
api=https://prooflog-api.rahul-9c0.workers.dev
for path in health ready v1/me; do
  curl -sS -o /dev/null -w "$path HTTP %{http_code}\\n" \
    -H 'Origin: https://prooflog-dashboard.pages.dev' "$api/$path"
done
```

Expect 200 on both probes and 401 on the signed-out workspace request. A 503 warrants checking the database and Redis statuses. The current Redis probe checks for a configured URL only. Confirm actual delivery with an SDK write, a dashboard read and verification.

If a release breaks login or event delivery, pause test writes and restore the affected Worker or Pages deployment using the saved version. Check configuration separately and repeat the probes. Record results in [progress.md](progress.md).

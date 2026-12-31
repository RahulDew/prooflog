# @prooflog/node

Record events from your Node.js backend and verify the links between records.

## Send your first event

Use Node.js 22 or newer and a disposable test workspace. In dashboard Settings, copy the Workspace ID. Under API keys, create a key with only `logs:write`. Keep it on the server.

From the repository root, copy the [example](examples/first-event.mjs) into a clean project.

```bash
demo=$(mktemp -d)
cp packages/sdk/examples/first-event.mjs "$demo/"
cd "$demo"
npm init -y
npm install @prooflog/node@0.1.2
printf '.env\n' >> .gitignore
```

Create a private `.env` in that directory. Use the trusted API origin for your deployment, without a path. For a local Worker use `http://127.0.0.1:8787`. Check that ingestion is enabled before running the example.

```dotenv
PROOFLOG_API_URL=https://prooflog-api.rahul-9c0.workers.dev
PROOFLOG_WORKSPACE_ID=replace-with-workspace-id
PROOFLOG_API_KEY=replace-with-test-key
```

```bash
node --env-file=.env first-event.mjs
```

The script writes JSON lines with a synthetic `eventId` before sending the request. Save it for retries. To repeat the same event, replace the placeholder below with that ID.

```bash
PROOFLOG_EVENT_ID=replace-with-event-id node --env-file=.env first-event.mjs
```

- **Recorded** means the API returned a sequence and hash. Both attempts should show the same sequence.
- **Queued** means the worker still needs to process the event. The example exits with code 2. Check the consumer before retrying.
- **Request failed** means the write is unconfirmed. Check the workspace, key scope and API readiness. Reuse the original event ID after a timeout.

Open Audit logs in the same workspace, find `project.created` and match the target ID to the printed ID. Reload and confirm a single row. Run **Verify audit trail** on Overview. Revoke the test key after the check.

The published 0.1.2 client supports this write example. Hosted reads via `getEntries` require the repository version. Use the dashboard for inspection with a write-only key.

## API

### `new ProofLog(config)`

At least one of `apiKey` or `databaseUrl` must be provided.

| Option | Type | Required | Description |
|---|---|---|---|
| `apiKey` | `string` | ❌ | API key for hosted API ingestion & verification |
| `databaseUrl` | `string` | ❌ | PostgreSQL connection string for direct DB access |
| `baseUrl` | `string` | ❌ | Custom base URL for hosted API (default: `https://api.prooflog.dev`) |

### `log.ingest(organisationId, options)`

| Option | Type | Required | Description |
|---|---|---|---|
| `action` | `string` | ✅ | Event name e.g. `user.login` |
| `actor` | `{ id: string, ...}` | ✅ | Who performed the action |
| `target` | `object` | ❌ | What was acted upon |
| `metadata` | `object` | ❌ | Extra context e.g. IP, userAgent |
| `idempotencyKey` | `string` | ❌ | Unique key to guarantee request idempotency under retries |
| `chainVersion` | `number` | ❌ | Ledger chain structure version (defaults to `1`) |
| `hashAlgorithm` | `'sha384' \| 'sha512'` | ❌ | CNSA 2.0-aligned hashing algorithm for block linkage (defaults to `'sha384'`) |

Hosted writes return `status` with either `enqueued` or `completed`. Completed writes include `sequence` and `hash`.

### `log.verify(organisationId)`

Checks the chain and returns the following result. Hosted requests require `logs:verify`.

```typescript
{
  valid: boolean          // true if chain is intact
  totalEntries: number    // entries verified
  tamperedAt?: number     // sequence number where tampering detected
  reason?: string         // human readable explanation
  expectedHash?: string   // recomputed hash expected at failure point
  actualHash?: string     // actual invalid hash stored in record
  failedTimestamp?: string // ISO timestamp of the failed block
}
```

### `log.getEntries(organisationId, options)`

Reads a page from the database or the hosted API with a `logs:read` key in the repository version.

| Option | Type | Required | Description |
|---|---|---|---|
| `limit` | `number` | ❌ | Max entries to return (default `50`) |
| `cursor` | `number` | ❌ | Sequence number to paginate after |
| `order` | `'asc' \| 'desc'` | ❌ | Sort direction (default `'desc'`) |

Returns `{ data: AuditLogEntry[], hasMore: boolean }`.

## How it works

Each entry links to the previous hash. Verification recomputes those links and reports the first mismatch. Keep a trusted copy of the last known hash if you need to detect a truncated history.
Each log entry stores a SHA-384 (default) or SHA-512 hash computed from its own data plus the previous entry's hash — forming a chain. Modifying any historical entry breaks every subsequent hash, making tampering instantly detectable.

## License

MIT

### Retrying batches

Supply a unique, nonempty idempotency key of at most 256 UTF-8 bytes per event.
Repeated keys within one batch now fail validation in both delivery modes.
Automatic HTTP retries reuse generated keys. For a new call after a timeout or
partial write, reuse your own original keys. The same key may be used in
different workspaces. The batch field `submittedCount` replaces `enqueuedCount`
and includes jobs Redis may already have pending. Check the ledger for completion.

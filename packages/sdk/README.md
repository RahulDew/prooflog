# @prooflog/node

Cryptographically tamper-proof audit logging for Node.js.

Every audit log entry is SHA-384 (or SHA-512) hash-chained — if anyone modifies a historical record, 
the chain breaks and verification fails instantly.

## Install

```bash
npm install @prooflog/node
```



## Usage

```typescript
import { ProofLog } from '@prooflog/node'

const log = new ProofLog({
  apiKey: process.env.PROOFLOG_API_KEY,
})

// Log an event
await log.ingest('your-org-id', {
  action: 'user.login',
  actor: { id: 'usr_123', email: 'alice@example.com' },
  target: { id: 'proj_456', type: 'project' },
  metadata: { ip: '203.0.113.4' }
})

// Verify chain integrity
const result = await log.verify('your-org-id')
console.log(result)
// { valid: true, totalEntries: 42 }

// Fetch logs (Note: getEntries requires databaseUrl configuration)
const logDb = new ProofLog({
  databaseUrl: process.env.DATABASE_URL,
})
const logs = await logDb.getEntries('your-org-id', { limit: 10, order: 'desc' })
console.log(logs.data)
```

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

Returns `{ sequence, hash }`.

### `log.verify(organisationId)`

Recomputes every hash in the chain and returns:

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

Fetches logs from the database, ready to be displayed in a UI.

| Option | Type | Required | Description |
|---|---|---|---|
| `limit` | `number` | ❌ | Max entries to return (default `50`) |
| `cursor` | `number` | ❌ | Sequence number to paginate after |
| `order` | `'asc' \| 'desc'` | ❌ | Sort direction (default `'desc'`) |

Returns `{ data: AuditLogEntry[], hasMore: boolean }`.

## How it works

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

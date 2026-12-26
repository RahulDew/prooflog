import type { ApiKeyScope, ScopeOption } from "../types/dashboard.types";

export const DEFAULT_API_KEY_SCOPES: ApiKeyScope[] = [
  "logs:write",
  "logs:read",
  "logs:verify",
];

export const API_KEY_SCOPE_OPTIONS: ScopeOption[] = [
  {
    id: "logs:write",
    label: "logs:write",
    description: "Ingest single and batch audit events",
  },
  {
    id: "logs:read",
    label: "logs:read",
    description: "Fetch paginated audit log entries",
  },
  {
    id: "logs:verify",
    label: "logs:verify",
    description: "Run hash-chain integrity verification",
  },
];

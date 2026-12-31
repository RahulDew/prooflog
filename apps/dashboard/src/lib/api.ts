import { API_BASE_URL } from "../constants/config.constants";

export interface ApiVerifyResponse {
  valid: boolean;
  totalEntries: number;
  tipHash?: string;
  tamperedAt?: number;
  reason?: string;
  expectedHash?: string;
  actualHash?: string;
  failedTimestamp?: string;
}

export interface ApiLogEntry {
  sequence: number;
  action: string;
  actor: {
    id: string;
    email?: string;
    ip?: string;
    role?: string;
  };
  target?: {
    id: string;
    type?: string;
  } | null;
  metadata: Record<string, unknown> | null;
  hash: string;
  previousHash: string;
  apiKeyId?: string | null;
  createdAt: string;
}

export interface ApiOrganisation {
  id: string;
  clerkOrgId: string | null;
  name: string;
  slug: string | null;
  plan: string;
  dbMode: "HOSTED" | "BYODB";
  createdAt: string;
}

export interface ApiKeyResponseItem {
  id: string;
  name: string | null;
  prefix: string;
  scopes: string[];
  status: string;
  createdByUserId?: string | null;
  revokedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export class WorkspaceSessionError extends Error {}

export async function fetchMe(token: string): Promise<{
  clerkUserId: string;
  clerkOrgId: string | null;
  role: string | null;
  organisation: ApiOrganisation;
}> {
  const res = await fetch(`${API_BASE_URL}/v1/me`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });
  if (res.status === 401) throw new WorkspaceSessionError();
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    error?: string;
    data?: {
      clerkUserId: string;
      clerkOrgId: string | null;
      role: string | null;
      organisation: ApiOrganisation;
    };
  } | null;

  if (!res.ok || !json?.success || !json.data) {
    throw new Error(json?.error || `Failed to load workspace (HTTP ${res.status})`);
  }

  return json.data;
}

export async function fetchApiKeys(token: string, workspaceId: string): Promise<ApiKeyResponseItem[]> {
  const res = await fetch(`${API_BASE_URL}/v1/api-keys`, {
    method: "GET",
    headers: { "X-Org-Id": workspaceId, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    error?: string;
    data?: { keys: ApiKeyResponseItem[] };
  } | null;

  if (!res.ok || !json?.success || !Array.isArray(json.data?.keys)) {
    throw new Error(json?.error || `Failed to load API keys (HTTP ${res.status})`);
  }

  return json.data.keys;
}

export async function createApiKeyRequest(
  token: string,
  workspaceId: string,
  payload: { operationId: string; name: string; scopes: string[]; expiresAt?: string },
): Promise<{ key: string; apiKey: ApiKeyResponseItem }> {
  const res = await fetch(`${API_BASE_URL}/v1/api-keys`, {
    method: "POST",
    headers: {
      "X-Org-Id": workspaceId,
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  });
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    error?: string;
    data?: { key: string; apiKey: ApiKeyResponseItem };
  } | null;

  if (!res.ok || !json?.success || !json.data?.key || !json.data.apiKey?.id) {
    throw new Error(json?.error || `Failed to create API key (HTTP ${res.status})`);
  }

  return json.data;
}

export async function revokeApiKeyRequest(
  token: string,
  workspaceId: string,
  id: string,
): Promise<ApiKeyResponseItem> {
  const res = await fetch(`${API_BASE_URL}/v1/api-keys/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "X-Org-Id": workspaceId, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    error?: string;
    data?: { apiKey: ApiKeyResponseItem };
  } | null;

  if (!res.ok || !json?.success || json.data?.apiKey?.id !== id || json.data.apiKey.status.toLowerCase() !== "revoked") {
    throw new Error(json?.error || `Failed to revoke API key (HTTP ${res.status})`);
  }

  return json.data.apiKey;
}

export interface LedgerSummary {
  total: number;
  last24h: number;
  actors: number;
  categories: string[];
}

export async function fetchApiAuditEntries(
  orgId: string,
  token: string,
  options: { signal?: AbortSignal; limit?: number; cursor?: number; q?: string; category?: string; summary?: boolean } = {},
): Promise<{ status?: number; reset?: number; success: boolean; data: ApiLogEntry[]; hasMore: boolean; summary?: LedgerSummary }> {
  const params = new URLSearchParams({
    organisationId: orgId,
    limit: String(options.limit ?? 50),
    order: "desc",
  });
  if (options.cursor !== undefined) params.set("cursor", String(options.cursor));
  if (options.q) params.set("q", options.q);
  if (options.category) params.set("category", options.category);
  if (options.summary) params.set("summary", "1");
  try {
    const res = await fetch(
      `${API_BASE_URL}/v1/entries?${params}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.any([AbortSignal.timeout(4000), ...(options.signal ? [options.signal] : [])]),
      },
    );

    if (!res.ok) return {success:false,data:[],hasMore:false,status:res.status,reset:Number(res.headers.get("X-RateLimit-Reset"))*1000};
    if (res.ok) {
      const json = (await res.json()) as {
        success?: boolean;
        data?: { data?: ApiLogEntry[]; hasMore?: boolean; summary?: LedgerSummary };
      };
      if (json.success && Array.isArray(json.data?.data)) {
        return {
          success: true,
          data: json.data.data,
          hasMore: !!json.data.hasMore,
          summary: json.data.summary,
        };
      }
    }
  } catch {
    // API is offline or unreachable
  }

  return { success: false, data: [], hasMore: false };
}

export async function verifyApiOrgChain(
  orgId: string,
  token: string,
): Promise<{ success: boolean; data?: ApiVerifyResponse; fromApi: boolean }> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/v1/verify?organisationId=${encodeURIComponent(orgId)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(5000),
      },
    );

    if (res.ok) {
      const json = (await res.json()) as {
        success?: boolean;
        data?: ApiVerifyResponse;
      };
      if (json.success && json.data) {
        return {
          success: true,
          data: json.data,
          fromApi: true,
        };
      }
    }
  } catch {
    // API is offline or unreachable
  }

  return { success: false, fromApi: false };
}

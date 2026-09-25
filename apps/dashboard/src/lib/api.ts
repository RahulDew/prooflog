const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8787";

export interface ApiVerifyResponse {
  valid: boolean;
  totalEntries: number;
  tipHash?: string;
  tamperedAt?: number;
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
  };
  metadata: Record<string, unknown>;
  hash: string;
  previousHash: string;
  createdAt: string;
}

/**
 * Checks if the backend API server is online and reachable.
 */
export async function checkApiHealth(): Promise<{ online: boolean; latencyMs: number }> {
  const start = performance.now();
  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(2500),
    });
    const latencyMs = Math.round(performance.now() - start);
    return { online: res.ok, latencyMs };
  } catch {
    return { online: false, latencyMs: 0 };
  }
}

/**
 * Fetches audit log entries from the backend API.
 */
export async function fetchApiAuditEntries(
  orgId: string,
  apiKey?: string,
  limit = 50,
): Promise<{ success: boolean; data: ApiLogEntry[]; fromApi: boolean }> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Org-Id": orgId,
    };

    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const res = await fetch(`${API_BASE_URL}/v1/entries?limit=${limit}`, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(3000),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data?.data)) {
        return {
          success: true,
          data: json.data.data,
          fromApi: true,
        };
      }
    }
  } catch {
    // API is offline or unreachable
  }

  return { success: false, data: [], fromApi: false };
}

/**
 * Requests the backend to execute cryptographic chain verification.
 */
export async function verifyApiOrgChain(
  orgId: string,
  apiKey?: string,
): Promise<{ success: boolean; data?: ApiVerifyResponse; fromApi: boolean }> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Org-Id": orgId,
    };

    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const res = await fetch(`${API_BASE_URL}/v1/verify`, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(4000),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return {
          success: true,
          data: json.data,
          fromApi: true,
        };
      }
    }
  } catch {
    // API is offline
  }

  return { success: false, fromApi: false };
}

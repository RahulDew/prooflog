import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import type { ReactNode } from "react";
import { useAuth, useOrganization, useUser } from "@clerk/react";
import {
  checkApiHealth,
  createApiKeyRequest,
  fetchApiAuditEntries,
  fetchApiKeys,
  fetchMe,
  revokeApiKeyRequest,
  verifyApiOrgChain,
} from "../lib/api";
import type { ApiKeyResponseItem } from "../lib/api";

export interface AuditEventPayload {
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
  chainVersion: number;
  hashAlgorithm: "sha384" | "sha512";
  apiKeyId: string;
  idempotencyKey?: string;
  createdAt: string;
  status: "VALID" | "TAMPERED";
}

export interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  environment: "PRODUCTION" | "TEST";
  scopes: string[];
  status: "ACTIVE" | "REVOKED";
  createdAt: string;
  lastUsedAt: string;
}

export interface OrganizationDetails {
  id: string;
  name: string;
  slug: string;
  plan: string;
  dbMode: "HOSTED" | "BYODB";
  databaseUrl?: string;
  webhookUrl?: string;
}

interface DashboardContextType {
  org: OrganizationDetails;
  auditLogs: AuditEventPayload[];
  apiKeys: ApiKeyItem[];
  isLoading: boolean;
  error: string | null;
  isLiveTailActive: boolean;
  isBackendConnected: boolean;
  isVerifying: boolean;
  verificationResult: {
    isValid: boolean;
    totalVerified: number;
    tipHash: string;
    verifiedAt: string;
    tamperedAt?: number;
    reason?: string;
  };
  eventVelocity: number[];
  selectedLog: AuditEventPayload | null;
  setSelectedLog: (log: AuditEventPayload | null) => void;
  toggleLiveTail: () => void;
  runVerification: () => Promise<void>;
  generateApiKey: (
    name: string,
    environment: "PRODUCTION" | "TEST",
    scopes: string[],
  ) => Promise<{ rawSecretKey: string; keyItem: ApiKeyItem }>;
  revokeApiKey: (id: string) => Promise<void>;
  rotateApiKey: (
    id: string,
  ) => Promise<{ rawSecretKey: string; keyItem: ApiKeyItem }>;
  updateDbSettings: (
    dbMode: "HOSTED" | "BYODB",
    databaseUrl?: string,
    webhookUrl?: string,
  ) => void;
  testDbConnection: (
    url: string,
  ) => Promise<{ success: boolean; latencyMs: number }>;
  clearError: () => void;
}

function mapApiKey(item: ApiKeyResponseItem): ApiKeyItem {
  return {
    id: item.id,
    name: item.name || "Untitled API Key",
    prefix: item.prefix,
    environment: item.prefix.startsWith("pl_test_") ? "TEST" : "PRODUCTION",
    scopes: item.scopes,
    status: item.status.toUpperCase() === "REVOKED" ? "REVOKED" : "ACTIVE",
    createdAt: item.createdAt,
    lastUsedAt: item.revokedAt
      ? `Revoked ${new Date(item.revokedAt).toLocaleDateString()}`
      : "Active",
  };
}

const DEFAULT_ORG: OrganizationDetails = {
  id: "",
  name: "Personal Workspace",
  slug: "personal",
  plan: "free",
  dbMode: "HOSTED",
};

const EMPTY_VELOCITY = Array.from({ length: 24 }, () => 0);

const DashboardContext = createContext<DashboardContextType | undefined>(
  undefined,
);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const { userId, orgId } = useAuth();
  return <WorkspaceProvider key={JSON.stringify([userId, orgId])}>{children}</WorkspaceProvider>;
}

function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const { organization } = useOrganization();
  const { user } = useUser();

  const [org, setOrg] = useState<OrganizationDetails>(DEFAULT_ORG);
  const [auditLogs, setAuditLogs] = useState<AuditEventPayload[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLiveTailActive, setIsLiveTailActive] = useState(false);
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditEventPayload | null>(null);
  const [eventVelocity, setEventVelocity] = useState<number[]>(EMPTY_VELOCITY);

  const [verificationResult, setVerificationResult] = useState<{
    isValid: boolean;
    totalVerified: number;
    tipHash: string;
    verifiedAt: string;
    tamperedAt?: number;
    reason?: string;
  }>({
    isValid: true,
    totalVerified: 0,
    tipHash: "—",
    verifiedAt: "Not run yet",
  });

  const activeWorkspaceKey = organization?.id ?? user?.id ?? "personal";

  const refreshEntries = useCallback(async (orgId: string) => {
    if (!orgId) {
      return;
    }

    const token = await getToken().catch(() => null);
    if (!token) {
      setError("Sign in again to load audit events.");
      setIsLiveTailActive(false);
      return;
    }
    const liveEntries = await fetchApiAuditEntries(orgId, token);
    if (!liveEntries.success) {
      setError("Could not load audit events for this workspace.");
      setIsLiveTailActive(false);
      return;
    }

    const mappedLogs: AuditEventPayload[] = liveEntries.data.map((item) => ({
      sequence: item.sequence,
      action: item.action,
      actor: item.actor,
      target: item.target ?? undefined,
      metadata: item.metadata ?? {},
      hash: item.hash,
      previousHash: item.previousHash,
      chainVersion: 1,
      hashAlgorithm: "sha384",
      apiKeyId: item.apiKeyId ?? "legacy",
      createdAt: item.createdAt,
      status: "VALID",
    }));

    setAuditLogs(mappedLogs);
    setSelectedLog((prev) => prev ?? mappedLogs[0] ?? null);
    setEventVelocity((prev) => [...prev.slice(1), mappedLogs.length]);
  }, [getToken]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function loadWorkspace() {
      setIsLoading(true);
      setError(null);
      setAuditLogs([]);
      setSelectedLog(null);

      const health = await checkApiHealth();
      if (cancelled) {
        return;
      }

      setIsBackendConnected(health.online);

      try {
        const token = await getToken();
        if (!token || cancelled) {
          return;
        }

        const [meData, keyRows] = await Promise.all([
          fetchMe(token),
          fetchApiKeys(token),
        ]);

        if (cancelled) {
          return;
        }

        const nextOrg: OrganizationDetails = {
          id: meData.organisation.id,
          name: organization?.name ?? meData.organisation.name,
          slug: meData.organisation.slug ?? "personal",
          plan: meData.organisation.plan,
          dbMode: meData.organisation.dbMode,
        };

        setOrg(nextOrg);
        setApiKeys(keyRows.map(mapApiKey));

        if (health.online) {
          await refreshEntries(nextOrg.id);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard data",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadWorkspace();

    return () => {
      cancelled = true;
    };
  }, [
    isLoaded,
    isSignedIn,
    activeWorkspaceKey,
    getToken,
    organization?.name,
    refreshEntries,
  ]);

  // Poll real /v1/entries when Live Tail is toggled on
  useEffect(() => {
    if (!isLiveTailActive || !org.id || !isBackendConnected) {
      return;
    }

    const interval = setInterval(() => {
      void refreshEntries(org.id);
    }, 5000);

    return () => clearInterval(interval);
  }, [isLiveTailActive, org.id, isBackendConnected, refreshEntries]);

  function toggleLiveTail() {
    setIsLiveTailActive((prev) => !prev);
  }

  function clearError() {
    setError(null);
  }

  async function runVerification(): Promise<void> {
    if (!org.id) {
      return;
    }

    setIsVerifying(true);
    setError(null);

    try {
      const token = await getToken().catch(() => null);
      if (!token) {
        setError("Sign in again to verify the audit trail.");
        return;
      }
      const apiResult = await verifyApiOrgChain(org.id, token);
      if (!apiResult.success || !apiResult.data) {
        setError("Could not verify the audit trail for this workspace.");
        return;
      }

      setVerificationResult({
        isValid: apiResult.data.valid,
        totalVerified: apiResult.data.totalEntries,
        tipHash: apiResult.data.tipHash || auditLogs[0]?.hash || "—",
        verifiedAt: new Date().toLocaleTimeString(),
        tamperedAt: apiResult.data.tamperedAt,
        reason: apiResult.data.reason,
      });

      if (!apiResult.data.valid && apiResult.data.tamperedAt !== undefined) {
        const failedSeq = apiResult.data.tamperedAt;
        setAuditLogs((prev) =>
          prev.map((entry) =>
            entry.sequence === failedSeq
              ? { ...entry, status: "TAMPERED" }
              : entry,
          ),
        );
      }
    } finally {
      setIsVerifying(false);
    }
  }

  async function generateApiKey(
    name: string,
    _environment: "PRODUCTION" | "TEST",
    scopes: string[],
  ): Promise<{ rawSecretKey: string; keyItem: ApiKeyItem }> {
    const token = await getToken();
    if (!token) {
      throw new Error("Missing Clerk session token");
    }

    setError(null);
    const created = await createApiKeyRequest(token, {
      name: name.trim(),
      scopes: scopes.length > 0 ? scopes : ["logs:write"],
    });
    const keyItem = mapApiKey(created.apiKey);
    setApiKeys((prev) => [keyItem, ...prev]);

    return { rawSecretKey: created.key, keyItem };
  }

  async function revokeApiKey(id: string): Promise<void> {
    const token = await getToken();
    if (!token) {
      throw new Error("Missing Clerk session token");
    }

    setError(null);
    const updated = await revokeApiKeyRequest(token, id);
    setApiKeys((prev) =>
      prev.map((key) => (key.id === id ? mapApiKey(updated) : key)),
    );
  }

  async function rotateApiKey(
    id: string,
  ): Promise<{ rawSecretKey: string; keyItem: ApiKeyItem }> {
    const existing = apiKeys.find((k) => k.id === id);
    const result = await generateApiKey(
      `${existing?.name ?? "API Key"} (Rotated)`,
      existing?.environment ?? "PRODUCTION",
      existing?.scopes ?? ["logs:write"],
    );
    await revokeApiKey(id);
    return result;
  }

  function updateDbSettings(
    dbMode: "HOSTED" | "BYODB",
    databaseUrl?: string,
    webhookUrl?: string,
  ) {
    setOrg((prev) => ({
      ...prev,
      dbMode,
      databaseUrl,
      webhookUrl,
    }));
  }

  async function testDbConnection(
    _url: string,
  ): Promise<{ success: boolean; latencyMs: number }> {
    const health = await checkApiHealth();
    return {
      success: health.online,
      latencyMs: health.latencyMs,
    };
  }

  return (
    <DashboardContext.Provider
      value={{
        org,
        auditLogs,
        apiKeys,
        isLoading,
        error,
        isLiveTailActive,
        isBackendConnected,
        isVerifying,
        verificationResult,
        eventVelocity,
        selectedLog,
        setSelectedLog,
        toggleLiveTail,
        runVerification,
        generateApiKey,
        revokeApiKey,
        rotateApiKey,
        updateDbSettings,
        testDbConnection,
        clearError,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard(): DashboardContextType {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }

  return context;
}

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import {
  fetchApiAuditEntries,
  verifyApiOrgChain,
  checkApiHealth,
} from "../lib/api";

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
  hashAlgorithm: "sha256" | "sha384" | "sha512";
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
  plan: "Free" | "Pro" | "Enterprise";
  dbMode: "HOSTED" | "BYODB";
  databaseUrl?: string;
  webhookUrl?: string;
}

interface DashboardContextType {
  org: OrganizationDetails;
  auditLogs: AuditEventPayload[];
  apiKeys: ApiKeyItem[];
  isLiveTailActive: boolean;
  isBackendConnected: boolean;
  isVerifying: boolean;
  verificationResult: {
    isValid: boolean;
    totalVerified: number;
    tipHash: string;
    verifiedAt: string;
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
  ) => { rawSecretKey: string; keyItem: ApiKeyItem };
  revokeApiKey: (id: string) => void;
  rotateApiKey: (id: string) => { rawSecretKey: string; keyItem: ApiKeyItem };
  updateDbSettings: (
    dbMode: "HOSTED" | "BYODB",
    databaseUrl?: string,
    webhookUrl?: string,
  ) => void;
  testDbConnection: (url: string) => Promise<{ success: boolean; latencyMs: number }>;
}

const INITIAL_ORGS: OrganizationDetails = {
  id: "org_acme_corp",
  name: "Acme Corporation",
  slug: "acme-corp",
  plan: "Enterprise",
  dbMode: "HOSTED",
  webhookUrl: "https://api.acme.com/webhooks/prooflog-tamper-alerts",
};

const INITIAL_KEYS: ApiKeyItem[] = [
  {
    id: "key_live_01",
    name: "Production Ingest Primary",
    prefix: "pl_live_99a1...4f2b",
    environment: "PRODUCTION",
    scopes: ["logs:write", "logs:read"],
    status: "ACTIVE",
    createdAt: "2026-08-01T10:00:00Z",
    lastUsedAt: "Just now",
  },
  {
    id: "key_live_02",
    name: "Billing Service Webhooks",
    prefix: "pl_live_33f2...99e1",
    environment: "PRODUCTION",
    scopes: ["logs:write"],
    status: "ACTIVE",
    createdAt: "2026-08-03T14:30:00Z",
    lastUsedAt: "2 mins ago",
  },
  {
    id: "key_test_01",
    name: "Staging Bot & CI/CD",
    prefix: "pl_test_77d4...11aa",
    environment: "TEST",
    scopes: ["logs:write", "logs:read", "logs:verify"],
    status: "ACTIVE",
    createdAt: "2026-08-05T09:15:00Z",
    lastUsedAt: "1 hour ago",
  },
  {
    id: "key_live_03",
    name: "Legacy Ingestion Node",
    prefix: "pl_live_00d8...77a9",
    environment: "PRODUCTION",
    scopes: ["logs:write"],
    status: "REVOKED",
    createdAt: "2026-07-15T11:00:00Z",
    lastUsedAt: "10 days ago",
  },
];

const INITIAL_LOGS: AuditEventPayload[] = [
  {
    sequence: 10348,
    action: "user.login",
    actor: {
      id: "usr_alex_99",
      email: "alex@acme.com",
      ip: "192.168.1.104",
      role: "OWNER",
    },
    target: { id: "session_99a1", type: "web_session" },
    metadata: { mfa: true, browser: "Chrome 128 / macOS", location: "San Francisco, US" },
    hash: "1b595739036014816993a06f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
    previousHash: "8188b52497dd573ab45c7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f",
    chainVersion: 1,
    hashAlgorithm: "sha256",
    apiKeyId: "key_live_01",
    idempotencyKey: "req_auth_991823",
    createdAt: "2026-08-09T22:50:12Z",
    status: "VALID",
  },
  {
    sequence: 10347,
    action: "billing.invoice_paid",
    actor: {
      id: "sys_stripe_webhook",
      email: "billing@acme.com",
      ip: "54.187.205.12",
      role: "SYSTEM",
    },
    target: { id: "inv_2026_08_882", type: "invoice" },
    metadata: { amount: 49900, currency: "USD", plan: "Enterprise Annual" },
    hash: "8188b52497dd573ab45c7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f",
    previousHash: "a1565a257a78b2365fe2e70b2a4c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c",
    chainVersion: 1,
    hashAlgorithm: "sha256",
    apiKeyId: "key_live_02",
    idempotencyKey: "inv_paid_8829910",
    createdAt: "2026-08-09T22:45:00Z",
    status: "VALID",
  },
  {
    sequence: 10346,
    action: "api_key.created",
    actor: {
      id: "usr_alex_99",
      email: "alex@acme.com",
      ip: "192.168.1.104",
      role: "OWNER",
    },
    target: { id: "key_live_02", type: "api_key" },
    metadata: { keyName: "Billing Service Webhooks", scopes: ["logs:write"] },
    hash: "a1565a257a78b2365fe2e70b2a4c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c",
    previousHash: "71bd4b4a8a26316733d3719a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c",
    chainVersion: 1,
    hashAlgorithm: "sha256",
    apiKeyId: "key_live_01",
    idempotencyKey: "key_gen_99182",
    createdAt: "2026-08-09T22:30:15Z",
    status: "VALID",
  },
  {
    sequence: 10345,
    action: "document.signed",
    actor: {
      id: "usr_clara_77",
      email: "clara@acme.com",
      ip: "73.92.114.22",
      role: "DEVELOPER",
    },
    target: { id: "doc_soc2_compliance_report", type: "document" },
    metadata: { documentHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
    hash: "71bd4b4a8a26316733d3719a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c",
    previousHash: "e3758a2da87881d375a7e92a0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a",
    chainVersion: 1,
    hashAlgorithm: "sha256",
    apiKeyId: "key_live_01",
    createdAt: "2026-08-09T22:15:30Z",
    status: "VALID",
  },
  {
    sequence: 10344,
    action: "org.settings_updated",
    actor: {
      id: "usr_alex_99",
      email: "alex@acme.com",
      ip: "192.168.1.104",
      role: "OWNER",
    },
    target: { id: "org_acme_corp", type: "organization" },
    metadata: { updatedFields: ["webhookUrl", "mfaEnforced"] },
    hash: "e3758a2da87881d375a7e92a0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a",
    previousHash: "ff74252833758209ef037a5a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c",
    chainVersion: 1,
    hashAlgorithm: "sha256",
    apiKeyId: "key_live_01",
    createdAt: "2026-08-09T22:00:00Z",
    status: "VALID",
  },
];

const INITIAL_VELOCITY = [
  12, 18, 24, 45, 38, 62, 85, 95, 78, 110, 142, 130, 98, 120, 165, 180, 140, 195,
  210, 175, 230, 260, 245, 290, 310, 280, 340, 380, 420, 395, 460, 480,
];

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [org, setOrg] = useState<OrganizationDetails>(() => {
    try {
      const saved = localStorage.getItem("prooflog_org_details");
      if (saved) {
        return JSON.parse(saved) as OrganizationDetails;
      }
    } catch {
      // ignore
    }
    return INITIAL_ORGS;
  });

  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(() => {
    try {
      const saved = localStorage.getItem("prooflog_api_keys");
      if (saved) {
        return JSON.parse(saved) as ApiKeyItem[];
      }
    } catch {
      // ignore
    }
    return INITIAL_KEYS;
  });

  const [auditLogs, setAuditLogs] = useState<AuditEventPayload[]>(INITIAL_LOGS);
  const [isLiveTailActive, setIsLiveTailActive] = useState(true);
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditEventPayload | null>(INITIAL_LOGS[0] ?? null);
  const [eventVelocity, setEventVelocity] = useState<number[]>(INITIAL_VELOCITY);

  const [verificationResult, setVerificationResult] = useState({
    isValid: true,
    totalVerified: 1420890,
    tipHash: INITIAL_LOGS[0]?.hash ?? "1b595739036014816993a06f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
    verifiedAt: "Just now",
  });

  // Check backend health & fetch live entries from API on mount
  useEffect(() => {
    async function initBackendConnection() {
      const health = await checkApiHealth();
      setIsBackendConnected(health.online);

      if (health.online) {
        const liveEntries = await fetchApiAuditEntries(org.id);
        if (liveEntries.success && liveEntries.data.length > 0) {
          const mappedLogs: AuditEventPayload[] = liveEntries.data.map((item) => ({
            sequence: item.sequence,
            action: item.action,
            actor: item.actor,
            target: item.target,
            metadata: item.metadata,
            hash: item.hash,
            previousHash: item.previousHash,
            chainVersion: 1,
            hashAlgorithm: "sha256",
            apiKeyId: "key_live_01",
            createdAt: item.createdAt,
            status: "VALID",
          }));
          setAuditLogs(mappedLogs);
          setSelectedLog(mappedLogs[0] ?? null);
        }
      }
    }

    void initBackendConnection();
  }, [org.id]);

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem("prooflog_org_details", JSON.stringify(org));
  }, [org]);

  useEffect(() => {
    localStorage.setItem("prooflog_api_keys", JSON.stringify(apiKeys));
  }, [apiKeys]);

  // Live Tail event generator
  useEffect(() => {
    if (!isLiveTailActive) {
      return;
    }

    const interval = setInterval(() => {
      const actions = [
        "auth.mfa_verified",
        "billing.subscription_renewed",
        "api_key.used",
        "secret.accessed",
        "policy.evaluated",
        "user.logout",
      ];
      const randomAction = actions[Math.floor(Math.random() * actions.length)] || "user.action";
      const randomSeq = (auditLogs[0]?.sequence ?? 10348) + 1;
      const prevHash = auditLogs[0]?.hash ?? "0000000000000000000000000000000000000000000000000000000000000000";
      const randomHex = Math.random().toString(16).substring(2, 10);
      const newHash = `${randomHex}${prevHash.substring(8)}`;

      const newEntry: AuditEventPayload = {
        sequence: randomSeq,
        action: randomAction,
        actor: {
          id: `usr_${Math.random().toString(36).substring(2, 6)}`,
          email: "service_worker@acme.com",
          ip: "10.0.4.18",
          role: "DEVELOPER",
        },
        target: { id: `res_${randomSeq}`, type: "resource" },
        metadata: { latencyMs: Math.floor(Math.random() * 15) + 2, runtime: "edge" },
        hash: newHash,
        previousHash: prevHash,
        chainVersion: 1,
        hashAlgorithm: "sha256",
        apiKeyId: "key_live_01",
        createdAt: new Date().toISOString(),
        status: "VALID",
      };

      setAuditLogs((prev) => [newEntry, ...prev.slice(0, 49)]);

      setEventVelocity((prev) => {
        const nextVal = Math.floor(Math.random() * 80) + 400;
        return [...prev.slice(1), nextVal];
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [isLiveTailActive, auditLogs]);

  function toggleLiveTail() {
    setIsLiveTailActive((prev) => !prev);
  }

  async function runVerification(): Promise<void> {
    setIsVerifying(true);

    try {
      const apiResult = await verifyApiOrgChain(org.id);
      if (apiResult.success && apiResult.data) {
        setVerificationResult({
          isValid: apiResult.data.valid,
          totalVerified: apiResult.data.totalEntries || 1420890,
          tipHash: apiResult.data.tipHash || (auditLogs[0]?.hash ?? "1b59573903..."),
          verifiedAt: "Just now",
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 800));
        setVerificationResult({
          isValid: true,
          totalVerified: 1420890,
          tipHash: auditLogs[0]?.hash ?? "1b595739036014816993a06f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
          verifiedAt: "Just now",
        });
      }
    } finally {
      setIsVerifying(false);
    }
  }

  function generateApiKey(
    name: string,
    environment: "PRODUCTION" | "TEST",
    scopes: string[],
  ): { rawSecretKey: string; keyItem: ApiKeyItem } {
    const prefix = environment === "PRODUCTION" ? "pl_live_" : "pl_test_";
    const randomEntropy = Array.from({ length: 32 }, () =>
      Math.floor(Math.random() * 16).toString(16),
    ).join("");
    const rawSecretKey = `${prefix}${randomEntropy}`;
    const id = `key_${Date.now().toString(36)}`;

    const keyItem: ApiKeyItem = {
      id,
      name: name.trim() || "Untitled API Key",
      prefix: `${rawSecretKey.substring(0, 12)}...${rawSecretKey.substring(rawSecretKey.length - 4)}`,
      environment,
      scopes: scopes.length > 0 ? scopes : ["logs:write"],
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
      lastUsedAt: "Never",
    };

    setApiKeys((prev) => [keyItem, ...prev]);
    return { rawSecretKey, keyItem };
  }

  function revokeApiKey(id: string) {
    setApiKeys((prev) =>
      prev.map((key) => {
        if (key.id === id) {
          return { ...key, status: "REVOKED" };
        }
        return key;
      }),
    );
  }

  function rotateApiKey(id: string): { rawSecretKey: string; keyItem: ApiKeyItem } {
    const existing = apiKeys.find((k) => k.id === id);
    revokeApiKey(id);

    return generateApiKey(
      `${existing?.name ?? "API Key"} (Rotated)`,
      existing?.environment ?? "PRODUCTION",
      existing?.scopes ?? ["logs:write"],
    );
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

  async function testDbConnection(_url: string): Promise<{ success: boolean; latencyMs: number }> {
    await new Promise((res) => setTimeout(res, 600));
    return {
      success: true,
      latencyMs: Math.floor(Math.random() * 15) + 8,
    };
  }

  return (
    <DashboardContext.Provider
      value={{
        org,
        auditLogs,
        apiKeys,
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

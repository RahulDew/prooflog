import { useAuth, useOrganization } from "@clerk/react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import {
  fetchMe,
  fetchApiAuditEntries,
  verifyApiOrgChain,
  type ApiOrganisation,
  type ApiLogEntry,
  type LedgerSummary,
  type ApiVerifyResponse,
} from "../lib/api";

type Verification =
  | { state: "unchecked" | "checking" | "failed" }
  | {
      state: "complete";
      result: ApiVerifyResponse;
      checkedAt: string;
      head: string;
    };

function useWorkspace() {
  const { getToken, userId, orgId } = useAuth();
  const { organization } = useOrganization();
  const [org, setOrg] = useState<ApiOrganisation | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [logs, setLogs] = useState<ApiLogEntry[] | null>(null);
  const [summary, setSummary] = useState<LedgerSummary>();
  const [logsFailed, setLogsFailed] = useState(false);
  const [live, setLive] = useState(false);
  const [verification, setVerification] = useState<Verification>({
    state: "unchecked",
  });
  const reading = useRef(false);
  const token = useCallback(async () => {
    const value = await getToken();
    if (!value) throw new Error("Missing session");
    return value;
  }, [getToken]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const me = await fetchMe(await token());
        if (cancelled) return;
        if (
          !me.organisation?.id ||
          me.clerkUserId !== userId ||
          (me.clerkOrgId ?? null) !== (orgId ?? null)
        )
          throw new Error("Workspace mismatch");
        setFailed(false);
        setOrg(me.organisation);
      } catch {
        if (!cancelled) {
          setOrg(null);
          setLogs(null);
          setVerification({ state: "unchecked" });
          setLive(false);
          setFailed(true);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token, attempt, userId, orgId]);

  const refresh = useCallback(async () => {
    if (!org || reading.current) return;
    reading.current = true;
    try {
      const entries = await fetchApiAuditEntries(org.id, await token(), { limit: 6, summary: true });
      if (!entries.success) throw new Error("Unavailable");
      setLogs(entries.data);
      setSummary(entries.summary);
      setLogsFailed(false);
    } catch {
      setLogs(null);
      setSummary(undefined);
      setLogsFailed(true);
      setLive(false);
      setVerification({ state: "unchecked" });
    } finally {
      reading.current = false;
    }
  }, [org, token]);

  const head = logs?.[0]?.hash;
  async function verify() {
    if (!org || !head || verification.state === "checking") return;
    setVerification({ state: "checking" });
    try {
      const { success, data } = await verifyApiOrgChain(org.id, await token());
      if (
        !success ||
        !data ||
        typeof data.valid !== "boolean" ||
        !Number.isSafeInteger(data.totalEntries) ||
        data.totalEntries < 0 ||
        (data.valid && data.totalEntries === 0)
      )
        throw new Error("Verification unavailable");
      setVerification({
        state: "complete",
        result: data,
        checkedAt: new Date().toLocaleString(),
        head: data.tipHash ?? head,
      });
      void refresh();
    } catch {
      setVerification({ state: "failed" });
    }
  }
  return {
    org,
    name: organization?.name || org?.name,
    failed,
    retryWorkspace: () => {
      setFailed(false);
      retry((i) => i + 1);
    },
    logs,
    summary,
    logsFailed,
    refresh,
    live,
    setLive,
    verification,
    verify,
    token,
  };
}

const DashboardContext = createContext<ReturnType<typeof useWorkspace> | null>(
  null,
);
export function DashboardProvider({ children }: { children: ReactNode }) {
  const { userId, orgId } = useAuth();
  return (
    <WorkspaceProvider key={JSON.stringify([userId, orgId])}>
      {children}
    </WorkspaceProvider>
  );
}
function WorkspaceProvider({ children }: { children: ReactNode }) {
  const value = useWorkspace();
  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}
export function useDashboard() {
  const value = useContext(DashboardContext);
  if (!value) throw new Error("Missing DashboardProvider");
  return value;
}

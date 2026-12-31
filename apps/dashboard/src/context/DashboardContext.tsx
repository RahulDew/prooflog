import { authLog } from "../lib/authLog";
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
  WorkspaceSessionError,
  fetchApiAuditEntries,
  verifyApiOrgChain,
  type ApiOrganisation,
  type ApiLogEntry,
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
  const { getToken, userId, orgId, sessionId } = useAuth();
  const { organization } = useOrganization();
  const [org, setOrg] = useState<ApiOrganisation | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, retry] = useState(0);
  const [logs, setLogs] = useState<ApiLogEntry[] | null>(null);
  const [logsFailed, setLogsFailed] = useState(false);
  const [live, setLive] = useState(false);
  const [verification, setVerification] = useState<Verification>({
    state: "unchecked",
  });
  const reading = useRef(false);
  const token = useCallback(async (skipCache = false) => {
    const value = await getToken({ organizationId: orgId ?? undefined, skipCache });
    if (!value) throw new Error("Missing session");
    return value;
  }, [getToken, orgId]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const me = await fetchMe(await token(attempt > 0));
        if (cancelled) return;
        if (
          !me.organisation?.id ||
          me.clerkUserId !== userId ||
          (me.clerkOrgId ?? null) !== (orgId ?? null) ||
          me.organisation.clerkOrgId !== (orgId ?? userId)
        ) {
          setOrg(null);
          setFailure("Your workspace changed. Retry to load the current workspace.");
          return;
        }
        authLog(
          attempt > 0 ? "The dashboard refreshed the session token and loaded the workspace." : "The dashboard loaded the workspace.",
          { userId, sessionId, orgId, workspaceId: me.organisation.id, attempt: attempt + 1 },
        );
        setFailure(null);
        setOrg(me.organisation);
      } catch (error) {
        if (!cancelled) {
          setOrg(null);
          setLogs(null);
          if (error instanceof WorkspaceSessionError) {
            authLog("The API rejected the session token while loading the workspace.",
              { userId, sessionId, orgId, attempt: attempt + 1 }, "warn");
          }
          setVerification({ state: "unchecked" });
          setLive(false);
          setFailure(
            error instanceof WorkspaceSessionError
              ? "Your session expired. Retry to refresh it, or sign out and back in."
              : "Check your connection and try again.",
          );
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token, attempt, userId, orgId, sessionId]);

  const refresh = useCallback(async () => {
    if (!org || reading.current) return;
    reading.current = true;
    try {
      const entries = await fetchApiAuditEntries(org.id, await token());
      if (!entries.success) throw new Error("Unavailable");
      setLogs(entries.data);
      setLogsFailed(false);
    } catch {
      setLogs(null);
      setLogsFailed(true);
      setLive(false);
      setVerification({ state: "unchecked" });
    } finally {
      reading.current = false;
    }
  }, [org, token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => void refresh(), 5000);
    return () => window.clearInterval(id);
  }, [live, refresh]);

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
        head,
      });
    } catch {
      setVerification({ state: "failed" });
    }
  }
  return {
    org,
    name: organization && organization.id === orgId ? organization.name : org?.name,
    failure,
    retryWorkspace: () => {
      setFailure(null);
      retry((i) => i + 1);
    },
    logs,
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
  const { userId, orgId, sessionId } = useAuth();
  return (
    <WorkspaceProvider key={JSON.stringify([sessionId, userId, orgId])}>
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

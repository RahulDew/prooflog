type AuthDetails = {
  userId?: string | null;
  sessionId?: string | null;
  orgId?: string | null;
  previousOrgId?: string | null;
  workspaceId?: string;
  sessionStatus?: string;
  expiresAt?: string;
  attempt?: number;
  errorCode?: string;
};

export function authLog(
  message: string,
  details: AuthDetails,
  level: "info" | "warn" = "info",
) {
  if (!import.meta.env.DEV) return;
  const { sessionId, ...context } = details;
  console[level](
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      module: "[AUTH]",
      message,
      provider: "clerk",
      ...context,
      sessionId:
        sessionId && sessionId.length > 6 ? "…" + sessionId.slice(-4) : null,
    }),
  );
}

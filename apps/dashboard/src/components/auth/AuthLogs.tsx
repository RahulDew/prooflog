import { useSession, useSignIn, useSignUp } from "@clerk/react";
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

type Snapshot = { id: string; org: string | null; expires: number };
const mask = (id: string) => (id.length > 6 ? "…" + id.slice(-4) : "…");

export function AuthLogs() {
  const { session, isLoaded } = useSession();
  const { signIn, errors: loginErrors } = useSignIn();
  const { signUp, errors: signupErrors } = useSignUp();
  const { pathname } = useLocation();
  const previous = useRef<Snapshot | null>(null);
  const flow = useRef("");
  const failed = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;
    const old = previous.current;
    if (!session) {
      if (old) {
        console.info(
          Date.now() >= old.expires
            ? "[AUTH] SESSION_EXPIRED"
            : "[AUTH] SESSION_ENDED",
          { sessionId: mask(old.id) },
        );
      }
      previous.current = null;
      const page = pathname.startsWith("/sign-up")
        ? "SIGN_UP"
        : pathname.startsWith("/login")
          ? "SIGN_IN"
          : "";
      if (page !== flow.current) failed.current = false;
      flow.current = page;
      const errors = page === "SIGN_UP" ? signupErrors : loginErrors;
      const hasError = Boolean(
        errors.raw?.length ||
          errors.global?.length ||
          Object.values(errors.fields ?? {}).some(Boolean),
      );
      if (page && hasError && !failed.current)
        console.warn(`[AUTH] ${page}_FAILED`);
      failed.current = hasError;
      return;
    }
    const id = session.id;
    const org = session.lastActiveOrganizationId ?? null;
    const details = { sessionId: mask(id), orgId: org ?? "personal" };
    if (old?.id !== id) {
      const action =
        signUp?.createdSessionId === id
          ? "SIGN_UP"
          : signIn?.createdSessionId === id
            ? "SIGN_IN"
            : flow.current;
      if (action) console.info(`[AUTH] ${action}_SUCCESS`, details);
      console.info(
        action ? "[AUTH] SESSION_CREATED" : "[AUTH] SESSION_LOADED",
        details,
      );
    } else if (old.org !== org) {
      console.info("[AUTH] WORKSPACE_SWITCHED", details);
    }
    previous.current = { id, org, expires: session.expireAt.getTime() };
    flow.current = "";
    failed.current = false;
  });
  return null;
}

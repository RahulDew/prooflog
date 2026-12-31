import { useSession, useSignIn, useSignUp } from "@clerk/react";
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { authLog } from "../../lib/authLog";

type Snapshot = {
  sessionId: string;
  userId: string;
  orgId: string | null;
  expiresAt: string;
};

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
        authLog(
          Date.now() >= Date.parse(old.expiresAt)
            ? "The user's session expired."
            : "The user's session ended.",
          old,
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
      if (page && hasError && !failed.current) {
        authLog(
          page === "SIGN_UP"
            ? "The sign-up attempt failed."
            : "The sign-in attempt failed.",
          { errorCode: errors.global?.[0]?.code ?? "field_error" },
          "warn",
        );
      }
      failed.current = hasError;
      return;
    }
    const id = session.id;
    const org = session.lastActiveOrganizationId ?? null;
    const snapshot = {
      sessionId: id,
      userId: session.user.id,
      orgId: org,
      expiresAt: session.expireAt.toISOString(),
    };
    const details = { ...snapshot, sessionStatus: session.status };
    if (old?.sessionId !== id) {
      const action =
        signUp?.createdSessionId === id
          ? "SIGN_UP"
          : signIn?.createdSessionId === id
            ? "SIGN_IN"
            : flow.current;
      if (action === "SIGN_UP")
        authLog("The user created an account and signed in.", details);
      if (action === "SIGN_IN")
        authLog("The user signed in successfully.", details);
      authLog(
        action
          ? "Clerk created a new session."
          : "The dashboard loaded an existing session.",
        details,
      );
    } else if (old.orgId !== org) {
      authLog("The user switched workspaces.", {
        ...details,
        previousOrgId: old.orgId,
      });
    }
    previous.current = snapshot;
    flow.current = "";
    failed.current = false;
  });
  return null;
}

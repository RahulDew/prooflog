import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useClerkConfigured } from "./clerkConfig";
import { ClerkSetupNotice } from "./ClerkSetupNotice";

function AuthenticatedGate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const location = useLocation();

  if (!isLoaded) {
    return (
      <div className="pt-24 min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-orange-500/20 border-t-orange-500 rounded-[4px] animate-spin" />
      </div>
    );
  }

  if (!isSignedIn) {
    const redirect = encodeURIComponent(
      location.pathname + location.search + location.hash,
    );
    return <Navigate to={`/sign-in?redirect_url=${redirect}`} replace />;
  }

  return <>{children}</>;
}

export function ProtectedRoute({
  children,
  pageName = "the Dashboard",
}: {
  children: ReactNode;
  pageName?: string;
}) {
  const ok = useClerkConfigured();
  return ok ? (
    <AuthenticatedGate>{children}</AuthenticatedGate>
  ) : (
    <ClerkSetupNotice pageName={pageName} />
  );
}

import { PUBLIC_ONLY } from "../../constants/config.constants";
import { Show } from "@clerk/react";
import type { ReactNode } from "react";
import { useClerkConfigured } from "./clerkConfig";

export function SignedInOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const configured = useClerkConfigured();
  if (PUBLIC_ONLY || !configured) return fallback;
  return (
    <Show when="signed-in" fallback={fallback}>
      {children}
    </Show>
  );
}

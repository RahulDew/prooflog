import { useAuth } from "@clerk/react";
import { DASHBOARD_URL } from "../../constants/config.constants";
import { useClerkConfigured } from "./clerkConfig";

function AccountLink({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <a
      className="nav-dashboard"
      href={
        signedIn ? DASHBOARD_URL : DASHBOARD_URL.replace(/\/$/, "") + "/login"
      }
    >
      {signedIn ? "Dashboard" : "Sign in"}
    </a>
  );
}

function ClerkAccountLink() {
  const { isLoaded, isSignedIn } = useAuth();
  return <AccountLink signedIn={isLoaded && isSignedIn} />;
}

export function NavbarAuthControls() {
  const configured = useClerkConfigured();
  if (!DASHBOARD_URL) return null;
  return configured ? <ClerkAccountLink /> : <AccountLink />;
}

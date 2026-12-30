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
  return isLoaded ? (
    <AccountLink signedIn={isSignedIn} />
  ) : (
    <span className="w-24" aria-hidden="true" />
  );
}

export function NavbarAuthControls() {
  return useClerkConfigured() ? <ClerkAccountLink /> : <AccountLink />;
}

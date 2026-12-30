import { SignUp as ClerkSignUp } from "@clerk/react";
import { SEO } from "../components/SEO";
import { useClerkConfigured } from "../components/auth/clerkConfig";
import { ClerkSetupNotice } from "../components/auth/ClerkSetupNotice";

export default function SignUp() {
  const isConfigured = useClerkConfigured();

  if (!isConfigured) {
    return <ClerkSetupNotice pageName="Sign Up" />;
  }

  return (
    <div className="pt-28 pb-24 min-h-screen flex flex-col items-center justify-center px-6 app-paper ">
      <SEO
        title="Sign Up — ProofLog"
        description="Create a ProofLog account to generate scoped API keys and verify tamper-evident audit logs."
        canonicalPath="/sign-up"
      />
      <ClerkSignUp
        routing="path"
        path="/sign-up"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/dashboard"
      />
    </div>
  );
}

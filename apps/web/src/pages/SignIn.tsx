import { SignIn as ClerkSignIn } from "@clerk/react";
import { SEO } from "../components/SEO";
import { useClerkConfigured } from "../components/auth/clerkConfig";
import { ClerkSetupNotice } from "../components/auth/ClerkSetupNotice";

export default function SignIn() {
  const isConfigured = useClerkConfigured();

  if (!isConfigured) {
    return <ClerkSetupNotice pageName="Sign In" />;
  }

  return (
    <div className="pt-28 pb-24 min-h-screen flex flex-col items-center justify-center px-6 app-paper ">
      <SEO
        title="Sign In — ProofLog"
        description="Sign in to manage ProofLog organizations, API keys, and audit trails."
        canonicalPath="/sign-in"
      />
      <ClerkSignIn
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/dashboard"
      />
    </div>
  );
}

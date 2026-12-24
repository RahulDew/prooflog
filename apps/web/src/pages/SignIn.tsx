import { SignIn as ClerkSignIn } from "@clerk/react";
import { Shield } from "lucide-react";
import { SEO } from "../components/SEO";
import { useClerkConfigured } from "../components/auth/clerkConfig";
import { ClerkSetupNotice } from "../components/auth/ClerkSetupNotice";

export default function SignIn() {
  const isConfigured = useClerkConfigured();

  if (!isConfigured) {
    return <ClerkSetupNotice pageName="Sign In" />;
  }

  return (
    <div className="pt-28 pb-24 min-h-screen flex flex-col items-center justify-center px-6 bg-[#ffffff] dark:bg-[#050505]">
      <SEO
        title="Sign In — ProofLog"
        description="Sign in to manage ProofLog organizations, API keys, and audit trails."
        canonicalPath="/sign-in"
      />
      <div className="mb-6 text-center space-y-2">
        <div className="badge-orange mx-auto">
          <Shield className="w-3.5 h-3.5" />
          <span>ProofLog Console</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
          Sign in to your workspace
        </h1>
      </div>
      <ClerkSignIn
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/dashboard"
      />
    </div>
  );
}

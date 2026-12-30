import { SignUp as ClerkSignUp } from "@clerk/react";
import { Shield } from "lucide-react";
import { SEO } from "../components/SEO";
import { useClerkConfigured } from "../components/auth/clerkConfig";
import { ClerkSetupNotice } from "../components/auth/ClerkSetupNotice";

export default function SignUp() {
  const isConfigured = useClerkConfigured();

  if (!isConfigured) {
    return <ClerkSetupNotice pageName="Dashboard Sign Up" />;
  }

  return (
    <div className="min-h-screen py-16 px-4 flex flex-col items-center justify-center dashboard-surface">
      <SEO
        title="Sign Up | ProofLog Dashboard"
        description="Create your ProofLog account to manage organizations, API keys, and tamper-evident audit logs."
      />
      <div className="mb-6 text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] border border-orange-500/40 bg-orange-500/10 text-orange-800 dark:text-orange-400 text-xs font-mono font-bold uppercase tracking-wider">
          <Shield className="w-3.5 h-3.5" />
          <span>ProofLog Dashboard</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
          Create your workspace
        </h1>
      </div>
      <ClerkSignUp
        routing="path"
        path="/sign-up"
        signInUrl="/login"
        fallbackRedirectUrl="/"
      />
    </div>
  );
}

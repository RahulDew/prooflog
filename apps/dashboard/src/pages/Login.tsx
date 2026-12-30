import { SignIn } from "@clerk/react";
import { Shield } from "lucide-react";
import { SEO } from "../components/SEO";
import { useClerkConfigured } from "../components/auth/clerkConfig";
import { ClerkSetupNotice } from "../components/auth/ClerkSetupNotice";

export default function Login() {
  const isConfigured = useClerkConfigured();

  if (!isConfigured) {
    return <ClerkSetupNotice pageName="Dashboard Sign In" />;
  }

  return (
    <div className="min-h-screen py-16 px-4 flex flex-col items-center justify-center dashboard-surface">
      <SEO
        title="Sign In | ProofLog Dashboard"
        description="Sign in to access your ProofLog dashboard, API keys, and audit trail."
      />
      <div className="mb-6 text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] border border-orange-500/40 bg-orange-500/10 text-orange-800 dark:text-orange-400 text-xs font-mono font-bold uppercase tracking-wider">
          <Shield className="w-3.5 h-3.5" />
          <span>ProofLog Dashboard</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
          Sign in to your workspace
        </h1>
      </div>
      <SignIn
        routing="path"
        path="/login"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/"
      />
    </div>
  );
}

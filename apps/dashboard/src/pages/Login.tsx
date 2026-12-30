import { SignIn } from "@clerk/react";
import { ProofLogBrand } from "../components/ProofLogBrand";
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
        title="Sign in · ProofLog"
        description="Sign in to access your ProofLog dashboard, API keys, and audit trail."
      />
      <div className="mb-6 flex justify-center">
        <ProofLogBrand />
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

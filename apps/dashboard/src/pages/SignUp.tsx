import { SignUp as ClerkSignUp } from "@clerk/react";
import { ProofLogBrand } from "../components/ProofLogBrand";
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
        title="Sign up · ProofLog"
        description="Create your ProofLog account to manage organizations, API keys, and tamper-evident audit logs."
      />
      <div className="mb-6 flex justify-center">
        <ProofLogBrand />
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

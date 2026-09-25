import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Mail, ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { SEO } from "../components/SEO";
import { Button } from "../components/ui/Button";
import { cn } from "../lib/utils";

export default function Login() {
  const { isDark } = useTheme();
  const { user, signInWithGoogle, signInWithEmail } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMagicSent, setIsMagicSent] = useState(false);

  // If already authenticated, redirect to dashboard
  if (user) {
    navigate("/");
    return null;
  }

  async function handleGoogleLogin() {
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
      navigate("/");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEmailLogin(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await signInWithEmail(email);
      setIsMagicSent(true);
      setTimeout(() => {
        navigate("/");
      }, 1200);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className={cn(
        "min-h-screen pt-24 pb-16 flex items-center justify-center px-4 transition-colors",
        isDark ? "bg-[#050505] text-zinc-100" : "bg-[#fbfbfb] text-zinc-900",
      )}
    >
      <SEO
        title="Sign In | ProofLog Zero-Trust Ledger"
        description="Sign in to your ProofLog audit log ledger dashboard with Google or work email."
      />

      <div className="w-full max-w-md space-y-6">
        {/* Main Login Card */}
        <div
          className={cn(
            "p-8 border shadow-2xl rounded-none transition-all relative overflow-hidden",
            isDark
              ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
              : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
          )}
        >
          {/* Top Brand Emblem */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-14 h-14 mb-3 flex items-center justify-center rounded-none bg-blue-500/10 border border-blue-500/30 text-blue-500 shadow-lg shadow-blue-500/10">
              <Shield size={28} />
            </div>
            <h1 className="text-2xl font-bold font-mono tracking-tight">
              Sign in to ProofLog
            </h1>
            <p className="text-xs text-zinc-400 font-mono mt-1">
              Zero-trust cryptographic audit log ledger console
            </p>
          </div>

          <div className="space-y-4">
            {/* Google OAuth Button */}
            <Button
              type="button"
              variant="secondary"
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
              className={cn(
                "w-full h-11 flex items-center justify-center gap-3 font-medium text-sm border rounded-none shadow-sm transition-all",
                isDark
                  ? "bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700 text-white"
                  : "bg-zinc-50 hover:bg-zinc-100 border-zinc-300 text-zinc-900",
              )}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </Button>

            {/* Divider */}
            <div className="relative flex items-center justify-center my-4">
              <div className="border-t border-zinc-800 w-full" />
              <span
                className={cn(
                  "absolute px-3 text-[10px] uppercase tracking-widest font-mono text-zinc-400",
                  isDark ? "bg-[#0a0a0c]" : "bg-white",
                )}
              >
                or continue with email
              </span>
            </div>

            {/* Email Form */}
            <form onSubmit={handleEmailLogin} className="space-y-3">
              <div>
                <label
                  htmlFor="login-email-input"
                  className="block text-xs font-mono uppercase text-zinc-400 mb-1"
                >
                  Work Email Address
                </label>
                <div className="relative">
                  <input
                    id="login-email-input"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@acme.com"
                    className={cn(
                      "w-full h-10 px-3 pl-9 text-xs font-mono border rounded-none focus:outline-none focus:ring-1 focus:ring-orange-500 transition-colors",
                      isDark
                        ? "bg-zinc-950 border-zinc-800 text-white placeholder-zinc-500"
                        : "bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400",
                    )}
                  />
                  <Mail
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || !email.trim()}
                className="w-full h-10 flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-500 text-white font-mono font-bold uppercase text-xs rounded-none border border-orange-500 shadow-md shadow-orange-500/20"
              >
                <span>{isSubmitting ? "Authenticating..." : "Continue with Email"}</span>
                <ArrowRight size={14} />
              </Button>
            </form>

            {isMagicSent && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-none flex items-center gap-2 text-xs text-emerald-400 font-mono">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>Signed in as {email}. Redirecting to Console...</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer info banner */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 font-mono">
            <Lock size={12} className="text-blue-500" />
            <span>End-to-End Cryptographically Verified Ingestion</span>
          </div>
          <p className="text-[11px] text-zinc-600 font-mono">
            <a href="http://localhost:5173" className="text-orange-500 hover:underline">
              Return to ProofLog Marketing Site
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

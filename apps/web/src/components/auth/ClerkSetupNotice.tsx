import { Link } from "react-router-dom";
import { Shield, Terminal } from "lucide-react";

interface ClerkSetupNoticeProps {
  pageName: string;
}

export function ClerkSetupNotice({ pageName }: ClerkSetupNoticeProps) {
  return (
    <div className="pt-28 pb-24 min-h-screen flex items-center justify-center px-6">
      <div className="card-surface max-w-lg w-full space-y-5 text-left font-mono">
        <div className="flex items-center gap-2 text-orange-500 text-xs font-bold uppercase tracking-widest">
          <Shield className="w-4 h-4" />
          <span>Authentication Not Configured</span>
        </div>

        <h1 className="text-xl font-bold font-sans text-zinc-900 dark:text-zinc-100">
          Set up Clerk to enable {pageName}
        </h1>

        <p className="text-xs leading-relaxed text-muted-adaptive">
          Add your Clerk publishable key to{" "}
          <code className="px-1.5 py-0.5 rounded-[4px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-orange-500">
            apps/web/.env
          </code>{" "}
          and configure the corresponding backend secrets in{" "}
          <code className="px-1.5 py-0.5 rounded-[4px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-orange-500">
            apps/api/.dev.vars
          </code>
          .
        </p>

        <div className="p-3 rounded-[4px] border border-zinc-300 dark:border-zinc-800 bg-zinc-50 dark:bg-slate-900/50 text-[11px] space-y-1 text-zinc-700 dark:text-zinc-300">
          <div className="flex items-center gap-1.5 text-zinc-500 mb-1">
            <Terminal className="w-3.5 h-3.5" />
            <span>apps/web/.env</span>
          </div>
          <div>VITE_CLERK_PUBLISHABLE_KEY=pk_test_...</div>
          <div>VITE_API_URL=http://localhost:8787</div>
        </div>

        <div className="pt-2 flex items-center gap-4 text-xs">
          <Link to="/" className="text-orange-500 hover:underline font-bold">
            ← Back to Home
          </Link>
          <Link
            to="/verification"
            className="text-zinc-600 dark:text-zinc-400 hover:underline"
          >
            Open Verification Console
          </Link>
        </div>
      </div>
    </div>
  );
}

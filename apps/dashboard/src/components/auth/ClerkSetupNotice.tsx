import { Shield, Terminal } from "lucide-react";
import { WEB_URL } from "../../constants/config.constants";

interface ClerkSetupNoticeProps {
  pageName: string;
}

export function ClerkSetupNotice({ pageName }: ClerkSetupNoticeProps) {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 dashboard-surface text-zinc-900 dark:text-zinc-100">
      <div className="max-w-lg w-full p-6 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-card space-y-5 font-mono">
        <div className="flex items-center gap-2 text-orange-800 dark:text-orange-400 text-xs font-bold uppercase tracking-widest">
          <Shield className="w-4 h-4" />
          <span>Authentication Not Configured</span>
        </div>

        <h1 className="text-xl font-bold font-sans">
          Set up Clerk to enable {pageName}
        </h1>

        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          Add your Clerk publishable key to{" "}
          <code className="px-1.5 py-0.5 rounded-[4px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-orange-800 dark:text-orange-400">
            apps/dashboard/.env
          </code>{" "}
          and configure the backend secrets in{" "}
          <code className="px-1.5 py-0.5 rounded-[4px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-orange-800 dark:text-orange-400">
            apps/api/.dev.vars
          </code>
          .
        </p>

        <div className="p-3 rounded-[4px] border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-black/60 text-[11px] space-y-1 text-zinc-700 dark:text-zinc-300">
          <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 mb-1">
            <Terminal className="w-3.5 h-3.5" />
            <span>apps/dashboard/.env</span>
          </div>
          <div>VITE_CLERK_PUBLISHABLE_KEY=pk_test_...</div>
          <div>VITE_API_URL=http://localhost:8787</div>
        </div>

        <div className="pt-1 text-xs">
          <a href={WEB_URL} className="text-orange-800 dark:text-orange-400 hover:underline font-bold">
            ← Back to ProofLog Site
          </a>
        </div>
      </div>
    </div>
  );
}

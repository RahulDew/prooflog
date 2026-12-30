import { useState } from "react";
import { CopyButton } from "./ui/CopyButton";
import { cn } from "../lib/utils";

type PkgManager = "npm" | "pnpm" | "yarn" | "bun";

const COMMANDS: Record<PkgManager, string> = {
  npm: "npm install @prooflog/node",
  pnpm: "pnpm add @prooflog/node",
  yarn: "yarn add @prooflog/node",
  bun: "bun add @prooflog/node",
};

export function PackageManagerInstall() {
  const [activeManager, setActiveManager] = useState<PkgManager>("npm");
  const command = COMMANDS[activeManager];

  return (
    <div className="space-y-3 my-4">
      {/* Package Manager Selector Tabs */}
      <div className="flex items-center gap-2">
        {(["npm", "pnpm", "yarn", "bun"] as PkgManager[]).map((mgr) => {
          const isActive = activeManager === mgr;
          return (
            <button
              key={mgr}
              aria-pressed={isActive}
              type="button"
              onClick={() => setActiveManager(mgr)}
              className={cn(
                "text-xs font-mono px-3 sm:px-3.5 py-1.5 rounded-lg border transition-colors duration-300 cursor-pointer",
                isActive
                  ? "border-orange-500 bg-orange-500/10 text-orange-800 dark:text-orange-400 font-bold shadow-sm"
                  : "border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/50",
              )}
            >
              {mgr}
            </button>
          );
        })}
      </div>

      {/* Sleek Terminal Command Bar */}
      <div className="card-surface px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-orange-800 dark:text-orange-400 font-bold font-mono text-sm">
            &gt;_
          </span>
          <span className="font-mono text-xs sm:text-sm font-medium">
            {command}
          </span>
        </div>

        <CopyButton key={command} text={command} description="Copy command" />
      </div>
    </div>
  );
}

import { useState } from "react";
import {
  Database,
  Bell,
  CheckCircle2,
  Zap,
  Building,
} from "lucide-react";
import { useDashboard } from "../../context/DashboardContext";
import { useTheme } from "../../context/ThemeContext";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";

export function DashboardSettingsTab() {
  const { isDark } = useTheme();
  const { org, updateDbSettings, testDbConnection } = useDashboard();

  const [dbMode, setDbMode] = useState<"HOSTED" | "BYODB">(org.dbMode);
  const [databaseUrl, setDatabaseUrl] = useState(
    org.databaseUrl || "postgresql://postgres:secretpassword@db.internal:5432/prooflog_ledger",
  );
  const [webhookUrl, setWebhookUrl] = useState(org.webhookUrl || "");
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; latencyMs: number } | null>(
    null,
  );
  const [isSaved, setIsSaved] = useState(false);

  async function handleTestConnection() {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await testDbConnection(databaseUrl);
      setTestResult(res);
    } finally {
      setIsTesting(false);
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    updateDbSettings(dbMode, databaseUrl, webhookUrl);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* Organization Profile Card */}
      <div
        className={cn(
          "p-6 border rounded-none space-y-4",
          isDark
            ? "bg-card border-slate-700 text-zinc-100"
            : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
        )}
      >
        <div className="flex items-center gap-2 border-b pb-3 border-slate-700/60">
          <Building size={18} className="text-orange-500" />
          <h3 className="text-sm font-bold uppercase tracking-tight font-mono">
            Organization Profile
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
              Organization Name
            </label>
            <input
              type="text"
              readOnly
              value={org.name}
              className={cn(
                "w-full h-9 px-3 text-xs font-mono border rounded-none select-none",
                isDark
                  ? "bg-slate-900/80 border-slate-700 text-zinc-300"
                  : "bg-zinc-100 border-zinc-300 text-zinc-700",
              )}
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
              Organization ID / Slug
            </label>
            <input
              type="text"
              readOnly
              value={org.id}
              className={cn(
                "w-full h-9 px-3 text-xs font-mono border rounded-none select-none",
                isDark
                  ? "bg-slate-900/80 border-slate-700 text-orange-400 font-bold"
                  : "bg-zinc-100 border-zinc-300 text-orange-600 font-bold",
              )}
            />
          </div>
        </div>
      </div>

      {/* Database Mode Switcher Card */}
      <div
        className={cn(
          "p-6 border rounded-none space-y-5",
          isDark
            ? "bg-card border-slate-700 text-zinc-100"
            : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
        )}
      >
        <div className="flex items-center gap-2 border-b pb-3 border-slate-700/60">
          <Database size={18} className="text-blue-500" />
          <h3 className="text-sm font-bold uppercase tracking-tight font-mono">
            Database Architecture &amp; BYODB Gateway
          </h3>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-mono uppercase text-zinc-400">
            Select Storage Mode
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Mode 1: Hosted Edge Database */}
            <div
              onClick={() => setDbMode("HOSTED")}
              className={cn(
                "p-4 border rounded-none cursor-pointer transition-all",
                dbMode === "HOSTED"
                  ? isDark
                    ? "bg-blue-500/10 border-blue-500 text-white"
                    : "bg-blue-50/80 border-blue-600 text-zinc-900"
                  : isDark
                    ? "bg-slate-900 border-slate-700 text-zinc-400 hover:border-zinc-700"
                    : "bg-zinc-50 border-zinc-300 text-zinc-600 hover:border-zinc-400",
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs font-mono uppercase">
                  Hosted Edge Database
                </span>
                {dbMode === "HOSTED" && (
                  <CheckCircle2 size={16} className="text-blue-500" />
                )}
              </div>
              <p className="text-[11px] text-zinc-400">
                Zero configuration. Automated Neon Postgres clustering with 100% edge replication.
              </p>
            </div>

            {/* Mode 2: Self-Hosted BYODB */}
            <div
              onClick={() => setDbMode("BYODB")}
              className={cn(
                "p-4 border rounded-none cursor-pointer transition-all",
                dbMode === "BYODB"
                  ? isDark
                    ? "bg-orange-500/10 border-orange-500 text-white"
                    : "bg-orange-50/80 border-orange-600 text-zinc-900"
                  : isDark
                    ? "bg-slate-900 border-slate-700 text-zinc-400 hover:border-zinc-700"
                    : "bg-zinc-50 border-zinc-300 text-zinc-600 hover:border-zinc-400",
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs font-mono uppercase">
                  Self-Hosted BYODB
                </span>
                {dbMode === "BYODB" && (
                  <CheckCircle2 size={16} className="text-orange-500" />
                )}
              </div>
              <p className="text-[11px] text-zinc-400">
                Bring Your Own Database. Connect your internal PostgreSQL instance directly.
              </p>
            </div>
          </div>
        </div>

        {/* BYODB Connection String Input & Test Diagnostic */}
        {dbMode === "BYODB" && (
          <div className="p-4 bg-slate-900/80 border border-slate-700 rounded-none space-y-3">
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                PostgreSQL Connection URL
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={databaseUrl}
                  onChange={(e) => setDatabaseUrl(e.target.value)}
                  placeholder="postgresql://user:pass@host:5432/prooflog_ledger"
                  className={cn(
                    "w-full h-9 px-3 text-xs font-mono border rounded-none focus:outline-none focus:ring-1 focus:ring-orange-500",
                    isDark
                      ? "bg-zinc-900 border-zinc-700 text-white"
                      : "bg-white border-zinc-300 text-zinc-900",
                  )}
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleTestConnection}
                  disabled={isTesting}
                  className="h-9 px-4 text-xs font-mono font-bold uppercase rounded-none shrink-0 flex items-center gap-1.5"
                >
                  <Zap size={14} className="text-orange-500" />
                  <span>{isTesting ? "Testing..." : "Test Connection"}</span>
                </Button>
              </div>
            </div>

            {testResult && (
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-none text-xs font-mono text-emerald-400 flex items-center gap-2">
                <CheckCircle2 size={14} className="shrink-0" />
                <span>
                  Connected successfully! Round-trip latency:{" "}
                  <strong>{testResult.latencyMs}ms</strong>
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Webhook & Notification Card */}
      <div
        className={cn(
          "p-6 border rounded-none space-y-4",
          isDark
            ? "bg-card border-slate-700 text-zinc-100"
            : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
        )}
      >
        <div className="flex items-center gap-2 border-b pb-3 border-slate-700/60">
          <Bell size={18} className="text-orange-500" />
          <h3 className="text-sm font-bold uppercase tracking-tight font-mono">
            Tamper Alert Webhooks
          </h3>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
            Notification Webhook URL
          </label>
          <input
            type="url"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://api.acme.com/webhooks/prooflog-tamper-alerts"
            className={cn(
              "w-full h-9 px-3 text-xs font-mono border rounded-none focus:outline-none focus:ring-1 focus:ring-orange-500",
              isDark
                ? "bg-slate-900 border-slate-700 text-white"
                : "bg-zinc-50 border-zinc-300 text-zinc-900",
            )}
          />
          <p className="text-[11px] text-zinc-500 font-mono mt-1">
            ProofLog dispatches an immediate HTTP POST alert if any sequence mutation or hash breakage is detected.
          </p>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {isSaved && (
          <span className="text-xs font-mono text-emerald-500 font-bold flex items-center gap-1">
            <CheckCircle2 size={14} />
            Settings saved successfully!
          </span>
        )}

        <Button
          type="submit"
          variant="primary"
          className="h-10 px-6 text-xs font-mono font-bold uppercase bg-orange-600 hover:bg-orange-500 text-white rounded-none border border-orange-500 shadow-lg shadow-orange-500/20"
        >
          Save Configuration
        </Button>
      </div>
    </form>
  );
}

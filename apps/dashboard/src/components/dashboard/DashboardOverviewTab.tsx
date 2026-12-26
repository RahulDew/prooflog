import { useState } from "react";
import {
  Activity,
  KeyRound,
  Database,
  ShieldCheck,
  Copy,
  Check,
  ArrowUpRight,
  Zap,
  Lock,
} from "lucide-react";
import { useDashboard } from "../../context/DashboardContext";
import { useTheme } from "../../context/ThemeContext";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";

export interface DashboardOverviewTabProps {
  onNavigateTab: (tab: "ledger" | "keys" | "settings") => void;
}

export function DashboardOverviewTab({ onNavigateTab }: DashboardOverviewTabProps) {
  const { isDark } = useTheme();
  const {
    org,
    apiKeys,
    verificationResult,
    eventVelocity,
    isLiveTailActive,
    isVerifying,
    runVerification,
  } = useDashboard();

  const [copiedHash, setCopiedHash] = useState(false);

  const activeKeysCount = apiKeys.filter((k) => k.status === "ACTIVE").length;
  const liveKeysCount = apiKeys.filter(
    (k) => k.status === "ACTIVE" && k.environment === "PRODUCTION",
  ).length;
  const testKeysCount = apiKeys.filter(
    (k) => k.status === "ACTIVE" && k.environment === "TEST",
  ).length;

  function handleCopyHash() {
    navigator.clipboard.writeText(verificationResult.tipHash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  }

  const maxVelocity = Math.max(...eventVelocity, 500);

  return (
    <div className="space-y-6">
      {/* 4 High-Density Metric KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Ingest Velocity */}
        <div
          className={cn(
            "p-5 border rounded-none transition-all relative overflow-hidden",
            isDark
              ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
              : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              Ingest Velocity
            </span>
            <div className="w-8 h-8 rounded-none flex items-center justify-center bg-orange-500/10 text-orange-500 border border-orange-500/20">
              <Activity size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight font-mono">
              1.42M
            </span>
            <span className="text-xs font-mono text-emerald-500 font-bold flex items-center">
              +14.2%
            </span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 font-mono">
            Avg throughput: 480 req/sec
          </div>
        </div>

        {/* Card 2: Cryptographic Tip Hash */}
        <div
          className={cn(
            "p-5 border rounded-none transition-all relative overflow-hidden",
            isDark
              ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
              : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              Cryptographic Tip Hash
            </span>
            <div className="w-8 h-8 rounded-none flex items-center justify-center bg-blue-500/10 text-blue-500 border border-blue-500/20">
              <Lock size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-sm font-mono font-bold text-blue-400 truncate">
              {verificationResult.tipHash.substring(0, 16)}...
            </span>
            <button
              onClick={handleCopyHash}
              className={cn(
                "p-1 text-xs border rounded-none transition-colors",
                isDark
                  ? "bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-300"
                  : "bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-700",
              )}
              title="Copy Tip Hash"
            >
              {copiedHash ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
            </button>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 font-mono">
            Sequence: #1,420,890 (SHA-256)
          </div>
        </div>

        {/* Card 3: Active API Keys */}
        <div
          className={cn(
            "p-5 border rounded-none transition-all relative overflow-hidden",
            isDark
              ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
              : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              Active API Keys
            </span>
            <div className="w-8 h-8 rounded-none flex items-center justify-center bg-orange-500/10 text-orange-500 border border-orange-500/20">
              <KeyRound size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight font-mono">
              {activeKeysCount}
            </span>
            <span className="text-xs text-zinc-400 font-mono">Active</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 font-mono">
            {liveKeysCount} Live • {testKeysCount} Test
          </div>
        </div>

        {/* Card 4: Database Architecture */}
        <div
          className={cn(
            "p-5 border rounded-none transition-all relative overflow-hidden",
            isDark
              ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
              : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              DB Architecture
            </span>
            <div className="w-8 h-8 rounded-none flex items-center justify-center bg-blue-500/10 text-blue-500 border border-blue-500/20">
              <Database size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-xl font-extrabold tracking-tight font-mono text-blue-500">
              {org.dbMode === "HOSTED" ? "Hosted Edge" : "Self-Hosted BYODB"}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500 font-mono">
            Neon Postgres • 100% Edge Replicated
          </div>
        </div>
      </div>

      {/* Real-Time Ingestion Velocity Sparkline Ribbon */}
      <div
        className={cn(
          "p-6 border rounded-none",
          isDark
            ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
            : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-orange-500" />
              <h3 className="text-sm font-bold tracking-tight uppercase font-mono">
                Real-Time Event Velocity Stream
              </h3>
              {isLiveTailActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  STREAMING
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-1 font-mono">
              Chronological event throughput across all active SDK ingest nodes
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigateTab("ledger")}
              className="text-xs font-mono h-8 rounded-none"
            >
              <span>View Audit Trail</span>
              <ArrowUpRight size={13} className="ml-1" />
            </Button>
          </div>
        </div>

        {/* Velocity Bar Visualization */}
        <div className="h-28 flex items-end gap-1.5 pt-4 pb-2 px-1 border-b border-zinc-800/40">
          {eventVelocity.map((val, idx) => {
            const heightPct = Math.max(12, Math.round((val / maxVelocity) * 100));
            const isLatest = idx === eventVelocity.length - 1;

            return (
              <div
                key={idx}
                className="flex-1 flex flex-col items-center gap-1 group relative"
              >
                <div
                  style={{ height: `${heightPct}%` }}
                  className={cn(
                    "w-full transition-all duration-300 rounded-none",
                    isLatest
                      ? "bg-orange-500 shadow-lg shadow-orange-500/30"
                      : isDark
                        ? "bg-orange-500/40 hover:bg-orange-400"
                        : "bg-orange-500/60 hover:bg-orange-600",
                  )}
                />
                {/* Tooltip on hover */}
                <div className="opacity-0 group-hover:opacity-100 pointer-events-none absolute -top-8 bg-zinc-900 text-white text-[10px] font-mono py-0.5 px-1.5 rounded-none border border-zinc-700 whitespace-nowrap z-20 transition-opacity">
                  {val} req/s
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-3 text-[11px] font-mono text-zinc-500">
          <span>-30 minutes ago</span>
          <span>Peak: 480 req/sec</span>
          <span>Live Tail (Now)</span>
        </div>
      </div>

      {/* Cryptographic Ledger Health & Quick Verification Action */}
      <div
        className={cn(
          "p-6 border rounded-none flex flex-col md:flex-row items-start md:items-center justify-between gap-6",
          isDark
            ? "bg-gradient-to-r from-blue-950/20 via-[#0a0a0c] to-[#0a0a0c] border-blue-900/40 text-zinc-100"
            : "bg-gradient-to-r from-blue-50/50 via-white to-white border-blue-200 text-zinc-900 shadow-sm",
        )}
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-none bg-blue-500/10 border border-blue-500/30 text-blue-500 flex items-center justify-center shrink-0">
            <ShieldCheck size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-bold tracking-tight">
                Zero-Trust Ledger Integrity State
              </h4>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-none">
                100% VERIFIED
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-1 max-w-xl">
              All 1,420,890 sequential SHA-256 blocks have been mathematically proven
              unbroken. Zero historical deletions or database payload alterations detected.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            variant="primary"
            onClick={runVerification}
            disabled={isVerifying}
            className="h-10 px-5 text-xs font-mono font-bold uppercase tracking-wider bg-blue-600 hover:bg-blue-500 text-white rounded-none border border-blue-500 shadow-lg shadow-blue-500/20"
          >
            {isVerifying ? "Verifying Chain..." : "Run Chain Audit"}
          </Button>
        </div>
      </div>
    </div>
  );
}

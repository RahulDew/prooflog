import { useState } from "react";
import {
  Search,
  CheckCircle2,
  Copy,
  Check,
  X,
  Terminal,
  Code2,
  ShieldCheck,
  Filter,
} from "lucide-react";
import { useDashboard, type AuditEventPayload } from "../../context/DashboardContext";
import { useTheme } from "../../context/ThemeContext";
import { cn } from "../../lib/utils";

export function DashboardLedgerTab() {
  const { isDark } = useTheme();
  const { auditLogs, selectedLog, setSelectedLog } = useDashboard();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [activeDrawerTab, setActiveDrawerTab] = useState<"json" | "crypto" | "curl">("json");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  function copyToClipboard(text: string, fieldKey: string) {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  }

  // Filter logs by query & category
  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      searchQuery.trim() === "" ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.actor.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.actor.email && log.actor.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      log.sequence.toString().includes(searchQuery.trim()) ||
      log.apiKeyId.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) {
      return false;
    }

    if (categoryFilter === "auth") {
      return log.action.startsWith("auth.") || log.action.startsWith("user.");
    }
    if (categoryFilter === "billing") {
      return log.action.startsWith("billing.");
    }
    if (categoryFilter === "security") {
      return (
        log.action.startsWith("api_key.") ||
        log.action.startsWith("secret.") ||
        log.action.startsWith("policy.")
      );
    }
    return true;
  });

  const activeLog = selectedLog ?? auditLogs[0] ?? null;

  function renderActionTag(action: string) {
    const isSecurityOrAdmin =
      action.startsWith("api_key.") ||
      action.startsWith("billing.") ||
      action.startsWith("secret.") ||
      action.startsWith("org.");

    return (
      <span
        className={cn(
          "inline-flex items-center px-2.5 py-0.5 text-xs font-mono font-medium rounded-none border",
          isSecurityOrAdmin
            ? isDark
              ? "bg-orange-500/10 text-orange-400 border-orange-500/30"
              : "bg-orange-50 text-orange-700 border-orange-200"
            : isDark
              ? "bg-blue-500/10 text-blue-400 border-blue-500/30"
              : "bg-blue-50 text-blue-700 border-blue-200",
        )}
      >
        {action}
      </span>
    );
  }

  function getCurlCode(log: AuditEventPayload): string {
    return `curl -X POST https://api.prooflog.dev/v1/ingest \\
  -H "Authorization: Bearer pl_live_secret_key" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(
    {
      action: log.action,
      actor: log.actor,
      target: log.target,
      metadata: log.metadata,
      idempotencyKey: log.idempotencyKey,
    },
    null,
    2,
  )}'`;
  }

  return (
    <div className="space-y-4">
      {/* Search & Category Filter Toolbar */}
      <div
        className={cn(
          "p-4 border rounded-none flex flex-col md:flex-row items-center justify-between gap-3",
          isDark
            ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
            : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
        )}
      >
        <div className="relative w-full md:w-96">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search action, actor, sequence #, API key..."
            className={cn(
              "w-full h-9 pl-9 pr-3 text-xs font-mono border rounded-none focus:outline-none focus:ring-1 focus:ring-orange-500 transition-colors",
              isDark
                ? "bg-zinc-950 border-zinc-800 text-white placeholder-zinc-500"
                : "bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400",
            )}
          />
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
          <Filter size={14} className="text-zinc-500 mr-1 shrink-0" />
          {[
            { id: "all", label: "All Events" },
            { id: "auth", label: "Auth / Users" },
            { id: "billing", label: "Billing" },
            { id: "security", label: "Security & Keys" },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={cn(
                "px-3 py-1 text-xs font-mono uppercase tracking-wider rounded-none border transition-colors shrink-0",
                categoryFilter === cat.id
                  ? isDark
                    ? "bg-orange-500 text-white border-orange-500 font-bold"
                    : "bg-orange-600 text-white border-orange-600 font-bold"
                  : isDark
                    ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                    : "bg-zinc-100 border-zinc-300 text-zinc-600 hover:text-zinc-900",
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content: High-Density Table + Slide-Out Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Table Container (8 cols on large screens) */}
        <div
          className={cn(
            "border rounded-none overflow-hidden transition-all",
            activeLog ? "lg:col-span-7 xl:col-span-8" : "lg:col-span-12",
            isDark
              ? "bg-[#0a0a0c] border-zinc-800"
              : "bg-white border-zinc-200 shadow-sm",
          )}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr
                  className={cn(
                    "border-b uppercase tracking-wider text-[11px] font-bold",
                    isDark
                      ? "bg-zinc-950/80 border-zinc-800 text-zinc-400"
                      : "bg-zinc-100/90 border-zinc-200 text-zinc-600",
                  )}
                >
                  <th className="py-3 px-4">Seq #</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Hash Preview</th>
                  <th className="py-3 px-4">API Key ID</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/40">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-zinc-500 font-mono">
                      No audit log entries found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const isSelected = activeLog?.sequence === log.sequence;

                    return (
                      <tr
                        key={log.sequence}
                        onClick={() => setSelectedLog(log)}
                        className={cn(
                          "cursor-pointer transition-colors group",
                          isSelected
                            ? isDark
                              ? "bg-blue-500/15 border-l-2 border-l-orange-500 text-white"
                              : "bg-blue-50/80 border-l-2 border-l-orange-600 text-zinc-900"
                            : isDark
                              ? "hover:bg-zinc-900/60 text-zinc-300"
                              : "hover:bg-zinc-50 text-zinc-700",
                        )}
                      >
                        <td className="py-3 px-4 font-bold text-orange-500">
                          #{log.sequence}
                        </td>
                        <td className="py-3 px-4">{renderActionTag(log.action)}</td>
                        <td className="py-3 px-4">
                          <span className="font-medium truncate block max-w-[140px]" title={log.actor.id}>
                            {log.actor.email || log.actor.id}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-zinc-400">
                          {log.hash.substring(0, 10)}...
                        </td>
                        <td className="py-3 px-4 text-zinc-400">
                          <span className="px-1.5 py-0.5 text-[10px] bg-zinc-800/60 text-zinc-300 border border-zinc-700 rounded-none">
                            {log.apiKeyId}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <CheckCircle2 size={16} className="text-emerald-500 inline-block" />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Slide-out Event Inspector Drawer (4 cols on large screens) */}
        {activeLog && (
          <div
            className={cn(
              "lg:col-span-5 xl:col-span-4 border rounded-none p-5 space-y-4 transition-all relative",
              isDark
                ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
                : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
            )}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b pb-3 border-zinc-800/60">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold font-mono uppercase tracking-tight">
                    Event Inspector
                  </h4>
                  <span className="text-xs font-mono text-orange-500 font-bold">
                    #{activeLog.sequence}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                  {new Date(activeLog.createdAt).toLocaleString()}
                </p>
              </div>

              <button
                onClick={() => setSelectedLog(null)}
                className="text-zinc-400 hover:text-zinc-100 p-1"
                aria-label="Close Inspector"
              >
                <X size={16} />
              </button>
            </div>

            {/* Inspector Tabs */}
            <div className="flex items-center gap-1 border-b border-zinc-800/60 pb-2">
              {[
                { id: "json", label: "Request Payload", icon: Code2 },
                { id: "crypto", label: "Hash Chain", icon: ShieldCheck },
                { id: "curl", label: "Replay cURL", icon: Terminal },
              ].map((tab) => {
                const IconComponent = tab.icon;
                const isActive = activeDrawerTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveDrawerTab(tab.id as "json" | "crypto" | "curl")}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono uppercase tracking-wider rounded-none border transition-colors",
                      isActive
                        ? isDark
                          ? "bg-blue-600 text-white border-blue-500 font-bold"
                          : "bg-blue-600 text-white border-blue-600 font-bold"
                        : isDark
                          ? "text-zinc-400 hover:text-zinc-200 border-transparent hover:bg-zinc-900"
                          : "text-zinc-600 hover:text-zinc-900 border-transparent hover:bg-zinc-100",
                    )}
                  >
                    <IconComponent size={13} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Drawer Tab 1: Formatted JSON Payload */}
            {activeDrawerTab === "json" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-zinc-400">Raw JSON Payload</span>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        JSON.stringify(
                          {
                            action: activeLog.action,
                            actor: activeLog.actor,
                            target: activeLog.target,
                            metadata: activeLog.metadata,
                            hash: activeLog.hash,
                            previousHash: activeLog.previousHash,
                            apiKeyId: activeLog.apiKeyId,
                            idempotencyKey: activeLog.idempotencyKey,
                          },
                          null,
                          2,
                        ),
                        "json_payload",
                      )
                    }
                    className="flex items-center gap-1 text-[11px] font-mono text-zinc-400 hover:text-white px-2 py-0.5 border border-zinc-700 bg-zinc-900 rounded-none"
                  >
                    {copiedField === "json_payload" ? (
                      <>
                        <Check size={12} className="text-emerald-500" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                </div>

                <pre
                  className={cn(
                    "p-3 text-xs font-mono overflow-x-auto max-h-80 border rounded-none",
                    isDark
                      ? "bg-zinc-950 border-zinc-800 text-blue-400"
                      : "bg-zinc-50 border-zinc-200 text-blue-700",
                  )}
                >
                  {JSON.stringify(
                    {
                      sequence: activeLog.sequence,
                      action: activeLog.action,
                      actor: activeLog.actor,
                      target: activeLog.target,
                      metadata: activeLog.metadata,
                      apiKeyId: activeLog.apiKeyId,
                      idempotencyKey: activeLog.idempotencyKey,
                    },
                    null,
                    2,
                  )}
                </pre>
              </div>
            )}

            {/* Drawer Tab 2: Cryptographic Verification Tree */}
            {activeDrawerTab === "crypto" && (
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 border rounded-none bg-blue-500/5 border-blue-500/20 space-y-2">
                  <div className="text-[11px] text-zinc-400 uppercase">Block Hash H(N)</div>
                  <div className="text-xs font-bold text-blue-400 break-all">
                    {activeLog.hash}
                  </div>
                </div>

                <div className="p-3 border rounded-none bg-zinc-900/40 border-zinc-800 space-y-2">
                  <div className="text-[11px] text-zinc-400 uppercase">Preceding Hash H(N-1)</div>
                  <div className="text-xs font-bold text-zinc-300 break-all">
                    {activeLog.previousHash}
                  </div>
                </div>

                <div className="text-[11px] text-zinc-400 space-y-1 pt-1">
                  <div>Algorithm: <span className="text-white font-bold">{activeLog.hashAlgorithm.toUpperCase()}</span></div>
                  <div>Ledger Version: <span className="text-white font-bold">v{activeLog.chainVersion}</span></div>
                  <div>Idempotency Key: <span className="text-orange-400">{activeLog.idempotencyKey || "N/A"}</span></div>
                </div>
              </div>
            )}

            {/* Drawer Tab 3: Replay cURL Command */}
            {activeDrawerTab === "curl" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-zinc-400">Terminal Command</span>
                  <button
                    onClick={() => copyToClipboard(getCurlCode(activeLog), "curl_code")}
                    className="flex items-center gap-1 text-[11px] font-mono text-zinc-400 hover:text-white px-2 py-0.5 border border-zinc-700 bg-zinc-900 rounded-none"
                  >
                    {copiedField === "curl_code" ? (
                      <>
                        <Check size={12} className="text-emerald-500" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy cURL</span>
                      </>
                    )}
                  </button>
                </div>

                <pre
                  className={cn(
                    "p-3 text-xs font-mono overflow-x-auto max-h-80 border rounded-none",
                    isDark
                      ? "bg-zinc-950 border-zinc-800 text-zinc-300"
                      : "bg-zinc-50 border-zinc-200 text-zinc-800",
                  )}
                >
                  {getCurlCode(activeLog)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

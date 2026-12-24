import { useState } from "react";
import type { FormEvent } from "react";
import {
  KeyRound,
  Plus,
  Copy,
  Check,
  AlertTriangle,
  RotateCcw,
  Trash2,
  X,
  Lock,
} from "lucide-react";
import { useDashboard } from "../../context/DashboardContext";
import { useTheme } from "../../context/ThemeContext";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";

export function DashboardApiKeysTab() {
  const { isDark } = useTheme();
  const { apiKeys, generateApiKey, revokeApiKey, rotateApiKey } = useDashboard();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyEnv, setNewKeyEnv] = useState<"PRODUCTION" | "TEST">("PRODUCTION");
  const [newKeyScopes, setNewKeyScopes] = useState<string[]>([
    "logs:write",
    "logs:read",
  ]);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyKeyId, setBusyKeyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    if (!newKeyName.trim() || newKeyScopes.length === 0) {
      return;
    }

    setIsSubmitting(true);
    setActionError(null);

    try {
      const { rawSecretKey } = await generateApiKey(
        newKeyName,
        newKeyEnv,
        newKeyScopes,
      );
      setRevealedSecret(rawSecretKey);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to create API key",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRotateKey(id: string) {
    setBusyKeyId(id);
    setActionError(null);

    try {
      const { rawSecretKey } = await rotateApiKey(id);
      setRevealedSecret(rawSecretKey);
      setIsCreateModalOpen(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to rotate API key",
      );
    } finally {
      setBusyKeyId(null);
    }
  }

  async function handleRevokeKey(id: string) {
    setBusyKeyId(id);
    setActionError(null);

    try {
      await revokeApiKey(id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to revoke API key",
      );
    } finally {
      setBusyKeyId(null);
    }
  }

  function handleCloseModal() {
    setIsCreateModalOpen(false);
    setRevealedSecret(null);
    setActionError(null);
    setNewKeyName("");
    setNewKeyScopes(["logs:write", "logs:read"]);
  }

  function copySecretToClipboard() {
    if (revealedSecret) {
      void navigator.clipboard.writeText(revealedSecret);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  }

  function toggleScope(scope: string) {
    setNewKeyScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with CTA Button */}
      <div
        className={cn(
          "p-5 border rounded-none flex flex-col sm:flex-row sm:items-center justify-between gap-4",
          isDark
            ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
            : "bg-white border-zinc-200 text-zinc-900 shadow-sm",
        )}
      >
        <div>
          <div className="flex items-center gap-2">
            <KeyRound size={18} className="text-orange-500" />
            <h3 className="text-sm font-bold uppercase tracking-tight font-mono">
              API Keys &amp; Ingestion Tokens
            </h3>
          </div>
          <p className="text-xs text-zinc-400 mt-1 font-mono">
            Manage secret authentication credentials used by the Node SDK and REST API.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          className="h-9 px-4 text-xs font-mono font-bold uppercase bg-orange-600 hover:bg-orange-500 text-white rounded-none border border-orange-500 flex items-center gap-2"
        >
          <Plus size={14} />
          <span>Generate New Key</span>
        </Button>
      </div>

      {actionError && (
        <div className="p-3 border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-mono flex items-center gap-2">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Keys Table */}
      <div
        className={cn(
          "border rounded-none overflow-hidden",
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
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Key Prefix</th>
                <th className="py-3 px-4">Scopes</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4">Last Used</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {apiKeys.map((key) => {
                const isActive = key.status === "ACTIVE";

                return (
                  <tr
                    key={key.id}
                    className={cn(
                      "transition-colors",
                      isDark ? "hover:bg-zinc-900/60" : "hover:bg-zinc-50",
                    )}
                  >
                    <td className="py-3.5 px-4 font-bold">
                      <div className="flex items-center gap-2">
                        <span className={isDark ? "text-white" : "text-zinc-900"}>
                          {key.name}
                        </span>
                        <span
                          className={cn(
                            "px-1.5 py-0.2 text-[10px] uppercase rounded-none border font-mono font-normal",
                            key.environment === "PRODUCTION"
                              ? isDark
                                ? "bg-orange-500/10 text-orange-400 border-orange-500/30"
                                : "bg-orange-50 text-orange-700 border-orange-200"
                              : isDark
                                ? "bg-blue-500/10 text-blue-400 border-blue-500/30"
                                : "bg-blue-50 text-blue-700 border-blue-200",
                          )}
                        >
                          {key.environment}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-400 font-mono">
                      {key.prefix}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {key.scopes.map((scope) => (
                          <span
                            key={scope}
                            className="px-1.5 py-0.5 text-[10px] bg-zinc-800/70 text-zinc-300 border border-zinc-700 rounded-none"
                          >
                            {scope}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-400">
                      {new Date(key.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-zinc-400">{key.lastUsedAt}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          "px-2 py-0.5 text-[10px] font-bold rounded-none border",
                          isActive
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                            : "bg-zinc-800 text-zinc-400 border-zinc-700",
                        )}
                      >
                        {key.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isActive ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void handleRotateKey(key.id)}
                            disabled={busyKeyId === key.id}
                            className="p-1.5 text-zinc-400 hover:text-orange-400 border border-zinc-700 bg-zinc-900 rounded-none transition-colors disabled:opacity-50"
                            title="Rotate Key"
                          >
                            <RotateCcw size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRevokeKey(key.id)}
                            disabled={busyKeyId === key.id}
                            className="p-1.5 text-zinc-400 hover:text-red-400 border border-zinc-700 bg-zinc-900 rounded-none transition-colors disabled:opacity-50"
                            title="Revoke Key"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-zinc-600 font-mono">Revoked</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* "Generate New API Key" Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={handleCloseModal}
          />

          <div
            className={cn(
              "relative w-full max-w-lg p-6 border shadow-2xl z-10 rounded-none transition-all",
              isDark
                ? "bg-[#0a0a0c] border-zinc-800 text-zinc-100"
                : "bg-white border-zinc-200 text-zinc-900",
            )}
          >
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-100 p-1"
            >
              <X size={18} />
            </button>

            {!revealedSecret ? (
              /* Step 1: Configuration Form */
              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold uppercase font-mono">
                  <KeyRound size={18} className="text-orange-500" />
                  <span>Generate New API Key</span>
                </div>
                <p className="text-xs text-zinc-400">
                  Configure scopes and environment for the secret ingestion token.
                </p>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                    Key Name / Identifier
                  </label>
                  <input
                    type="text"
                    required
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="e.g. Production Ingestion Primary"
                    className={cn(
                      "w-full h-9 px-3 text-xs font-mono border rounded-none focus:outline-none focus:ring-1 focus:ring-orange-500",
                      isDark
                        ? "bg-zinc-950 border-zinc-800 text-white"
                        : "bg-zinc-50 border-zinc-300 text-zinc-900",
                    )}
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                    Environment
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["PRODUCTION", "TEST"] as const).map((env) => (
                      <button
                        key={env}
                        type="button"
                        onClick={() => setNewKeyEnv(env)}
                        className={cn(
                          "py-2 text-xs font-mono font-bold uppercase border rounded-none transition-colors",
                          newKeyEnv === env
                            ? "bg-orange-500/10 border-orange-500 text-orange-400"
                            : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white",
                        )}
                      >
                        {env === "PRODUCTION" ? "pl_live_ (Production)" : "pl_test_ (Test/CI)"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                    Permission Scopes
                  </label>
                  <div className="space-y-1.5">
                    {[
                      { id: "logs:write", label: "logs:write (Ingest audit records)" },
                      { id: "logs:read", label: "logs:read (Query sequence entries)" },
                      { id: "logs:verify", label: "logs:verify (Cryptographic verification)" },
                    ].map((s) => (
                      <label
                        key={s.id}
                        className="flex items-center gap-2 text-xs font-mono cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={newKeyScopes.includes(s.id)}
                          onChange={() => toggleScope(s.id)}
                          className="rounded-none border-zinc-700 text-orange-500 focus:ring-0"
                        />
                        <span className={isDark ? "text-zinc-300" : "text-zinc-700"}>
                          {s.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCloseModal}
                    className="text-xs font-mono h-9 rounded-none"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={!newKeyName.trim() || newKeyScopes.length === 0 || isSubmitting}
                    className="text-xs font-mono font-bold uppercase h-9 bg-orange-600 hover:bg-orange-500 text-white rounded-none border border-orange-500"
                  >
                    {isSubmitting ? "Creating..." : "Create API Key"}
                  </Button>
                </div>
              </form>
            ) : (
              /* Step 2: One-Time Secret Key Reveal */
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold uppercase font-mono text-emerald-400">
                  <Lock size={18} />
                  <span>API Key Created Successfully</span>
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-none text-xs font-mono text-amber-400 flex items-start gap-2">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>
                    Copy this secret key immediately. For security, ProofLog will{" "}
                    <strong>never</strong> display this secret again.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                    Your Secret API Key
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={revealedSecret}
                      className="w-full h-10 px-3 text-xs font-mono bg-zinc-950 border border-zinc-800 text-orange-400 font-bold select-all rounded-none"
                    />
                    <Button
                      type="button"
                      variant="primary"
                      onClick={copySecretToClipboard}
                      className="h-10 px-4 text-xs font-mono font-bold uppercase bg-orange-600 hover:bg-orange-500 text-white rounded-none border border-orange-500 flex items-center gap-1.5 shrink-0"
                    >
                      {copiedKey ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedKey ? "Copied!" : "Copy"}</span>
                    </Button>
                  </div>
                </div>

                <div className="pt-3 flex justify-end">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCloseModal}
                    className="text-xs font-mono h-9 rounded-none px-5"
                  >
                    I Have Saved My Secret Key
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

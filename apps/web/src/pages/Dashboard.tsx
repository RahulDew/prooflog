import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  OrganizationSwitcher,
  useAuth,
  useOrganization,
  useUser,
} from "@clerk/react";
import {
  Key,
  Shield,
  Plus,
  Copy,
  Check,
  AlertTriangle,
  Trash2,
  ArrowRight,
  Clock,
  Building2,
} from "lucide-react";
import { SEO } from "../components/SEO";
import { Button } from "../components/ui/Button";
import { CodeBlock } from "../components/CodeBlock";
import { API_BASE_URL } from "../constants/config.constants";
import {
  API_KEY_SCOPE_OPTIONS,
  DEFAULT_API_KEY_SCOPES,
} from "../constants/dashboard.constants";
import type {
  ApiKeyRecord,
  ApiKeyScope,
  OrganisationInfo,
} from "../types/dashboard.types";

export default function Dashboard() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const { organization } = useOrganization();

  const [orgInfo, setOrgInfo] = useState<OrganisationInfo | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [keyName, setKeyName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<ApiKeyScope[]>(
    DEFAULT_API_KEY_SCOPES,
  );
  const [isCreating, setIsCreating] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  const activeWorkspaceKey = organization?.id ?? user?.id ?? "personal";

  const copyText = async (value: string, id: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failures in restricted browser contexts
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setIsLoading(true);
      setError(null);
      setNewlyCreatedKey(null);
      setConfirmRevokeId(null);

      try {
        const token = await getToken();
        if (!token) {
          if (!cancelled) {
            setError("Unable to retrieve Clerk session token.");
          }

          return;
        }

        const headers = { Authorization: `Bearer ${token}` };
        const [meRes, keysRes] = await Promise.all([
          fetch(`${API_BASE_URL}/v1/me`, { headers }),
          fetch(`${API_BASE_URL}/v1/api-keys`, { headers }),
        ]);

        if (cancelled) {
          return;
        }

        if (!meRes.ok || !keysRes.ok) {
          const failed = !meRes.ok ? meRes : keysRes;
          const body = await failed.json().catch(() => null);
          setError(body?.error || `Request failed (HTTP ${failed.status})`);
          return;
        }

        const [meJson, keysJson] = await Promise.all([
          meRes.json(),
          keysRes.json(),
        ]);

        if (cancelled) {
          return;
        }

        if (meJson.success && meJson.data?.organisation) {
          setOrgInfo(meJson.data.organisation);
        }

        if (keysJson.success && Array.isArray(keysJson.data?.keys)) {
          setApiKeys(keysJson.data.keys);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard data",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [getToken, activeWorkspaceKey]);

  const toggleScope = (scope: ApiKeyScope) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  };

  const handleCreateKey = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = keyName.trim();
    if (!trimmed || selectedScopes.length === 0) {
      return;
    }

    setIsCreating(true);
    setError(null);
    setNewlyCreatedKey(null);

    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE_URL}/v1/api-keys`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: trimmed,
          scopes: selectedScopes,
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error || `Failed to create API key (HTTP ${res.status})`);
        return;
      }

      setNewlyCreatedKey(json.data.key);
      setApiKeys((prev) => [json.data.apiKey, ...prev]);
      setKeyName("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create API key",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleRevokeKey = async (id: string) => {
    setRevokingId(id);
    setError(null);

    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE_URL}/v1/api-keys/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error || `Failed to revoke API key (HTTP ${res.status})`);
        return;
      }

      setApiKeys((prev) =>
        prev.map((key) => (key.id === id ? json.data.apiKey : key)),
      );
      setConfirmRevokeId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to revoke API key",
      );
    } finally {
      setRevokingId(null);
    }
  };

  const orgIdForSnippet = orgInfo?.id ?? "your-organisation-id";
  const sdkSnippet = `import { ProofLog } from "@prooflog/node";

const client = new ProofLog({
  apiKey: process.env.PROOFLOG_API_KEY,
  baseUrl: "${API_BASE_URL}",
});

await client.ingest("${orgIdForSnippet}", {
  action: "user.login",
  actor: { id: "user_123" },
  idempotencyKey: crypto.randomUUID(),
});`;

  return (
    <div className="pt-24 pb-28 min-h-screen transition-colors bg-[#ffffff] text-zinc-900 dark:bg-[#050505] dark:text-zinc-100">
      <SEO
        title="Dashboard — ProofLog"
        description="Manage ProofLog workspaces, scoped API keys, and audit log verification."
        canonicalPath="/dashboard"
      />

      <main className="max-w-5xl mx-auto px-6 space-y-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
          <div className="space-y-1">
            <div className="badge-orange">
              <Shield className="w-3.5 h-3.5" />
              <span>Workspace Dashboard</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              {organization?.name ?? orgInfo?.name ?? "Personal Workspace"}
            </h1>
            <p className="text-xs font-mono text-muted-adaptive">
              Signed in as{" "}
              <span className="text-zinc-900 dark:text-zinc-200 font-bold">
                {user?.primaryEmailAddress?.emailAddress ?? user?.id}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <OrganizationSwitcher
              hidePersonal={false}
              afterCreateOrganizationUrl="/dashboard"
              afterSelectOrganizationUrl="/dashboard"
              afterSelectPersonalUrl="/dashboard"
            />
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-[4px] border bg-red-500/10 border-red-500/30 text-red-500 dark:text-red-400 text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Active Organisation Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
          <div className="card-surface p-5 space-y-2 md:col-span-2">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-adaptive font-bold">
              <Building2 className="w-3.5 h-3.5 text-orange-500" />
              <span>ProofLog Organisation ID</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <code className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 break-all">
                {isLoading ? "Loading..." : (orgInfo?.id ?? "Unavailable")}
              </code>
              {orgInfo?.id && (
                <button
                  type="button"
                  onClick={() => copyText(orgInfo.id, "org-id")}
                  className="px-2.5 py-1.5 rounded-[4px] border border-zinc-300 dark:border-zinc-800 hover:border-orange-500 text-xs flex items-center gap-1.5 shrink-0"
                >
                  {copiedId === "org-id" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
            </div>
            {orgInfo?.id && (
              <Link
                to={`/verification?org=${encodeURIComponent(orgInfo.id)}`}
                className="inline-flex items-center gap-1 text-[11px] text-orange-500 hover:underline font-bold pt-1"
              >
                <span>Open in Verification Console</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          <div className="card-surface p-5 space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-muted-adaptive font-bold">
              Plan & Storage Mode
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="badge-emerald uppercase">
                {orgInfo?.plan ?? "free"}
              </span>
              <span className="badge-blue uppercase">
                {orgInfo?.dbMode ?? "HOSTED"}
              </span>
            </div>
            <p className="text-[11px] text-muted-adaptive pt-1">
              {apiKeys.filter((k) => k.status.toUpperCase() === "ACTIVE").length}{" "}
              active API key(s)
            </p>
          </div>
        </div>

        {/* One-time Plaintext API Key Banner */}
        {newlyCreatedKey && (
          <div className="p-5 rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 space-y-3 font-mono">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider">
                <Key className="w-4 h-4" />
                <span>API Key Created — Copy It Now</span>
              </div>
              <button
                type="button"
                onClick={() => setNewlyCreatedKey(null)}
                className="text-[11px] text-muted-adaptive hover:underline"
              >
                Dismiss
              </button>
            </div>
            <p className="text-[11px] text-zinc-700 dark:text-zinc-300">
              For security, ProofLog only stores the SHA-256 hash of this key.
              You will not be able to view it again.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <code className="flex-1 px-3 py-2.5 rounded-[4px] bg-white dark:bg-black border border-emerald-500/30 text-xs break-all text-zinc-900 dark:text-emerald-300">
                {newlyCreatedKey}
              </code>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => copyText(newlyCreatedKey, "new-key")}
                leftIcon={
                  copiedId === "new-key" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )
                }
              >
                {copiedId === "new-key" ? "Copied" : "Copy Key"}
              </Button>
            </div>
          </div>
        )}

        {/* Create API Key Form */}
        <section className="card-surface space-y-5">
          <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <Plus className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider">
              Create API Key
            </h2>
          </div>

          <form onSubmit={handleCreateKey} className="space-y-4 font-mono">
            <div>
              <label
                htmlFor="api-key-name"
                className="block text-[11px] font-bold uppercase tracking-wider text-muted-adaptive mb-2"
              >
                Key Name
              </label>
              <input
                id="api-key-name"
                type="text"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="e.g. Production Backend"
                maxLength={80}
                required
                className="input-base"
              />
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-adaptive mb-2">
                Scopes
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {API_KEY_SCOPE_OPTIONS.map((scope) => {
                  const checked = selectedScopes.includes(scope.id);
                  return (
                    <label
                      key={scope.id}
                      className={`p-3 rounded-[4px] border cursor-pointer transition-colors space-y-1 ${
                        checked
                          ? "border-orange-500 bg-orange-500/5"
                          : "border-zinc-300 dark:border-zinc-800 hover:border-zinc-400"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleScope(scope.id)}
                          className="accent-orange-500"
                        />
                        <span className="text-xs font-bold">{scope.label}</span>
                      </div>
                      <p className="text-[10px] text-muted-adaptive pl-5">
                        {scope.description}
                      </p>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isCreating}
                disabled={!keyName.trim() || selectedScopes.length === 0}
                leftIcon={<Key className="w-3.5 h-3.5" />}
              >
                Generate API Key
              </Button>
            </div>
          </form>
        </section>

        {/* API Keys List */}
        <section className="card-surface space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider">
                API Keys
              </h2>
            </div>
            <span className="text-[11px] font-mono text-muted-adaptive">
              {apiKeys.length} total
            </span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-xs font-mono text-muted-adaptive">
              <Clock className="w-5 h-5 animate-spin mx-auto mb-2 text-orange-500" />
              Loading API keys...
            </div>
          ) : apiKeys.length === 0 ? (
            <div className="p-8 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-[4px] text-center text-xs font-mono text-muted-adaptive">
              No API keys created for this workspace yet. Generate one above to
              start ingesting audit logs.
            </div>
          ) : (
            <div className="space-y-3 font-mono">
              {apiKeys.map((apiKey) => {
                const isActive = apiKey.status.toUpperCase() === "ACTIVE";
                const isConfirming = confirmRevokeId === apiKey.id;

                return (
                  <div
                    key={apiKey.id}
                    className="p-4 rounded-[4px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          {apiKey.name || "Untitled Key"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase border ${
                            isActive
                              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                              : "bg-red-500/10 text-red-500 border-red-500/30"
                          }`}
                        >
                          {apiKey.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-adaptive">
                        <code>{apiKey.prefix}</code>
                        <span>
                          Created{" "}
                          {new Date(apiKey.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {apiKey.scopes.map((scope) => (
                          <span
                            key={scope}
                            className="px-2 py-0.5 rounded-[4px] text-[10px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                          >
                            {scope}
                          </span>
                        ))}
                      </div>
                    </div>

                    {isActive && (
                      <div className="flex items-center gap-2 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRevokeKey(apiKey.id)}
                              disabled={revokingId === apiKey.id}
                              className="px-3 py-1.5 rounded-[4px] bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold uppercase disabled:opacity-60"
                            >
                              {revokingId === apiKey.id
                                ? "Revoking..."
                                : "Confirm Revoke"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeId(null)}
                              className="px-2.5 py-1.5 rounded-[4px] border border-zinc-300 dark:border-zinc-700 text-[11px]"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeId(apiKey.id)}
                            className="px-3 py-1.5 rounded-[4px] border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[11px] font-bold flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Revoke</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* SDK Quickstart */}
        <section className="card-surface space-y-4">
          <div className="space-y-1">
            <span className="section-tag-emerald block">Quickstart</span>
            <h2 className="text-lg font-bold font-mono">
              Ingest events with @prooflog/node
            </h2>
          </div>
          <CodeBlock
            code={sdkSnippet}
            language="typescript"
            title="prooflog-ingest.ts"
          />
        </section>
      </main>
    </div>
  );
}

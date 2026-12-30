import { SITE_URL } from "../constants/config.constants";
import { useAuth } from "@clerk/react";
import { useEffect, useEffectEvent, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Shield,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  Clock,
  Search,
} from "lucide-react";
import { CodeBlock } from "../components/CodeBlock";
import { VERIFICATION_CONTENT } from "../constants/verification.constants";
import { API_BASE_URL } from "../constants/config.constants";
import { Button } from "../components/ui/Button";
import { SEO } from "../components/SEO";

export interface VerificationProps {
  className?: string;
}

interface ExplorerLogEntry {
  sequence: number;
  action: string;
  actor: string | Record<string, unknown>;
  target?: string | Record<string, unknown> | null;
  hash: string;
  previousHash: string;
  createdAt: string;
}

interface VerificationReport {
  valid: boolean;
  totalEntries: number;
  tamperedAt?: number;
  reason?: string;
  expectedHash?: string;
  actualHash?: string;
  failedTimestamp?: string;
}

function formatParticipant(value: string | Record<string, unknown>): string {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value.email === "string") {
    return value.email;
  }

  if (typeof value.id === "string") {
    return value.id;
  }

  return JSON.stringify(value);
}

const SAMPLE_ORGS: Record<string, ExplorerLogEntry[]> = {
  org_acme_corp: [
    {
      sequence: 1,
      action: "organization.created",
      actor: "admin@acme.com",
      target: "org_acme_corp",
      hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      previousHash:
        "0000000000000000000000000000000000000000000000000000000000000000",
      createdAt: "2026-08-01T10:00:00Z",
    },
    {
      sequence: 2,
      action: "user.invited",
      actor: "admin@acme.com",
      target: "developer@acme.com",
      hash: "8f4e2b1a9c3d5e7f0b2a4c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f",
      previousHash:
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      createdAt: "2026-08-01T10:15:30Z",
    },
    {
      sequence: 3,
      action: "billing.subscription_upgraded",
      actor: "billing@acme.com",
      target: "plan_enterprise",
      hash: "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
      previousHash:
        "8f4e2b1a9c3d5e7f0b2a4c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f",
      createdAt: "2026-08-02T14:22:10Z",
    },
  ],
  org_security_hub: [
    {
      sequence: 1,
      action: "api_key.created",
      actor: "secops@securityhub.io",
      target: "key_live_prod_99",
      hash: "7f8e9d0c1b2a3f4e5d6c7b8a9f0e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e",
      previousHash:
        "0000000000000000000000000000000000000000000000000000000000000000",
      createdAt: "2026-08-02T08:00:00Z",
    },
    {
      sequence: 2,
      action: "auth.mfa_enforced",
      actor: "system_policy",
      target: "all_users",
      hash: "3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a",
      previousHash:
        "7f8e9d0c1b2a3f4e5d6c7b8a9f0e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e",
      createdAt: "2026-08-02T09:30:45Z",
    },
  ],
};

const verificationJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Zero-Trust Hash Chain Verification",
  description:
    "Mathematical and cryptographic proof verification engine for SHA-384 audit log chains.",
  url: `${SITE_URL}/verification`,
};

export default function Verification() {
  const { userId, orgId } = useAuth();
  // Discard results and in-flight view state when the active workspace changes.
  return <WorkspaceVerifier key={JSON.stringify([userId, orgId])} />;
}

function WorkspaceVerifier() {
  const { getToken } = useAuth();
  const [searchParams] = useSearchParams();
  const orgQueryParam = searchParams.get("org")?.trim() || "";
  const [selectedOrg, setSelectedOrg] = useState(
    orgQueryParam || "org_acme_corp",
  );
  const [customLogs, setCustomLogs] = useState<ExplorerLogEntry[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [verificationReport, setVerificationReport] =
    useState<VerificationReport | null>(
      orgQueryParam
        ? null
        : {
            valid: true,
            totalEntries: SAMPLE_ORGS.org_acme_corp.length,
          },
    );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Derive active logs: if custom org key exists in sample, use sample; if custom org searched, use custom logs (or empty array)
  const isSamplePreset = Object.hasOwn(SAMPLE_ORGS, selectedOrg.trim());
  const activeLogs = isSamplePreset
    ? SAMPLE_ORGS[selectedOrg.trim()]
    : (customLogs ?? []);

  async function runVerification(orgId: string) {
    const trimmed = orgId.trim();
    setErrorMessage(null);

    if (!trimmed) {
      setCustomLogs([]);
      setVerificationReport(null);
      return;
    }

    if (Object.hasOwn(SAMPLE_ORGS, trimmed)) {
      setCustomLogs(null);
      setVerificationReport({
        valid: true,
        totalEntries: SAMPLE_ORGS[trimmed].length,
      });
      return;
    }

    setIsLoading(true);
    setVerificationReport(null);

    try {
      const token = await getToken();
      if (!token)
        throw new Error(
          "Your session expired. Sign in again to verify this trail.",
        );
      const headers = { Authorization: `Bearer ${token}` };
      const encodedOrg = encodeURIComponent(trimmed);

      const [verifyRes, entriesRes] = await Promise.all([
        fetch(`${API_BASE_URL}/v1/verify?organisationId=${encodedOrg}`, {
          headers,
        }),
        fetch(
          `${API_BASE_URL}/v1/entries?organisationId=${encodedOrg}&limit=50&order=desc`,
          { headers },
        ),
      ]);

      if (!verifyRes.ok || !entriesRes.ok) {
        const failedRes = !verifyRes.ok ? verifyRes : entriesRes;
        const errBody = await failedRes.json().catch(() => null);
        setErrorMessage(
          errBody?.error ||
            `Verification request failed (HTTP ${failedRes.status})`,
        );
        setCustomLogs([]);
        return;
      }

      const [verifyJson, entriesJson] = await Promise.all([
        verifyRes.json(),
        entriesRes.json(),
      ]);

      if (verifyJson.success && verifyJson.data) {
        setVerificationReport(verifyJson.data);
      }

      if (entriesJson.success && Array.isArray(entriesJson.data?.data)) {
        setCustomLogs(entriesJson.data.data);
      } else {
        setCustomLogs([]);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to reach verification API",
      );
      setCustomLogs([]);
    } finally {
      setIsLoading(false);
    }
  }

  const verifyLinkedOrg = useEffectEvent((id: string) => {
    void runVerification(id);
  });

  useEffect(() => {
    if (orgQueryParam) {
      setSelectedOrg(orgQueryParam);
      verifyLinkedOrg(orgQueryParam);
    }
  }, [orgQueryParam]);

  function handleSelectPreset(presetKey: string) {
    setSelectedOrg(presetKey);
    setCustomLogs(null);
    setErrorMessage(null);
    setVerificationReport({
      valid: true,
      totalEntries: SAMPLE_ORGS[presetKey].length,
    });
  }
  return (
    <div className="paper-page">
      <SEO
        title="Zero-Trust Chain Verification — ProofLog Engine"
        description="Verify cryptographic SHA-384 hash chains, log immutability, and tamper-evident guarantees mathematically in real time."
        canonicalPath="/verification"
        jsonLd={verificationJsonLd}
      />
      <main className="verify-column">
        <header className="page-intro">
          <span>Verification</span>
          <h1>Check an audit trail</h1>
          <p>
            Choose a sample to explore the format, or enter your active
            workspace ID to check its recorded events.
          </p>
        </header>
        <section className="verify-panel">
          {/* Org Selector & Input Bar */}
          <div className="space-y-4 mb-6">
            <div>
              <label htmlFor="org-input" className="block font-medium mb-2">
                Organization ID
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    id="org-input"
                    type="text"
                    disabled={isLoading}
                    value={selectedOrg}
                    onChange={(e) => {
                      setSelectedOrg(e.target.value);
                      setVerificationReport(null);
                      setCustomLogs(null);
                      setErrorMessage(null);
                    }}
                    placeholder="org_…"
                    className="input-base text-xs font-mono w-full"
                  />
                  <Search className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400" />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isLoading || !selectedOrg.trim()}
                  onClick={() => runVerification(selectedOrg)}
                  leftIcon={<Shield className="w-4 h-4" />}
                >
                  Verify Chain
                </Button>
              </div>
            </div>

            {/* Quick Sample Preset Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted-adaptive">
              <span>Samples</span>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleSelectPreset("org_acme_corp")}
                className={`px-2.5 py-1 border text-[11px] rounded-lg transition-colors ${
                  selectedOrg === "org_acme_corp"
                    ? "border-orange-500 text-orange-500 bg-orange-500/10 font-bold"
                    : "border-zinc-300 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                org_acme_corp
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleSelectPreset("org_security_hub")}
                className={`px-2.5 py-1 border text-[11px] rounded-lg transition-colors ${
                  selectedOrg === "org_security_hub"
                    ? "border-orange-500 text-orange-500 bg-orange-500/10 font-bold"
                    : "border-zinc-300 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                org_security_hub
              </button>
            </div>
          </div>

          {/* Error State */}
          {!isLoading && errorMessage && (
            <div className="mb-6 p-4 rounded-xl border bg-red-500/10 border-red-500/30 text-red-400 text-xs font-mono flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Verification Status Banner */}
          {!isLoading &&
            verificationReport &&
            verificationReport.valid &&
            activeLogs.length > 0 && (
              <div className="verify-result" role="status">
                <CheckCircle size={18} />
                {isSamplePreset
                  ? "Sample data · " +
                    activeLogs.length +
                    " events. No live verification performed."
                  : verificationReport.totalEntries +
                    " events verified. All links match."}
              </div>
            )}

          {/* Tampering Detected Banner */}
          {!isLoading && verificationReport && !verificationReport.valid && (
            <div className="mb-6 p-4 rounded-xl border bg-red-500/10 border-red-500/40 text-red-300 text-xs font-mono space-y-2">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-red-400 font-bold">
                  <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <span>
                    TAMPERING DETECTED AT SEQUENCE #
                    {verificationReport.tamperedAt ?? "unknown"}
                  </span>
                </div>
                <span className="text-[10px] uppercase font-bold bg-red-500/20 text-red-400 px-2 py-0.5 rounded">
                  CHAIN BROKEN
                </span>
              </div>
              {verificationReport.reason && (
                <p className="text-[11px] text-red-300/90">
                  {verificationReport.reason}
                </p>
              )}
              {(verificationReport.expectedHash ||
                verificationReport.actualHash) && (
                <div className="pt-2 border-t border-red-500/20 grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <span className="text-emerald-400 font-bold">
                      Expected Hash:
                    </span>{" "}
                    <span className="break-all text-zinc-300">
                      {verificationReport.expectedHash}
                    </span>
                  </div>
                  <div>
                    <span className="text-red-400 font-bold">Stored Hash:</span>{" "}
                    <span className="break-all text-zinc-300">
                      {verificationReport.actualHash}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="p-8 text-center text-xs font-mono text-muted-adaptive">
              <Clock className="w-5 h-5 animate-spin mx-auto mb-2 text-orange-500" />
              Fetching audit log chain for "{selectedOrg}"...
            </div>
          )}

          {/* Empty State when no logs exist for typed org */}
          {!isLoading &&
            !errorMessage &&
            customLogs !== null &&
            activeLogs.length === 0 && (
              <div className="p-8 border rounded-xl border-dashed border-zinc-300 dark:border-zinc-800 text-center space-y-3 font-mono">
                <Shield className="w-8 h-8 text-zinc-400 mx-auto" />
                <div>
                  <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                    No Audit Logs Found for "{selectedOrg}"
                  </h4>
                  <p className="text-xs text-muted-adaptive mt-1 max-w-md mx-auto">
                    There are no stored audit logs for this Organization ID yet.
                    Push event logs via the <code>@prooflog/node</code> SDK or
                    API gateway to render them live here.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectPreset("org_acme_corp");
                    }}
                    className="text-xs text-orange-500 hover:underline font-bold"
                  >
                    ← View sample demo organization (org_acme_corp)
                  </button>
                </div>
              </div>
            )}

          {/* Real-Time Event Block Chain Explorer */}
          {!isLoading && activeLogs.length > 0 && (
            <div className="space-y-3 font-mono text-xs">
              <h4 className="text-xs uppercase font-bold text-muted-adaptive tracking-wider mb-2">
                Events ({activeLogs.length})
              </h4>

              {activeLogs.map((log) => {
                const isTampered =
                  verificationReport &&
                  !verificationReport.valid &&
                  verificationReport.tamperedAt === log.sequence;

                return (
                  <div
                    key={log.hash}
                    className={`p-4 border rounded-xl space-y-2 transition-colors ${
                      isTampered
                        ? "border-red-500/60 bg-red-950/20"
                        : "border-zinc-200 dark:border-zinc-800/80 bg-card hover:border-orange-500/40"
                    }`}
                  >
                    <div className="flex flex-wrap gap-2 items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-orange-500/10 border border-orange-500/30 text-orange-500 font-bold text-[10px] rounded">
                          BLOCK #{log.sequence}
                        </span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {log.action}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-adaptive">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-adaptive">
                      <span>
                        Actor:{" "}
                        <strong className="text-zinc-700 dark:text-zinc-300">
                          {formatParticipant(log.actor)}
                        </strong>
                      </span>
                      {log.target && (
                        <span>
                          Target:{" "}
                          <strong className="text-zinc-700 dark:text-zinc-300">
                            {formatParticipant(log.target)}
                          </strong>
                        </span>
                      )}
                    </div>

                    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-900 grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px] text-zinc-500">
                      <div>
                        <span className="text-orange-500 font-bold">
                          Event hash:
                        </span>{" "}
                        <span className="text-muted-adaptive break-all">
                          {log.hash}
                        </span>
                      </div>
                      <div>
                        <span className="text-blue-400 font-bold">
                          Previous Hash:
                        </span>{" "}
                        <span className="text-muted-adaptive break-all">
                          {log.previousHash}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* SDK Verification Alternative Guide */}
        <div className="verify-guide">
          <div className="mb-4">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-500 font-bold block mb-1">
              {VERIFICATION_CONTENT.sdkSection.tag}
            </span>
            <h3 className="text-2xl font-semibold">
              {VERIFICATION_CONTENT.sdkSection.title}
            </h3>
          </div>

          <p className="mb-4 leading-relaxed text-muted-adaptive">
            {VERIFICATION_CONTENT.sdkSection.description}
          </p>

          <CodeBlock
            code={VERIFICATION_CONTENT.sdkSection.codeSnippet}
            language="typescript"
            title="sdk-verify.ts"
          />

          <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 flex items-center justify-between text-xs font-mono">
            <span>{VERIFICATION_CONTENT.sdkSection.linkPrompt}</span>
            <Link
              to={VERIFICATION_CONTENT.sdkSection.linkUrl}
              className="text-orange-500 hover:text-orange-600 font-bold flex items-center gap-1"
            >
              <span>{VERIFICATION_CONTENT.sdkSection.linkText}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

import { useEffect } from "react";
import { ShieldCheck, ShieldAlert, Shield } from "lucide-react";
import { useDashboard } from "../../context/DashboardContext";
import { DashboardLedgerTab } from "./DashboardLedgerTab";

function Verification() {
  const { verification, verify, logs } = useDashboard();
  const report = verification.state === "complete" ? verification : null;
  const mismatch = report && !report.result.valid;
  const stale = report && report.head !== logs?.[0]?.hash;
  const verified = report && !mismatch && !stale;
  const Icon = mismatch ? ShieldAlert : verified ? ShieldCheck : Shield;
  let title = "Verification hasn’t run yet";
  let description = "Run a check to inspect the links between recorded events.";
  if (verification.state === "checking") {
    title = "Checking audit trail…";
    description = "Waiting for the verification result.";
  }
  if (verification.state === "failed") {
    title = "Couldn’t verify the audit trail";
    description =
      "The check did not finish. Check your connection and try again.";
  }
  if (report) {
    const { totalEntries, tamperedAt } = report.result;
    title = mismatch
      ? "Integrity check failed"
      : stale
        ? "Audit trail changed since the last check"
        : "Audit trail verified";
    description = mismatch
      ? `Mismatch${tamperedAt != null ? " at entry #" + tamperedAt : ""} · ${report.checkedAt}`
      : `${totalEntries.toLocaleString()} ${totalEntries === 1 ? "event" : "events"} checked · ${report.checkedAt}`;
  }
  return (
    <div className="pl-panel pl-check">
      <Icon className={mismatch ? "pl-danger" : verified ? "pl-success" : ""} />
      <div role="status">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <button
        className="pl-primary"
        disabled={verification.state === "checking"}
        onClick={verify}
      >
        {verification.state === "checking"
          ? "Checking…"
          : report
            ? "Verify again"
            : "Verify audit trail"}
      </button>
    </div>
  );
}
export function DashboardOverviewTab({ go }: { go: (tab: string) => void }) {
  const { logs, summary, refresh } = useDashboard();
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <>
      {summary && (
        <div className="pl-panel pl-row">
          <dl className="pl-stats">
            <div>
              <dt>Total events</dt>
              <dd>{summary.total.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Last 24 hours</dt>
              <dd>{summary.last24h.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Unique actors</dt>
              <dd>{summary.actors.toLocaleString()}</dd>
            </div>
          </dl>
          <button className="pl-link" onClick={refresh}>
            Refresh overview
          </button>
        </div>
      )}
      {!!logs?.length && <Verification />}
      <DashboardLedgerTab recent go={go} />
    </>
  );
}

import { useLedgerPage } from "../../context/useLedgerPage";
import { useState, useRef } from "react";
import { ArrowRight, ChevronRight, X, RefreshCw, Radio } from "lucide-react";
import { CopyButton } from "../ui/CopyButton";
import { useDashboard } from "../../context/DashboardContext";
import { API_BASE_URL, WEB_URL } from "../../constants/config.constants";
import type { ApiLogEntry } from "../../lib/api";

function shellQuote(value: string) {
  return "'" + value.replaceAll("'", "'\\''") + "'";
}
function eventTime(entry: ApiLogEntry) {
  return new Date(entry.createdAt).toISOString().slice(0, 19).replace("T", " ");
}

function EventDetails({ entry }: { entry: ApiLogEntry }) {
  const [mode, setMode] = useState("Event");
  const { action, actor, target, metadata } = entry;
  const command = `curl ${shellQuote(API_BASE_URL + "/v1/ingest")} \\
  -H "Authorization: Bearer $PROOFLOG_API_KEY" \\
  -H 'Content-Type: application/json' \\
  --data-raw ${shellQuote(JSON.stringify({ action, actor, target: target ?? undefined, metadata: metadata ?? {} }))}`;
  const text = mode === "cURL" ? command : JSON.stringify(entry, null, 2);
  return (
    <>
      <h2>{action}</h2>
      <dl className="pl-summary">
        <dt>Actor</dt>
        <dd>{String(actor.email || actor.id)}</dd>
        <dt>Target</dt>
        <dd>{String(target?.id ?? "—")}</dd>
        <dt>Time</dt>
        <dd>{eventTime(entry)} UTC</dd>
      </dl>
      <div className="pl-actions">
        {["Event", "Hashes", "cURL"].map((t) => (
          <button key={t} aria-pressed={mode === t} onClick={() => setMode(t)}>
            {t}
          </button>
        ))}
      </div>
      {mode === "Hashes" ? (
        [
          ["Entry hash", entry.hash],
          ["Previous hash", entry.previousHash],
        ].map(([name, value]) => (
          <div key={name}>
            <div className="pl-row">
              {name}
              <CopyButton text={value} description={"Copy " + name} />
            </div>
            <code>{value}</code>
          </div>
        ))
      ) : (
        <>
          <div className="pl-row">
            <small>
              {mode === "cURL"
                ? "Running this command creates a new event."
                : "Recorded event"}
            </small>
            <CopyButton
              key={mode}
              text={text}
              label={mode === "cURL" ? "Copy cURL" : "Copy JSON"}
            />
          </div>
          <pre>{text}</pre>
        </>
      )}
    </>
  );
}

export function DashboardLedgerTab({
  recent = false,
  go,
}: {
  recent?: boolean;
  go: (tab: string) => void;
}) {
  const overview = useDashboard();
  const ledger = useLedgerPage(!recent);
  const { category, query, live } = ledger;
  const { verification } = overview;
  const logs = recent ? overview.logs : ledger.page?.data;
  const logsFailed = recent
    ? overview.logsFailed
    : ledger.page?.success === false;
  const refresh = recent ? overview.refresh : ledger.refresh;
  const [selected, select] = useState<ApiLogEntry | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  if (logsFailed)
    return (
      <div role="alert" className="pl-empty">
        <h2>Audit logs are unavailable</h2>
        <p>Check your connection or workspace access.</p>
        <button className="pl-primary" onClick={refresh}>
          Retry
        </button>
      </div>
    );
  const visible = logs ?? [];
  const problem =
    verification.state === "complete" && !verification.result.valid
      ? verification.result.tamperedAt
      : undefined;
  return (
    <>
      {recent ? (
        logs?.length ? (
          <div className="pl-row">
            <h2>Recent events</h2>
            <button className="pl-link" onClick={() => go("logs")}>
              View audit logs <ArrowRight />
            </button>
          </div>
        ) : null
      ) : (
        <>
          <div className="pl-actions">
            <input
              type="search"
              aria-label="Search events"
              placeholder="Search events, actors or targets"
              value={query}
              maxLength={160}
              onChange={(e) => ledger.filter(e.target.value, category)}
            />
            <select
              aria-label="Event type"
              value={category}
              onChange={(e) => ledger.filter(query, e.target.value)}
            >
              <option value="">All types</option>
              {ledger.categories.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <button
              className="pl-outline"
              aria-label="Refresh logs"
              onClick={refresh}
            >
              <RefreshCw />
            </button>
            <button
              className="pl-outline"
              aria-pressed={live}
              onClick={ledger.toggle}
            >
              <Radio />
              {live ? "Pause updates" : "Live tail"}
            </button>
          </div>
          <p>
            {logs ? `${visible.length} events on this page` : "Loading events…"}
            {live && ledger.page?.reconnecting ? " · Reconnecting…" : live ? " · Refreshing every 5 seconds" : ""}
          </p>
        </>
      )}
      {!logs ? (
        recent && <p role="status">Loading events…</p>
      ) : visible.length ? (
        <div className="pl-table">
          <table>
            <thead>
              <tr>
                <th>Entry</th>
                <th>Event</th>
                <th>Actor</th>
                <th>Target</th>
                <th>Time · UTC</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((e) => (
                <tr
                  key={e.sequence}
                  onClick={() => {
                    select(e);
                    dialog.current?.showModal();
                  }}
                >
                  <td>
                    <code>#{e.sequence}</code>
                  </td>
                  <td>
                    <button aria-haspopup="dialog">{e.action}</button>
                    {problem === e.sequence && (
                      <small className="pl-danger">Mismatch</small>
                    )}
                  </td>
                  <td>{String(e.actor.email || e.actor.id)}</td>
                  <td>{String(e.target?.id ?? "—")}</td>
                  <td>
                    {eventTime(e)} <ChevronRight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : query || category || ledger.hasNewer ? (
        <div className="pl-panel">
          <p role="status">No matching events.</p>
          <button className="pl-link" onClick={() => ledger.filter("", "")}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="pl-panel">
          <h2>Record your first event</h2>
          <p>
            Use an API key with write access and send an event from your server.
          </p>
          <div className="pl-actions">
            <button className="pl-primary" onClick={() => go("keys")}>
              View API keys
            </button>
            <a href={WEB_URL + "/docs#quickstart"}>Read quickstart</a>
            <button onClick={refresh}>Refresh</button>
          </div>
        </div>
      )}
      {!recent && logs && (ledger.hasNewer || ledger.page?.hasMore) && (
        <div className="pl-row">
          <button
            className="pl-outline"
            disabled={!ledger.hasNewer}
            onClick={ledger.newer}
          >
            Newer events
          </button>
          <button
            className="pl-outline"
            disabled={!ledger.page?.hasMore}
            onClick={ledger.older}
          >
            Older events
          </button>
        </div>
      )}
      <dialog
        className="pl-event"
        aria-label="Event details"
        onClick={(event) => {
          if (
            event.target === event.currentTarget &&
            event.clientX < event.currentTarget.getBoundingClientRect().left
          )
            event.currentTarget.close();
        }}
        ref={dialog}
        onClose={() => select(null)}
      >
        <div className="pl-row">
          <small>Entry #{selected?.sequence}</small>
          <button
            aria-label="Close event"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {selected && <EventDetails entry={selected} />}
      </dialog>
    </>
  );
}

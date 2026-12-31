import { useState, useEffect, useRef, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { useDashboard } from "../../context/DashboardContext";
import {
  createApiKeyRequest,
  fetchApiKeys,
  revokeApiKeyRequest,
  type ApiKeyResponseItem,
} from "../../lib/api";
import { CopyButton } from "../ui/CopyButton";

const permissions = ["logs:write", "logs:read", "logs:verify"];
type Action = "Create" | "Rotate" | "Revoke";
export function DashboardApiKeysTab() {
  const { token, org } = useDashboard();
  const workspaceId = org?.id;
  const [keys, setKeys] = useState<ApiKeyResponseItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [action, setAction] = useState<Action>("Create");
  const [target, setTarget] = useState<ApiKeyResponseItem>();
  const [secret, setSecret] = useState("");
  const [unconfirmedId, setUnconfirmedId] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!workspaceId) return;
    let cancelled = false;
    token()
      .then((session) => fetchApiKeys(session, workspaceId))
      .then((data) => {
        if (!cancelled) {
          setKeys(data);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [token, attempt, workspaceId]);

  function open(kind: Action, key?: ApiKeyResponseItem) {
    setTarget(key);
    setAction(kind);
    setMessage("");
    setSecret("");
    dialog.current?.querySelector("form")?.reset();
    dialog.current?.showModal();
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !workspaceId || secret || uncertain) return;
    const operationId = crypto.randomUUID();
    const form = new FormData(e.currentTarget);
    setMessage("");
    setBusy(true);
    try {
      const session = await token();
      if (action === "Revoke" && target) {
        const updated = await revokeApiKeyRequest(session, workspaceId, target.id);
        setKeys(
          (prev) =>
            prev?.map((k) => (k.id === updated.id ? updated : k)) ?? null,
        );
        dialog.current?.close();
      } else {
        const name = target
          ? (target.name || "Key").slice(0, 53) + " (rotated)"
          : String(form.get("name") ?? "").trim();
        const scopes = target
          ? target.scopes
          : form.getAll("scopes").map(String);
        if (!name || !scopes.length) {
          setMessage("Enter a name and select at least one permission.");
          return;
        }
        const created = await createApiKeyRequest(session, workspaceId, {
          operationId,
          name,
          scopes,
          ...(target?.expiresAt ? { expiresAt: target.expiresAt } : {}),
        });
        setSecret(created.key);
        setKeys((prev) => [created.apiKey, ...(prev ?? [])]);
      }
    } catch {
      if (action !== "Revoke") setUnconfirmedId(operationId);
      setUncertain(true);
      setMessage(
        "Couldn’t confirm the change. Refresh the key list before trying again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (failed)
    return (
      <div className="pl-empty" role="alert">
        <h2>Couldn’t load API keys</h2>
        <button
          onClick={() => {
            setFailed(false);
            retry((i) => i + 1);
          }}
        >
          Retry
        </button>
      </div>
    );
  if (!keys) return <p role="status">Loading keys…</p>;
  return (
    <>
      <div className="pl-row">
        <p>Use live keys only on your server.</p>
        <button className="pl-primary" onClick={() => open("Create")}>
          <Plus />
          Create key
        </button>
      </div>
      <div className="pl-panel">
        {!keys.length && <p>No keys in this workspace.</p>}
        {keys.map((key) => {
          const active = key.status.toLowerCase() === "active";
          const expired =
            !!key.expiresAt && Date.parse(key.expiresAt) <= Date.now();
          return (
            <div className="pl-row pl-key" key={key.id}>
              <div>
                <h2>{key.name || "Untitled key"}</h2>
                {key.id === unconfirmedId && active && <p role="alert">The secret was lost. Revoke this key before creating another.</p>}
                <p>
                  <code>{key.prefix.replace(/(\.\.\.|…)$/, "")}…</code> ·{" "}
                  {expired && active ? "Expired" : key.status.toLowerCase()} ·{" "}
                  {new Date(key.createdAt).toLocaleDateString()}
                </p>
                <small>{key.scopes.join(" · ")}</small>
              </div>
              {active && !expired && (
                <div className="pl-actions">
                  {key.prefix.startsWith("pl_live_") && (
                    <button
                      className="pl-outline"
                      onClick={() => open("Rotate", key)}
                    >
                      Rotate
                    </button>
                  )}
                  <button
                    className="pl-danger"
                    onClick={() => open("Revoke", key)}
                  >
                    Revoke
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <dialog
        ref={dialog}
        aria-label="Manage API key"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          setSecret("");
          if (uncertain) {
            setUncertain(false);
            setKeys(null);
            retry((i) => i + 1);
          }
        }}
      >
        <div className="pl-row">
          <h2>{secret ? "Save your new API key" : action + " live key"}</h2>
          <button
            aria-label="Close"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {secret ? (
          <>
            <p>This secret is only shown once. Store it securely.</p>
            <pre>{secret}</pre>
            <CopyButton text={secret} description="Copy API key" />
            {target && (
              <p>
                The old key is still active. Switch your services to the new
                key, then revoke the old key from the list.
              </p>
            )}
          </>
        ) : (
          <form key={action} onSubmit={submit}>
            {action === "Create" ? (
              <>
                <label>
                  Key name
                  <input
                    required
                    name="name"
                    placeholder="Billing service"
                    maxLength={64}
                  />
                </label>
                <fieldset>
                  <legend>Permissions</legend>
                  {permissions.map((scope) => (
                    <label key={scope}>
                      <input
                        type="checkbox"
                        name="scopes"
                        value={scope}
                        defaultChecked={scope === "logs:write"}
                      />
                      {scope}
                    </label>
                  ))}
                </fieldset>
              </>
            ) : (
              <p>
                {action === "Revoke"
                  ? `Revoking ${target?.name} immediately stops requests using this key. This cannot be undone.`
                  : `Create a replacement for ${target?.name} with the same permissions and expiry. Revoke the original separately after switching your services.`}
              </p>
            )}
            {message && (
              <p className="pl-danger" role="alert">
                {message}
              </p>
            )}
            {uncertain ? (
              <button type="button" className="pl-primary" onClick={() => dialog.current?.close()}>
                Refresh keys
              </button>
            ) : (
              <button className="pl-primary" disabled={busy}>
                {busy
                  ? "Working…"
                  : action === "Rotate"
                    ? "Create replacement"
                    : action + " key"}
              </button>
            )}
          </form>
        )}
      </dialog>
    </>
  );
}

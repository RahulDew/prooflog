import { SignedInOnly } from "../auth/SignedInOnly";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Play, Pause } from "lucide-react";

const samples = [
  ["Alex", "user.role.changed", "Sarah Chen", "e8f23…a9b"],
  ["Jordan", "project.created", "Acme website", "d7e12…b8c"],
  ["Riley", "user.login", "Acme workspace", "c6d01…c7d"],
  ["Alex", "key.revoked", "CI pipeline", "b5c90…d6e"],
  ["Sarah", "data.exported", "Audit logs", "fa671…ed1"],
  ["Jordan", "member.invited", "Riley Park", "b2d81…e13"],
];

export function LiveIngestionStream() {
  const [running, setRunning] = useState(false);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () => setOffset((value) => value + 1),
      3500,
    );
    return () => window.clearInterval(timer);
  }, [running]);
  return (
    <section className="landing-wrap ledger-preview">
      <div className="ledger-heading">
        <div>
          <span className="journey-tag">Example audit trail</span>
          <h2>One history across your workspace</h2>
        </div>
        <button
          onClick={() => {
            if (!running) setOffset((value) => value + 1);
            setRunning(!running);
          }}
        >
          {running ? <Pause size={15} /> : <Play size={15} />}
          {running ? "Pause feed" : "Play sample feed"}
        </button>
      </div>
      <div className="sample-table">
        <table aria-label="Simulated audit events">
          <thead>
            <tr>
              {["Entry", "Actor", "Action", "Target", "Hash", "Status"].map(
                (label) => (
                  <th key={label}>{label}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3, 4].map((i) => {
              const [actor, action, target, hash] =
                samples[
                  (i - (offset % samples.length) + samples.length) %
                    samples.length
                ];
              const seq = 1042 + offset - i;
              return (
                <tr key={seq}>
                  <td>#{seq}</td>
                  <td>{actor}</td>
                  <td>
                    <code>{action}</code>
                  </td>
                  <td>{target}</td>
                  <td>
                    <code>{hash}</code>
                  </td>
                  <td>
                    <span>
                      <Check size={15} />
                      Verified
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <SignedInOnly
        fallback={
          <Link className="landing-link" to="/docs#sdk-verify">
            Verification guide
          </Link>
        }
      >
        <Link className="landing-link" to="/verification">
          Open the verifier <ArrowRight size={16} />
        </Link>
      </SignedInOnly>
    </section>
  );
}

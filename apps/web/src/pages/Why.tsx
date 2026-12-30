import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SEO } from "../components/SEO";
import { AuditArt } from "../components/AuditArt";

const cases = [
  [
    "Production incidents",
    "What changed before the error rate spiked?",
    "A feature flag can change production behavior without a deploy. Your Git history won’t show a rollout that someone started in an admin console.",
    "Record the flag, environment, previous value and new value. During an incident, compare the change with the first errors in your monitoring tools.",
  ],
  [
    "Background jobs",
    "Did a retry issue a second refund?",
    "Two log lines for the same job tell you it ran twice. You still need to know how many refunds the payment provider confirmed.",
    "Record each confirmed refund with its provider ID, job ID and amount. Reuse the same audit event key when resending that confirmation. Your payment code still handles duplicate charges and refunds.",
  ],
  [
    "Security reviews",
    "Which service changed a production role?",
    "An account’s current permissions don’t tell you whether an administrator, a migration or a scheduled job granted them.",
    "Include the user or service ID, the account it changed and the roles before and after the update. Your team can then trace the change back to its source.",
  ],
];
export default function Why() {
  return (
    <main className="story story-page">
      <SEO
        title="Why ProofLog — Audit trails for application backends"
        canonicalPath="/why-prooflog"
        description="Compare request logs and audit entries. See what to record for production changes, background jobs and access reviews."
      />
      <header className="story-intro">
        <span className="kicker">Why ProofLog</span>
        <h1>Why add an audit trail if you already have logs?</h1>
        <p>
          A request log can tell you that an update succeeded. During an
          incident, you also need to know what changed and which user or service
          made the change. ProofLog links the events your backend sends so you
          can check that history for edits.
        </p>
      </header>
      <section className="comparison">
        <div>
          <h2>Request log</h2>
          <code>14:37:09 · PATCH /flags/checkout · 200</code>
          <p>The API accepted an update to the checkout feature flag.</p>
        </div>
        <div>
          <h2>Audit entry</h2>
          <code>14:37:09 · flag.rollout.changed</code>
          <p>
            The release service increased the checkout rollout from 5% to 100%
            in production.
          </p>
        </div>
      </section>
      <section className="story-list">
        <h2>Which events should your app record?</h2>
        {cases.map(([label, title, problem, answer]) => (
          <article key={label}>
            <div>
              <span className="kicker">{label}</span>
              <h3>{title}</h3>
            </div>
            <div>
              <p>{problem}</p>
              <p>{answer}</p>
            </div>
          </article>
        ))}
      </section>
      <section className="story-row">
        <div>
          <h2>When is your own audit table enough?</h2>
          <p>
            If you only need to look up recent changes, a table with restricted
            writes may be enough. If you also need to detect edits, decide how
            you’ll verify old rows and preserve the order of concurrent writes.
          </p>
          <p>
            ProofLog assigns each event a sequence number and links it to the
            previous entry with a hash. You choose what to record. Your team can
            run verification to find the first broken link.
          </p>
          <Link to="/how-it-works">
            Follow an event through ProofLog <ArrowRight />
          </Link>
        </div>
        <AuditArt scene="chain" />
      </section>
      <section className="story-row">
        <div>
          <span className="kicker">Bring your own database</span>
          <h2>Keep the records in your own database.</h2>
          <p>
            If your team needs to control where audit data lives, the Node.js
            SDK can write directly to your Neon Postgres database. You manage
            access, backups and retention. The SDK handles chaining and
            verification on your server.
          </p>
          <Link to="/how-it-works#byodb">
            See how BYODB works <ArrowRight />
          </Link>
        </div>
        <AuditArt scene="direct" />
      </section>
      <section className="story-row">
        <h2>Will audit logging slow down my app?</h2>
        <div>
          <p>
            Hosted ProofLog never needs a connection to your app database. Send
            events from a background worker so requests can finish without
            waiting for ProofLog.
          </p>
          <Link to="/app-impact">
            See how to keep requests independent <ArrowRight />
          </Link>
        </div>
      </section>
    </main>
  );
}

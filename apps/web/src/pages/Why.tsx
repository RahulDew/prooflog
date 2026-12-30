import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SEO } from "../components/SEO";
import { AuditArt } from "../components/AuditArt";

const cases = [
  [
    "Access reviews",
    "Who gave Sarah admin access?",
    "The users table shows her current role. Last month’s request logs have already expired.",
    "Record who granted access, the old and new roles, and the account that changed. A reviewer can trace the decision back to a specific event.",
  ],
  [
    "Incident response",
    "Why did our deploy fail?",
    "A spike in failed requests tells you when the integration broke. It may take longer to find out what happened just before that.",
    "Record the key ID and who revoked it. Compare that timestamp with the first failed request. Keep the key itself out of the log.",
  ],
  [
    "Customer support",
    "Did anyone export our data?",
    "An HTTP success code tells you a request finished. It may say little about the records involved.",
    "Record the workspace, actor and date range when the export completes. Support can answer the question without storing a copy of the export.",
  ],
];
export default function Why() {
  return (
    <main className="story story-page">
      <SEO
        title="Why ProofLog — When application logs leave questions open"
        canonicalPath="/why-prooflog"
        description="See how an audit trail helps teams investigate access changes, key revocations and data exports."
      />
      <header className="story-intro">
        <span className="kicker">Why ProofLog</span>
        <h1>Your customer wants an access history. Where do you look?</h1>
        <p>
          A customer asks who gave an employee admin access last quarter. Your
          database shows who has access today. Your server logs show requests.
          An audit trail connects the person, the action and the change.
        </p>
      </header>
      <section className="comparison">
        <div>
          <h2>Request log</h2>
          <code>14:37:09　 PATCH /users/42　 200</code>
          <p>The server accepted an update to Sarah’s account.</p>
        </div>
        <div>
          <h2>Audit entry</h2>
          <code>14:37:09　 Alex → Sarah Chen</code>
          <p>
            Alex changed Sarah’s role from Member to Admin in Acme Workspace.
          </p>
        </div>
      </section>
      <section className="story-list">
        <h2>What teams need during a review</h2>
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
          <h2>Could we build this ourselves?</h2>
          <p>
            Yes. Start with a separate audit table and restrict who can write to
            it. If someone edits an old row, though, the table alone may give
            you no way to tell what changed.
          </p>
          <p>
            You also need to handle simultaneous writes and retries. Otherwise
            one action can appear twice, or two actions can claim the same spot
            in the history.
          </p>
          <p>
            ProofLog handles the sequence, links entries and checks the chain.
            Your team still decides what to capture, how long to keep it and who
            can read it.
          </p>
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
    </main>
  );
}

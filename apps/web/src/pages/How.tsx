import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SEO } from "../components/SEO";
import { AuditArt } from "../components/AuditArt";

const stages = [
  [
    "capture",
    "Your application",
    "Record the change",
    "In this example, Alex gives Sarah admin access. Your backend sends both account IDs and the old and new roles after it saves the change. Leave out passwords, tokens and unrelated profile data.",
  ],
  [
    "gate",
    "ProofLog API",
    "Check the request",
    "The API uses your server’s API key to identify the workspace and check write access. It also checks the event format and requires an actor ID. Your app is responsible for confirming that Alex really performed the action.",
  ],
  [
    "queue",
    "Processing queue",
    "Accept the event",
    "The hosted API puts the event in a queue. A 202 response means it was accepted for processing. The worker still needs to write it. If the request times out, retry with the same unique idempotency key so the change is recorded once.",
  ],
  [
    "chain",
    "Hash chaining",
    "Link it to the previous entry",
    "Sarah’s role change becomes entry #1042. The worker combines the event, sequence number and timestamp with the hash of #1041. It uses SHA-384 by default to turn those inputs into a new fingerprint.",
  ],
  [
    "ledger",
    "PostgreSQL",
    "Save the entry",
    "The worker saves the event and both hashes together. The next entry will link to #1042. If two requests arrive at once, the sequence tells you which one the worker recorded first.",
  ],
  [
    "verify",
    "Verification",
    "Check the history",
    "When you run verification, ProofLog starts at the first entry. It recalculates each hash and checks the link to the previous entry. If the stored details or a link disagree, the report points to the first mismatch.",
  ],
] as const;

export default function How() {
  const [edited, setEdited] = useState(false);
  return (
    <main className="story story-page">
      <SEO
        title="How ProofLog works — From event to verification"
        description="Follow a role change through the API, queue, hash chain and ledger. Compare hosted processing with direct database writes."
        canonicalPath="/how-it-works"
      />
      <header className="story-intro">
        <span className="kicker">How it works</span>
        <h1>How ProofLog records and verifies events</h1>
        <p>
          Your backend sends an event after a change succeeds. Follow a role
          update from the API request to the database, then see how verification
          detects an edit.
        </p>
        <div className="story-links">
          <Link to="#hosted">
            Hosted API <ArrowRight />
          </Link>
          <Link to="#byodb">
            Bring your own database <ArrowRight />
          </Link>
          <Link to="/app-impact">
            Database and workflow impact <ArrowRight />
          </Link>
        </div>
      </header>
      <ol className="stages" id="hosted">
        {stages.map(([scene, label, title, body], i) => (
          <li className="story-row" key={scene}>
            <div>
              <span className="kicker">
                0{i + 1} / {label}
              </span>
              <h2>{title}</h2>
              <p>{body}</p>
            </div>
            <AuditArt scene={scene} />
          </li>
        ))}
      </ol>
      <section className="story-row experiment">
        <div>
          <span className="kicker">Interactive example</span>
          <h2>What if someone edits the saved record?</h2>
          <p>
            Try changing the saved role while leaving the original hash alone.
            This illustration uses sample data and never writes to your
            workspace.
          </p>
          <p>
            A passing check only covers the records available to the verifier.
            To detect a rewritten chain or a missing tail, keep an independent
            copy of the last trusted sequence and hash for comparison.
          </p>
        </div>
        <figure className="record">
          <figcaption>
            Entry #1042 <span>Simulation</span>
          </figcaption>
          <strong>Alex changed Sarah’s role</strong>
          <div>
            Member <ArrowRight /> <b>{edited ? "Editor" : "Admin"}</b>
          </div>
          <output aria-live="polite">
            {edited
              ? "Mismatch at #1042 · The saved hash no longer matches."
              : "Match · The saved role agrees with the original record."}
          </output>
          <button type="button" onClick={() => setEdited(!edited)}>
            {edited ? "Restore Admin" : "Change saved role to Editor"}
          </button>
        </figure>
      </section>
      <section className="story-row" id="byodb">
        <div>
          <span className="kicker">Optional · BYODB</span>
          <h2>Write directly to your own database.</h2>
          <p>
            Prefer to keep audit data in your infrastructure? Install the
            ProofLog schema in your Neon Postgres database and connect the
            Node.js SDK from your server.
          </p>
          <p>
            The SDK skips the hosted API and queue, computes the link and
            returns a sequence number and hash after the write. Run verification
            through the same SDK. Keep the database connection string on your
            server.
          </p>
          <Link to="/docs#byodb">
            Read the database setup guide <ArrowRight />
          </Link>
        </div>
        <AuditArt scene="direct" />
      </section>
    </main>
  );
}

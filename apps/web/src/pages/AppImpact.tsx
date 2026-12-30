import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SEO } from "../components/SEO";
import { AuditArt } from "../components/AuditArt";

export default function AppImpact() {
  return (
    <main className="story story-page">
      <SEO
        title="How ProofLog affects your database and app performance"
        canonicalPath="/app-impact"
        description="Learn what hosted ProofLog can access, how to keep audit delivery out of checkout, and what changes when you bring your own database."
      />
      <header className="story-intro">
        <span className="kicker">App performance</span>
        <h1>Your app can respond before ProofLog does.</h1>
        <p>
          Hosted ProofLog works without access to your app database. Send audit
          events from a background worker and your customers can finish checkout
          without waiting for a response from ProofLog.
        </p>
      </header>
      <section className="comparison">
        <div>
          <h2>During checkout</h2>
          <p>
            Your backend saves the order and a pending audit event in one
            database transaction. Once it commits, your app can show the order
            confirmation.
          </p>
        </div>
        <div>
          <h2>In the background</h2>
          <p>
            Your worker sends the event to ProofLog. If the network is down, the
            event stays pending. The worker retries delivery without running
            checkout again.
          </p>
        </div>
      </section>
      <section className="story-row">
        <div>
          <span className="kicker">Hosted API</span>
          <h2>What can ProofLog see in my database?</h2>
          <p>
            The hosted service has no direct connection to your database. It
            doesn’t scan your tables, install triggers or change your schema.
            Your backend chooses which fields to send.
          </p>
          <p>
            For an order, an event might include the order ID, the service that
            confirmed it and the time. Keep card details, addresses and secrets
            out of the event.
          </p>
          <Link to="/how-it-works#hosted">
            Follow an event through the API <ArrowRight />
          </Link>
        </div>
        <AuditArt scene="checkout" />
      </section>
      <section className="story-list">
        <h2>What does my team need to build?</h2>
        <article>
          <h3>Save the event reliably</h3>
          <div>
            <p>
              The checkout example uses a transactional outbox. That’s a table
              your app manages for events waiting to be sent. It adds a local
              write, and if that write fails, the transaction can fail too.
            </p>
            <p>
              If you already publish order events reliably, subscribe a worker
              to that stream instead. You may be able to skip the extra database
              write.
            </p>
          </div>
        </article>
        <article>
          <h3>Handle delays and retries</h3>
          <div>
            <p>
              Calling the SDK and waiting for it inside checkout adds network
              time. A timeout or an unhandled error can delay or fail the
              request. The hosted queue only takes over once ProofLog accepts
              the event.
            </p>
            <p>
              Run the SDK in your worker, reuse the same idempotency key for
              retries and monitor pending events. A 202 response means the event
              is queued. It may take longer to appear in the audit trail.
            </p>
          </div>
        </article>
      </section>
      <section className="story-row">
        <div>
          <span className="kicker">Optional · BYODB</span>
          <h2>What if we use our own database?</h2>
          <p>
            In this mode, the SDK reads and writes audit records in the Neon
            Postgres database you configure. If it shares resources with your
            app, audit writes and verification can compete with application
            queries.
          </p>
          <p>
            Use a separate database with dedicated compute for isolation. Give
            the SDK access only to the audit tables it needs.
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

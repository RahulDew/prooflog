import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SEO } from "../components/SEO";
import { NAVBAR_CONTENT } from "../constants/navbar.constants";
import { AuditArt } from "../components/AuditArt";

export default function About() {
  return (
    <main className="story story-page">
      <SEO
        title="About ProofLog"
        description="ProofLog is a project for developers building verifiable audit trails into their applications. Explore the design, source and release history."
        canonicalPath="/about"
      />
      <header className="story-intro">
        <span className="kicker">About ProofLog</span>
        <h1>Why we built ProofLog</h1>
        <p>
          A deployment, a scheduled job and an admin tool can all update the
          same row. When you’re on call, the current value tells you very little
          about how it got there.
        </p>
      </header>
      <section className="story-row">
        <div>
          <h2>One audit trail across your services</h2>
          <p>
            We built ProofLog so engineering teams can add audit logging without
            implementing ordering, hash chaining and verification in every
            service. Send events from your API and workers to the same
            workspace, then check the history they share.
          </p>
          <Link to="/why-prooflog">
            When an audit trail helps <ArrowRight />
          </Link>
        </div>
        <AuditArt scene="capture" />
      </section>
      <section className="story-list">
        <h2>What guides the project</h2>
        <article>
          <h3>Collect only what you need.</h3>
          <p>
            You choose which events to send. A stable account ID and the fields
            that changed are often enough. Keep credentials and unrelated
            personal data out of the audit trail.
          </p>
        </article>
        <article>
          <h3>Review the verification code.</h3>
          <div>
            <p>
              Anyone can read how ProofLog links entries and checks their
              integrity. The source is public, so you can review the
              implementation before you integrate it.
            </p>
            <Link to="/how-it-works">
              Explore the design <ArrowRight />
            </Link>
          </div>
        </article>
        <article>
          <h3>Build in public.</h3>
          <div>
            <p>
              See what changed between releases, report a bug or tell us about
              an audit question your team struggles to answer.
            </p>
            <div className="story-links">
              <Link to="/changelog">
                Changelog <ArrowRight />
              </Link>
              <a href={NAVBAR_CONTENT.githubUrl}>
                Source on GitHub <ArrowUpRight />
              </a>
              <a href={NAVBAR_CONTENT.githubUrl + "/issues"}>
                Issues <ArrowUpRight />
              </a>
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}

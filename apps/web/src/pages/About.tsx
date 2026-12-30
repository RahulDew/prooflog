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
          “Who changed this?” sounds like a simple question. Answering it can
          take a support ticket, a database query and an engineer digging
          through a week of logs.
        </p>
      </header>
      <section className="story-row">
        <div>
          <h2>Give every change a history.</h2>
          <p>
            We built ProofLog so developers can record the actions that matter
            to their customers. A role change, a refund or a data export gets a
            place in the workspace history, with enough context for someone else
            to understand it later.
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
            that changed are often enough. Leave the rest of the customer’s
            profile in your application.
          </p>
        </article>
        <article>
          <h3>Make the checks inspectable.</h3>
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

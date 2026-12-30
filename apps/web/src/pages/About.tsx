import { Link } from "react-router-dom";
import { SEO } from "../components/SEO";
import { NAVBAR_CONTENT } from "../constants/navbar.constants";

export default function About() {
  return (
    <main className="paper-page">
      <SEO
        title="About ProofLog"
        description="Why ProofLog records and verifies changes in your application."
        canonicalPath="/about"
      />
      <article className="reading-column">
        <header className="page-intro">
          <span>About ProofLog</span>
          <h1>Who gave Sarah admin access?</h1>
          <p>
            A permissions table tells you what Sarah can do today. When your
            team investigates a change, you also need to know who made it and
            when.
          </p>
        </header>
        <figure className="audit-receipt">
          <figcaption>Example audit entry</figcaption>
          <dl>
            {[
              ["Action", "user.role_changed"],
              ["Changed by", "Alex"],
              ["Account", "Sarah Chen"],
              ["Role", "Member → Admin"],
              ["Time", "14:37:09 UTC"],
            ].map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </figure>
        <h2>What ProofLog keeps</h2>
        <p>
          Your backend sends an event when a change happens. ProofLog records
          the actor, the account affected and the details your application
          supplies. Each event links to the previous one through a hash.
        </p>
        <h2>What verification tells you</h2>
        <p>
          When you verify a trail, ProofLog checks that the entries still match
          their recorded hashes and links. That check can flag edits. It can’t
          tell you whether Alex had permission to make the change or whether the
          original event was accurate.
        </p>
        <div className="flex flex-wrap gap-6">
          <Link to="/docs#quickstart">Read the quickstart →</Link>
          <a href={NAVBAR_CONTENT.githubUrl}>Explore the source →</a>
        </div>
      </article>
    </main>
  );
}

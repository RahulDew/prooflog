import { Link } from "react-router-dom";
import { ArrowRight, KeyRound, AlertCircle } from "lucide-react";
import { AuditArt } from "../AuditArt";

export function HomeStory() {
  return (
    <div className="story home-story">
      <section className="story-row">
        <div>
          <span className="kicker">Why ProofLog</span>
          <h2>Your deploy failed. What changed?</h2>
          <p>
            The pipeline reports a 401. Before you roll back a release, check
            the audit trail. Alex revoked the key the pipeline uses, three
            minutes before the first failed deploy.
          </p>
          <Link to="/why-prooflog">
            Compare an audit trail with app logs <ArrowRight />
          </Link>
        </div>
        <figure className="incident">
          <figcaption>
            Incident timeline <span>Production · UTC</span>
          </figcaption>
          <div>
            <time>14:37</time>
            <KeyRound />
            <div>
              <strong>Alex revoked the CI key</strong>
              <small>ProofLog · key.revoked</small>
            </div>
          </div>
          <div>
            <time>14:40</time>
            <AlertCircle />
            <div>
              <strong>Deployment failed</strong>
              <small>Build logs · 401 Unauthorized</small>
            </div>
          </div>
        </figure>
      </section>
      <section className="story-row">
        <div>
          <span className="kicker">How it works</span>
          <h2>Can you trust the audit trail?</h2>
          <p>
            An ordinary log line can be edited in place. ProofLog links each
            event to the previous one with a hash. Run a check before an access
            review to spot edits that break those links.
          </p>
          <Link to="/how-it-works">
            See how verification works <ArrowRight />
          </Link>
        </div>
        <AuditArt scene="chain" />
      </section>
    </div>
  );
}

import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuditArt } from "../AuditArt";

export function HomeStory() {
  return (
    <div className="story home-story">
      <section className="story-row">
        <div>
          <span className="kicker">Why ProofLog</span>
          <h2>Who gave Sarah admin access?</h2>
          <p>
            Your database shows Sarah’s role today. The audit trail shows that Alex promoted her from Member to Admin at 14:37 UTC.
          </p>
          <Link to="/why-prooflog">
            Compare an audit trail with app logs <ArrowRight />
          </Link>
        </div>
        <figure className="record">
          <figcaption>
            Access history <span>14:37 UTC</span>
          </figcaption>
          <strong>Alex changed Sarah’s role</strong>
          <div>
            Member <ArrowRight /> <b>Admin</b>
          </div>
          <small>Acme Workspace · Entry #1042</small>
        </figure>
      </section>
      <section className="story-row">
        <div>
          <span className="kicker">How it works</span>
          <h2>How do you know the record is intact?</h2>
          <p>
            Each entry carries a fingerprint of the one before it. Later, your
            team can check those links and find the first record that no longer
            matches.
          </p>
          <Link to="/how-it-works">
            Follow the event <ArrowRight />
          </Link>
        </div>
        <AuditArt scene="chain" />
      </section>
    </div>
  );
}

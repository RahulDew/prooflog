import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { NAVBAR_CONTENT } from "../../constants/navbar.constants";

export function HeroCtaBanner() {
  return (
    <section className="landing-end">
      <h2>Start your audit trail</h2>
      <p>Choose one action your team needs to track.</p>
      <div className="journey-links">
        <Link to="/docs">
          Get started <ArrowRight size={15} />
        </Link>
        <a href={NAVBAR_CONTENT.githubUrl}>View on GitHub</a>
      </div>
    </section>
  );
}

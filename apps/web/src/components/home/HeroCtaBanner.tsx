import { SignedInOnly } from "../auth/SignedInOnly";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export function HeroCtaBanner() {
  return (
    <section className="landing-end">
      <h2>Start your audit trail</h2>
      <p>Choose one action your team needs to track.</p>
      <div className="journey-links">
        <Link to="/docs">
          Get started <ArrowRight size={15} />
        </Link>
        <SignedInOnly
          fallback={<Link to="/docs#sdk-verify">Verification guide</Link>}
        >
          <Link to="/verification">Try the verifier</Link>
        </SignedInOnly>
      </div>
    </section>
  );
}

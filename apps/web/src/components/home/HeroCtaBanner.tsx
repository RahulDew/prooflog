import { SignedInOnly } from "../auth/SignedInOnly";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export function HeroCtaBanner() {
  const navigate = useNavigate();
  return (
    <section className="landing-end">
      <h2>What would you want to look up tomorrow?</h2>
      <p>
        Start with one action, record it from your backend, then verify the
        entry.
      </p>
      <div className="journey-links">
        <button type="button" onClick={() => navigate("/docs#quickstart")}>
          Get started <ArrowRight size={15} />
        </button>
        <SignedInOnly
          fallback={<Link to="/docs#sdk-verify">Verification guide</Link>}
        >
          <Link to="/verification">Try the verifier</Link>
        </SignedInOnly>
      </div>
    </section>
  );
}

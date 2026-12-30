import { SignedInOnly } from "../auth/SignedInOnly";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export function HeroCtaBanner() {
  const navigate = useNavigate();
  return (
    <section className="landing-end">
      <h2>Start with one action in your app.</h2>
      <p>Record a sign-in with the Node.js SDK, then check your first entry.</p>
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

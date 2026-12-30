import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { LIFECYCLE_CONTENT } from "../../constants/home.constants";

export function AuditLifecycle() {
  return (
    <section className="landing-wrap steps">
      <span className="journey-tag">How it works</span>
      <h2>{LIFECYCLE_CONTENT.title}</h2>
      <ol>
        {LIFECYCLE_CONTENT.cards.map(
          ({ step, title, href, icon: Icon, desc }) => (
            <li key={step}>
              <div className="step-track">
                <Icon size={22} aria-hidden="true" />
                {step}
              </div>
              <h3>
                <Link to={href}>
                  {title}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </h3>
              <p>{desc}</p>
            </li>
          ),
        )}
      </ol>
    </section>
  );
}

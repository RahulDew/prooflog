import { ArrowUpRight, Check } from "lucide-react";
import { SECURITY_STATEMENT_CONTENT } from "../../constants/home.constants";

export function SecurityWarranties() {
  return (
    <section className="py-20 gsap-reveal">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 text-left space-y-4">
          <span className="section-tag-orange">
            {SECURITY_STATEMENT_CONTENT.tag}
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold leading-snug tracking-tight">
            {SECURITY_STATEMENT_CONTENT.headline}
          </h3>
          <p className="text-sm leading-relaxed text-muted-adaptive max-w-xl">
            {SECURITY_STATEMENT_CONTENT.description}
          </p>
          <a
            href={SECURITY_STATEMENT_CONTENT.policyLinkUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-orange-500 hover:underline"
          >
            <span>{SECURITY_STATEMENT_CONTENT.policyLinkText}</span>
            <ArrowUpRight size={13} strokeWidth={2} />
          </a>
        </div>
        <div className="lg:col-span-5 card-surface text-left">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-orange-500 mb-3">
            {SECURITY_STATEMENT_CONTENT.validationTitle}
          </h4>
          <ul className="space-y-2.5 text-xs font-mono text-muted-adaptive">
            {SECURITY_STATEMENT_CONTENT.guarantees.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check
                  size={16}
                  strokeWidth={2}
                  className="text-emerald-500 shrink-0 mt-0.5"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

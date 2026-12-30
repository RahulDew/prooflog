import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CodeBlock } from "../CodeBlock";
import { PackageManagerInstall } from "../PackageManagerInstall";
import { roleChangeExample } from "../../constants/home.constants";

export function QuickStartIntegration() {
  return (
    <section className="sdk-band">
      <div className="landing-wrap landing-split">
        <div>
          <span className="journey-tag">Node.js SDK</span>
          <h2>Log a role change from your backend</h2>
          <p>
            Send the event after the role update succeeds. Include the old and
            new roles so support can explain exactly what changed.
          </p>
          <PackageManagerInstall />
          <Link className="landing-link" to="/docs#sdk-ingest">
            Read the integration guide <ArrowRight size={16} />
          </Link>
        </div>
        <CodeBlock
          className="landing-editor"
          title="role-change.ts"
          language="typescript"
          code={roleChangeExample}
        />
      </div>
    </section>
  );
}

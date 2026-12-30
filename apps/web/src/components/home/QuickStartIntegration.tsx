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
            After the database update succeeds, send the actor ID, the account
            ID and both role values. This preserves the change even if another
            service updates the account later.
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

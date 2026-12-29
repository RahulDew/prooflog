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
          <h2>Record your first event</h2>
          <p>
            Install the SDK on your server. Set your API key in the environment
            and replace the example organization ID with your own.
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
          isDark
          code={roleChangeExample}
        />
      </div>
    </section>
  );
}

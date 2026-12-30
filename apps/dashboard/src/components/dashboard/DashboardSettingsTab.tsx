import { useDashboard } from "../../context/DashboardContext";
import { CopyButton } from "../ui/CopyButton";
export function DashboardSettingsTab() {
  const { org, name } = useDashboard();
  if (!org) return null;
  return (
    <>
      <p>Workspace details are read-only.</p>
      <dl className="pl-panel">
        {Object.entries({
          Workspace: name,
          "Workspace ID": org.id,
          Plan: org.plan,
          Storage:
            org.dbMode === "HOSTED"
              ? "Hosted by ProofLog"
              : org.dbMode === "BYODB"
                ? "External database"
                : "Unavailable",
        }).map(([key, value]) => (
          <div className="pl-row" key={key}>
            <dt>{key}</dt>
            <dd>
              {value || "Unavailable"}
              {key === "Workspace ID" && (
                <CopyButton text={org.id} description="Copy workspace ID" />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

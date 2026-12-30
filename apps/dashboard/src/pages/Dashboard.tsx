import "./dashboard.css";
import { ProofLogBrand } from "../components/ProofLogBrand";
import { OrganizationSwitcher, UserButton, useUser } from "@clerk/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSearchParams } from "react-router-dom";
import {
  PanelsTopLeft,
  Logs,
  KeyRound,
  Settings2,
  BookOpen,
  BookMarked,
  Menu,
  X,
  ChevronRight,
  Sun,
  Moon,
  ArrowUpRight,
  CloudOff,
  RefreshCw,
} from "lucide-react";
import { useDashboard } from "../context/DashboardContext";
import { useTheme } from "../context/ThemeContext";
import { WEB_URL } from "../constants/config.constants";
import { SEO } from "../components/SEO";
import { DashboardOverviewTab } from "../components/dashboard/DashboardOverviewTab";
import { DashboardLedgerTab } from "../components/dashboard/DashboardLedgerTab";
import { DashboardApiKeysTab } from "../components/dashboard/DashboardApiKeysTab";
import { DashboardSettingsTab } from "../components/dashboard/DashboardSettingsTab";

const desktop = window.matchMedia("(min-width: 901px)");
function subscribeLayout(update: () => void) {
  desktop.addEventListener("change", update);
  return () => desktop.removeEventListener("change", update);
}

const tabs = [
  { id: "overview", name: "Overview", icon: PanelsTopLeft },
  { id: "logs", name: "Audit logs", icon: Logs },
  { id: "keys", name: "API keys", icon: KeyRound },
  { id: "settings", name: "Settings", icon: Settings2 },
];
export default function Dashboard() {
  const { name, org, failed, retryWorkspace, setLive } = useDashboard();
  const { toggleTheme, isDark } = useTheme();
  const { user } = useUser();
  const wide = useSyncExternalStore(subscribeLayout, () => desktop.matches);
  const [params, setParams] = useSearchParams();
  const active = tabs.find((t) => t.id === params.get("tab")) ?? tabs[0];
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (active.id !== "logs") setLive(false);
  }, [active.id, setLive]);
  useEffect(() => {
    if (wide) drawer.current?.close();
  }, [wide]);
  function go(tab: string) {
    drawer.current?.close();
    setParams(tab === "overview" ? {} : { tab });
    window.scrollTo(0, 0);
  }
  const switcher = (
    <div className="pl-switch">
      <OrganizationSwitcher
        hidePersonal={false}
        afterSelectOrganizationUrl="/"
        afterSelectPersonalUrl="/"
        afterCreateOrganizationUrl="/"
        appearance={{
          elements: {
            organizationSwitcherTrigger: "!text-inherit",
            organizationPreviewMainIdentifier: "!text-inherit",
            organizationSwitcherTriggerIcon: "!text-inherit",
          },
        }}
      />
    </div>
  );
  const nav = (
    <nav aria-label="Workspace">
      {tabs.map(({ id, name, icon: Icon }) => (
        <button
          key={id}
          aria-current={active.id === id ? "page" : undefined}
          onClick={() => go(id)}
        >
          <Icon />
          {name}
        </button>
      ))}
      <a href={WEB_URL + "/docs"}>
        <BookOpen />
        Documentation
      </a>
      <a
        href="https://github.com/RahulDew/prooflog"
        target="_blank"
        rel="noreferrer"
      >
        <BookMarked />
        Repository
        <ArrowUpRight className="ml-auto" />
      </a>
    </nav>
  );
  const brand = (
    <div className="pl-brand">
      <ProofLogBrand />
    </div>
  );
  return (
    <div className="console">
      <SEO title={active.name + " · ProofLog"} />
      <aside>
        {brand}
        {wide && switcher}
        {nav}
        {wide && (
          <div className="pl-profile">
            <UserButton />
            <div>
              <strong>
                {user?.fullName || user?.username || "My account"}
              </strong>
              <small>{user?.primaryEmailAddress?.emailAddress}</small>
            </div>
          </div>
        )}
      </aside>
      <dialog className="pl-drawer" ref={drawer}>
        <div className="pl-row">
          {brand}
          <button
            aria-label="Close navigation"
            onClick={() => drawer.current?.close()}
          >
            <X />
          </button>
        </div>
        {nav}
      </dialog>
      <main>
        <header>
          <button
            aria-label="Open navigation"
            className="pl-menu"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu />
          </button>
          {!wide && switcher}
          <span className="pl-crumb">
            <span>{name || "Workspace"}</span>
            <ChevronRight />
            <strong>{active.name}</strong>
          </span>
          <button
            className="ml-auto"
            aria-label="Toggle theme"
            onClick={toggleTheme}
          >
            {isDark ? <Sun /> : <Moon />}
          </button>
          {!wide && <UserButton />}
        </header>
        <article>
          <h1>{active.name}</h1>
          {failed ? (
            <div className="pl-empty" role="alert">
              <CloudOff />
              <h2>We couldn’t load {name || "this workspace"}</h2>
              <p>
                Check your connection and sign-in. Workspace data is
                unavailable.
              </p>
              <button className="pl-primary" onClick={retryWorkspace}>
                <RefreshCw />
                Retry
              </button>
            </div>
          ) : !org ? (
            <p role="status">Loading workspace…</p>
          ) : active.id === "overview" ? (
            <DashboardOverviewTab go={go} />
          ) : active.id === "logs" ? (
            <DashboardLedgerTab go={go} />
          ) : active.id === "keys" ? (
            <DashboardApiKeysTab />
          ) : (
            <DashboardSettingsTab />
          )}
        </article>
      </main>
    </div>
  );
}

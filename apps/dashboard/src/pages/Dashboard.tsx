import { useState } from "react";
import {
  LayoutDashboard,
  ScrollText,
  KeyRound,
  Settings,
  ShieldCheck,
  Radio,
  LogOut,
  Building,
} from "lucide-react";
import { useDashboard } from "../context/DashboardContext";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { SEO } from "../components/SEO";
import { cn } from "../lib/utils";
import { Button } from "../components/ui/Button";
import { DashboardOverviewTab } from "../components/dashboard/DashboardOverviewTab";
import { DashboardLedgerTab } from "../components/dashboard/DashboardLedgerTab";
import { DashboardApiKeysTab } from "../components/dashboard/DashboardApiKeysTab";
import { DashboardSettingsTab } from "../components/dashboard/DashboardSettingsTab";
import { AuthModal } from "../components/auth/AuthModal";

export default function Dashboard() {
  const { isDark } = useTheme();
  const { user, openAuthModal, signOut } = useAuth();
  const {
    org,
    isLiveTailActive,
    toggleLiveTail,
    isVerifying,
    runVerification,
  } = useDashboard();

  const [activeTab, setActiveTab] = useState<"overview" | "ledger" | "keys" | "settings">(
    "overview",
  );

  const TABS = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "ledger", label: "Ledger Explorer", icon: ScrollText },
    { id: "keys", label: "API Keys", icon: KeyRound },
    { id: "settings", label: "Settings", icon: Settings },
  ] as const;

  return (
    <div
      className={cn(
        "min-h-screen pt-6 pb-16 transition-colors",
        isDark ? "bg-[#050505] text-zinc-100" : "bg-[#fbfbfb] text-zinc-900",
      )}
    >
      <SEO
        title="Organization Console | ProofLog Zero-Trust Ledger"
        description="Manage your cryptographic audit log ledger, API keys, sequence explorer, and tamper verification."
      />

      <AuthModal />

      {!user ? (
        <div className="max-w-md mx-auto my-16 p-8 border shadow-2xl rounded-none text-center space-y-6 bg-[#0a0a0c] border-zinc-800">
          <div className="w-14 h-14 mx-auto flex items-center justify-center rounded-none bg-blue-500/10 border border-blue-500/30 text-blue-500">
            <KeyRound size={28} />
          </div>
          <div>
            <h2 className="text-xl font-bold font-mono tracking-tight text-white">
              Authentication Required
            </h2>
            <p className="text-xs text-zinc-400 font-mono mt-1">
              Sign in with Google or your work email to access the {org.name} console.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={openAuthModal}
            className="w-full h-11 font-mono font-bold uppercase text-xs bg-orange-600 hover:bg-orange-500 text-white rounded-none border border-orange-500 shadow-md shadow-orange-500/20"
          >
            Sign In to Console
          </Button>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Top Dashboard Header Bar */}
          <div
            className={cn(
              "p-5 border rounded-none flex flex-col md:flex-row md:items-center justify-between gap-4",
              isDark
                ? "bg-[#0a0a0c] border-zinc-800"
                : "bg-white border-zinc-200 shadow-sm",
            )}
          >
            {/* Org Selector & Environment */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-none bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center font-bold font-mono">
                <Building size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight font-mono">
                    {org.name}
                  </h1>
                  <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-orange-500/10 text-orange-400 border border-orange-500/30 rounded-none font-bold">
                    {org.plan}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 font-mono">
                  {org.id} • {org.dbMode === "HOSTED" ? "Hosted Edge" : "BYODB Mode"}
                </p>
              </div>
            </div>

            {/* Action Ribbon: Live Tail + Verify Ledger + User Profile */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Live Tail Toggle */}
              <button
                onClick={toggleLiveTail}
                className={cn(
                  "h-9 px-3 text-xs font-mono font-medium rounded-none border flex items-center gap-2 transition-colors",
                  isLiveTailActive
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold"
                    : isDark
                      ? "bg-zinc-900 border-zinc-800 text-zinc-400"
                      : "bg-zinc-100 border-zinc-300 text-zinc-600",
                )}
              >
                <Radio
                  size={14}
                  className={cn(
                    isLiveTailActive ? "text-emerald-500 animate-pulse" : "text-zinc-500",
                  )}
                />
                <span>Live Tail</span>
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    isLiveTailActive ? "bg-emerald-500" : "bg-zinc-500",
                  )}
                />
              </button>

              {/* Verify Ledger Button */}
              <Button
                variant="primary"
                onClick={runVerification}
                disabled={isVerifying}
                className="h-9 px-4 text-xs font-mono font-bold uppercase bg-blue-600 hover:bg-blue-500 text-white rounded-none border border-blue-500 flex items-center gap-1.5 shadow-md shadow-blue-500/10"
              >
                <ShieldCheck size={14} />
                <span>{isVerifying ? "Verifying..." : "Verify Ledger"}</span>
              </Button>

              {/* User Session Profile */}
              {user && (
                <div
                  className={cn(
                    "flex items-center gap-2 pl-3 border-l",
                    isDark ? "border-zinc-800" : "border-zinc-300",
                  )}
                >
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-8 h-8 rounded-none border border-zinc-700 object-cover"
                  />
                  <div className="hidden xl:block text-left">
                    <div className="text-xs font-bold font-mono leading-none">
                      {user.name}
                    </div>
                    <div className="text-[10px] text-zinc-400 font-mono">
                      {user.role}
                    </div>
                  </div>
                  <button
                    onClick={signOut}
                    title="Sign out"
                    className="p-1.5 text-zinc-400 hover:text-red-400 transition-colors"
                  >
                    <LogOut size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Tabs Bar */}
          <div
            className={cn(
              "border-b flex items-center gap-1 overflow-x-auto",
              isDark ? "border-zinc-800" : "border-zinc-200",
            )}
          >
            {TABS.map((tab) => {
              const IconComponent = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 text-xs font-mono uppercase tracking-wider transition-all relative shrink-0",
                    isActive
                      ? isDark
                        ? "text-white font-bold"
                        : "text-zinc-900 font-bold"
                      : isDark
                        ? "text-zinc-400 hover:text-zinc-200"
                        : "text-zinc-600 hover:text-zinc-900",
                  )}
                >
                  <IconComponent
                    size={15}
                    className={cn(
                      isActive ? "text-orange-500" : "text-zinc-400",
                    )}
                  />
                  <span>{tab.label}</span>

                  {/* Cyber Orange Bottom Border for Active Tab */}
                  {isActive && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content Display */}
          <div className="transition-opacity duration-200">
            {activeTab === "overview" && (
              <DashboardOverviewTab onNavigateTab={(tab) => setActiveTab(tab)} />
            )}
            {activeTab === "ledger" && <DashboardLedgerTab />}
            {activeTab === "keys" && <DashboardApiKeysTab />}
            {activeTab === "settings" && <DashboardSettingsTab />}
          </div>
        </div>
      )}
    </div>
  );
}

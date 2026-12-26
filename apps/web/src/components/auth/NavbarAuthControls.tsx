import { Link } from "react-router-dom";
import { OrganizationSwitcher, Show, UserButton } from "@clerk/react";
import { DASHBOARD_URL } from "../../constants/config.constants";
import { useClerkConfigured } from "./clerkConfig";

interface NavbarAuthControlsProps {
  mobile?: boolean;
  onNavigate?: () => void;
}

export function NavbarAuthControls({
  mobile = false,
  onNavigate,
}: NavbarAuthControlsProps) {
  const isConfigured = useClerkConfigured();

  if (!isConfigured) {
    return (
      <a
        href={DASHBOARD_URL}
        onClick={onNavigate}
        className={
          mobile
            ? "flex items-center justify-center text-xs font-mono uppercase tracking-wider w-full py-3 rounded-[4px] bg-orange-600 hover:bg-orange-500 text-white font-bold transition-colors"
            : "hidden sm:flex items-center text-xs font-mono uppercase tracking-wider px-3 py-2 rounded-[4px] bg-orange-600 hover:bg-orange-500 text-white font-bold transition-colors"
        }
      >
        Dashboard
      </a>
    );
  }

  if (mobile) {
    return (
      <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
        <Show when="signed-out">
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/sign-in"
              onClick={onNavigate}
              className="flex items-center justify-center text-xs font-mono uppercase tracking-wider py-2.5 rounded-[4px] border border-zinc-300 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
            >
              Sign In
            </Link>
            <Link
              to="/sign-up"
              onClick={onNavigate}
              className="flex items-center justify-center text-xs font-mono uppercase tracking-wider py-2.5 rounded-[4px] bg-orange-600 hover:bg-orange-500 text-white font-bold"
            >
              Sign Up
            </Link>
          </div>
        </Show>
        <Show when="signed-in">
          <div className="flex items-center justify-between gap-2 px-1 py-1">
            <OrganizationSwitcher
              hidePersonal={false}
              afterCreateOrganizationUrl="/dashboard"
              afterSelectOrganizationUrl="/dashboard"
              afterSelectPersonalUrl="/dashboard"
            />
            <UserButton />
          </div>
          <a
            href={DASHBOARD_URL}
            onClick={onNavigate}
            className="flex items-center justify-center text-xs font-mono uppercase tracking-wider w-full py-2.5 rounded-[4px] bg-orange-600 hover:bg-orange-500 text-white font-bold"
          >
            Dashboard
          </a>
        </Show>
      </div>
    );
  }

  return (
    <div className="hidden sm:flex items-center gap-2 shrink-0">
      <Show when="signed-out">
        <Link
          to="/sign-in"
          className="text-xs font-mono uppercase tracking-wider px-3 py-2 rounded-[4px] border border-zinc-300 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700 text-zinc-800 dark:text-zinc-200 transition-colors"
        >
          Sign In
        </Link>
        <Link
          to="/sign-up"
          className="text-xs font-mono uppercase tracking-wider px-3 py-2 rounded-[4px] bg-orange-600 hover:bg-orange-500 text-white font-bold transition-colors"
        >
          Sign Up
        </Link>
      </Show>
      <Show when="signed-in">
        <a
          href={DASHBOARD_URL}
          className="text-xs font-mono uppercase tracking-wider px-3 py-2 rounded-[4px] border border-orange-500/40 bg-orange-500/10 text-orange-500 hover:bg-orange-500/20 font-bold transition-colors"
        >
          Dashboard
        </a>
        <OrganizationSwitcher
          hidePersonal={false}
          afterCreateOrganizationUrl="/dashboard"
          afterSelectOrganizationUrl="/dashboard"
          afterSelectPersonalUrl="/dashboard"
        />
        <UserButton />
      </Show>
    </div>
  );
}

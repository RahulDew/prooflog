import { AuthLogs } from "./AuthLogs";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { CLERK_PUBLISHABLE_KEY, WEB_URL } from "../../constants/config.constants";
import { CLERK_THEME_COLORS } from "../../constants/theme.constants";
import { useTheme } from "../../context/ThemeContext";
import { ClerkConfigContext } from "./clerkConfig";

export function ClerkAuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const isConfigured = Boolean(CLERK_PUBLISHABLE_KEY);

  if (!isConfigured) {
    return (
      <ClerkConfigContext.Provider value={{ isConfigured: false }}>
        {children}
      </ClerkConfigContext.Provider>
    );
  }

  const palette = isDark ? CLERK_THEME_COLORS.dark : CLERK_THEME_COLORS.light;

  // Clerk renders these menus in a portal outside the dashboard shell.
  const menuAction = {
    color: palette.foreground,
    "&:hover, &:focus-visible": {
      backgroundColor: palette.muted,
      color: palette.foreground,
    },
  };

  return (
    <ClerkConfigContext.Provider value={{ isConfigured: true }}>
      <ClerkProvider
        publishableKey={CLERK_PUBLISHABLE_KEY}
        routerPush={(to) => navigate(to)}
        routerReplace={(to) => navigate(to, { replace: true })}
        allowedRedirectOrigins={[new URL(WEB_URL).origin]}
        afterSignOutUrl="/login"
        signInUrl="/login"
        signUpUrl="/sign-up"
        signInFallbackRedirectUrl="/"
        signUpFallbackRedirectUrl="/"
        localization={{
          signIn: { start: { title: "Sign in to your workspace" } },
          signUp: { start: { title: "Create your account" } },
        }}
        appearance={{
          variables: {
            colorPrimary: palette.primary,
            colorPrimaryForeground: palette.primaryForeground,
            colorNeutral: palette.neutral,
            colorMuted: palette.muted,
            colorBorder: palette.border,
            colorRing: palette.ring,
            colorBackground: palette.background,
            colorForeground: palette.foreground,
            colorMutedForeground: palette.mutedForeground,
            colorInput: palette.input,
            colorInputForeground: palette.inputForeground,
            borderRadius: "8px",
            fontFamily: "inherit",
          },
          elements: {
            organizationSwitcherPopoverActionButton: menuAction,
            organizationSwitcherPopoverActionButtonIcon: {
              color: "currentColor",
            },
            userButtonPopoverActionButton: menuAction,
            userButtonPopoverActionButtonIcon: { color: "currentColor" },
            card: isDark
              ? "bg-card border border-zinc-700 shadow-none"
              : "bg-white border border-zinc-300 shadow-sm",
          },
        }}
      >
        {import.meta.env.DEV && <AuthLogs />}
        {children}
      </ClerkProvider>
    </ClerkConfigContext.Provider>
  );
}

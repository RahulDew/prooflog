import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { CLERK_PUBLISHABLE_KEY, CONNECTED, DASHBOARD_URL, SITE_URL } from "../../constants/config.constants";
import { useTheme } from "../../context/ThemeContext";
import { ClerkConfigContext } from "./clerkConfig";

/**
 * Wraps the app in Clerk when the publishable key is set,
 * otherwise lets public pages load normally.
 */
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

  return (
    <ClerkConfigContext.Provider value={{ isConfigured: true }}>
      <ClerkProvider
        publishableKey={CLERK_PUBLISHABLE_KEY}
        routerPush={(to) => navigate(to)}
        routerReplace={(to) => navigate(to, { replace: true })}
        {...(CONNECTED
          ? {
              isSatellite: true as const,
              domain: new URL(SITE_URL).host,
              satelliteAutoSync: true,
              signInUrl: DASHBOARD_URL + "/login",
              signUpUrl: DASHBOARD_URL + "/sign-up",
            }
          : { signInUrl: "/sign-in", signUpUrl: "/sign-up" })}
        signInFallbackRedirectUrl="/"
        signUpFallbackRedirectUrl="/"
        localization={{
          signIn: { start: { title: "Sign in to your workspace" } },
          signUp: { start: { title: "Create your account" } },
        }}
        appearance={{
          variables: {
            colorPrimary: "#f97316",
            colorBackground: isDark ? "#1e1f22" : "#ffffff",
            colorForeground: isDark ? "#f4f4f5" : "#18181b",
            colorMutedForeground: isDark ? "#a1a1aa" : "#52525b",
            colorInput: isDark ? "#161719" : "#ffffff",
            colorInputForeground: isDark ? "#f4f4f5" : "#18181b",
            borderRadius: "8px",
            fontFamily: "inherit",
          },
          elements: {
            card: isDark
              ? "bg-[#1e1f22] border border-zinc-800 shadow-none"
              : "bg-white border border-zinc-300 shadow-sm",
          },
        }}
      >
        {children}
      </ClerkProvider>
    </ClerkConfigContext.Provider>
  );
}

import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { CLERK_PUBLISHABLE_KEY } from "../../constants/config.constants";
import { useTheme } from "../../context/ThemeContext";
import { ClerkConfigContext } from "./clerkConfig";

/**
 * Wraps the app with ClerkProvider when VITE_CLERK_PUBLISHABLE_KEY is present.
 * Gracefully degrades when unconfigured so public marketing/docs routes keep working.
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
        signInUrl="/sign-in"
        signUpUrl="/sign-up"
        signInFallbackRedirectUrl="/dashboard"
        signUpFallbackRedirectUrl="/dashboard"
        appearance={{
          variables: {
            colorPrimary: "#f97316",
            colorBackground: isDark ? "#0a0a0c" : "#ffffff",
            colorForeground: isDark ? "#f4f4f5" : "#18181b",
            colorMutedForeground: isDark ? "#a1a1aa" : "#52525b",
            colorInput: isDark ? "#050505" : "#ffffff",
            colorInputForeground: isDark ? "#f4f4f5" : "#18181b",
            borderRadius: "4px",
            fontFamily: "inherit",
          },
          elements: {
            card: isDark
              ? "bg-[#0a0a0c] border border-zinc-800 shadow-none"
              : "bg-white border border-zinc-300 shadow-sm",
          },
        }}
      >
        {children}
      </ClerkProvider>
    </ClerkConfigContext.Provider>
  );
}

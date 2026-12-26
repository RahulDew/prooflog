import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { CLERK_PUBLISHABLE_KEY } from "../../constants/config.constants";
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

  return (
    <ClerkConfigContext.Provider value={{ isConfigured: true }}>
      <ClerkProvider
        publishableKey={CLERK_PUBLISHABLE_KEY}
        routerPush={(to) => navigate(to)}
        routerReplace={(to) => navigate(to, { replace: true })}
        signInUrl="/login"
        signUpUrl="/sign-up"
        signInFallbackRedirectUrl="/"
        signUpFallbackRedirectUrl="/"
        appearance={{
          variables: {
            colorPrimary: CLERK_THEME_COLORS.primary,
            colorBackground: palette.background,
            colorForeground: palette.foreground,
            colorMutedForeground: palette.mutedForeground,
            colorInput: palette.input,
            colorInputForeground: palette.inputForeground,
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

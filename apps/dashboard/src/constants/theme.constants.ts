/**
 * Hex color tokens for Clerk's appearance API.
 * Kept as hex literals because Clerk derives hover/focus shades from them in JS.
 * Keep surface values aligned with `src/global.css` when updating the palette.
 */
export const CLERK_THEME_COLORS = {
  primary: "#f97316",
  dark: {
    background: "#0a0a0c",
    foreground: "#f4f4f5",
    mutedForeground: "#a1a1aa",
    input: "#050505",
    inputForeground: "#f4f4f5",
  },
  light: {
    background: "#ffffff",
    foreground: "#18181b",
    mutedForeground: "#52525b",
    input: "#ffffff",
    inputForeground: "#18181b",
  },
} as const;

/**
 * Hex color tokens for Clerk's appearance API.
 * Kept as hex literals because Clerk derives hover/focus shades from them in JS.
 * Keep surface values aligned with `src/global.css` when updating the palette.
 */
export const CLERK_THEME_COLORS = {
  dark: {
    primary: "#fb923c",
    primaryForeground: "#18181b",
    neutral: "#ffffff",
    muted: "#27292d",
    border: "#393c42",
    ring: "#88b2ff",
    background: "#1e1f22",
    foreground: "#f4f4f5",
    mutedForeground: "#a1a1aa",
    input: "#161719",
    inputForeground: "#f4f4f5",
  },
  light: {
    primary: "#bf4508",
    primaryForeground: "#ffffff",
    neutral: "#000000",
    muted: "#f4f4f5",
    border: "#dedfe4",
    ring: "#205cd1",
    background: "#ffffff",
    foreground: "#18181b",
    mutedForeground: "#52525b",
    input: "#ffffff",
    inputForeground: "#18181b",
  },
} as const;

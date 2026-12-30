export type Theme = "dark" | "light";
const key = "prooflog_theme_preference";
const legacyKey = "prooflog_theme";

function valid(value?: string | null): value is Theme {
  return value === "dark" || value === "light";
}

function sharedTheme() {
  try {
    const value = document.cookie
      .split(/;\s*/)
      .find((pair) => pair.startsWith(key + "="))
      ?.slice(key.length + 1);
    if (valid(value)) return value;
  } catch {
    // Some browser privacy settings block cookies.
  }
}

function saveLocal(theme: Theme) {
  try {
    localStorage.setItem(key, theme);
  } catch {
    // The in-memory preference still works with storage disabled.
  }
}

export function savePreference(theme: Theme) {
  saveLocal(theme);
  // Cookies span local ports. Only the production hosts need a parent domain.
  const domain = ["prooflog.page", "dashboard.prooflog.page"].includes(
    location.hostname,
  )
    ? "; Domain=prooflog.page"
    : "";
  const secure = location.protocol === "https:" ? "; Secure" : "";
  try {
    document.cookie =
      key +
      "=" +
      theme +
      "; Path=/; Max-Age=31536000; SameSite=Lax" +
      domain +
      secure;
  } catch {
    // Fall back to the current origin's preference.
  }
}

function localTheme() {
  try {
    const saved = localStorage.getItem(key) ?? localStorage.getItem(legacyKey);
    if (valid(saved)) return saved;
  } catch {
    // Storage unavailable.
  }
}

export function initialTheme(): Theme {
  const saved = sharedTheme() ?? localTheme();
  if (saved) return saved;
  const hour = new Date().getHours();
  return hour >= 18 || hour < 6 ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
  root.style.colorScheme = theme;
}

export function watchTheme(update: (theme: Theme) => void) {
  const sync = () => {
    const theme = sharedTheme();
    if (theme && theme !== localTheme()) saveLocal(theme);
    if (theme) update(theme);
  };
  // Migrate a saved preference once. Never persist the time-based default.
  const saved = localTheme();
  if (saved && !sharedTheme()) savePreference(saved);
  sync();
  const cookies = window.cookieStore;
  cookies?.addEventListener("change", sync);
  window.addEventListener("focus", sync);
  window.addEventListener("pageshow", sync);
  document.addEventListener("visibilitychange", sync);
  const timer = !cookies
    ? window.setInterval(() => {
        if (!document.hidden) sync();
      }, 1500)
    : undefined;
  return () => {
    cookies?.removeEventListener("change", sync);
    window.removeEventListener("focus", sync);
    window.removeEventListener("pageshow", sync);
    document.removeEventListener("visibilitychange", sync);
    window.clearInterval(timer);
  };
}

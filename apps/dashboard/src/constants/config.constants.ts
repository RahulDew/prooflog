export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8787";

export const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || "";

// Keep the free Pages pair linked even if an old custom domain is in .env.production.
export const WEB_URL =
  window.location.hostname === "prooflog-dashboard.pages.dev"
    ? "https://prooflog.pages.dev"
    : (import.meta.env.VITE_WEB_URL || "http://localhost:5173").replace(/\/$/, "");

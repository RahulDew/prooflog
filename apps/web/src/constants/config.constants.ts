export const PUBLIC_ONLY = import.meta.env.MODE === "public";
export const SITE_URL = import.meta.env.VITE_SITE_URL || "https://prooflog.dev";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://prooflog-api.rahul-9c0.workers.dev";

export const DASHBOARD_URL =
  import.meta.env.VITE_DASHBOARD_URL || (PUBLIC_ONLY ? "" : "http://localhost:5174");

export const CONNECTED = PUBLIC_ONLY && Boolean(DASHBOARD_URL);

export const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || "";

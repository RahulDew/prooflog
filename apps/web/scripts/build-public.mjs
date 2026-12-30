import { readFile, writeFile } from "node:fs/promises";
import { loadEnv, build } from "vite";

const origin = new URL(process.env.PROOFLOG_SITE_URL || "https://prooflog.pages.dev");
if (origin.protocol !== "https:" || origin.href !== origin.origin + "/") {
  throw new Error("PROOFLOG_SITE_URL must be an HTTPS origin without a path.");
}

// Only opt in to the dashboard's publishable key for the linked Pages demo.
const connected = process.argv.includes("--connected");
const key = connected
  ? loadEnv("production", "../dashboard", "VITE_CLERK_PUBLISHABLE_KEY").VITE_CLERK_PUBLISHABLE_KEY
  : "";
if (connected && (!key?.startsWith("pk_test_") || origin.origin !== "https://prooflog.pages.dev")) {
  throw new Error("The connected Pages demo requires the dashboard Clerk development publishable key and https://prooflog.pages.dev.");
}
const dashboard = connected ? "https://prooflog-dashboard.pages.dev" : "";
await build({
  mode: "public",
  envFile: false,
  define: {
    "import.meta.env.VITE_SITE_URL": JSON.stringify(origin.origin),
    "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify(key),
    "import.meta.env.VITE_DASHBOARD_URL": JSON.stringify(dashboard),
    "import.meta.env.VITE_API_URL": '""',
  },
});
for (const file of ["robots.txt", "sitemap.xml"]) {
  const path = "dist/" + file;
  const source = await readFile(path, "utf8");
  await writeFile(path, source.replaceAll("https://prooflog.dev", origin.origin));
}

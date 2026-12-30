import { readFile, writeFile } from "node:fs/promises";
import { build } from "vite";

const origin = new URL(process.env.PROOFLOG_SITE_URL || "https://prooflog.pages.dev");
if (origin.protocol !== "https:" || origin.href !== origin.origin + "/") {
  throw new Error("PROOFLOG_SITE_URL must be an HTTPS origin without a path.");
}

// Public builds are independent of the developer's local Clerk and API config.
await build({
  mode: "public",
  envFile: false,
  define: {
    "import.meta.env.VITE_SITE_URL": JSON.stringify(origin.origin),
    "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": '""',
    "import.meta.env.VITE_DASHBOARD_URL": '""',
    "import.meta.env.VITE_API_URL": '""',
  },
});
for (const file of ["robots.txt", "sitemap.xml"]) {
  const path = "dist/" + file;
  const source = await readFile(path, "utf8");
  await writeFile(path, source.replaceAll("https://prooflog.dev", origin.origin));
}

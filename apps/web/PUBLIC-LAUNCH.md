# Public website on Cloudflare Pages

Use the public build when only the website and docs are ready. It hides account links, points Get started at the quickstart and sends private routes to docs. The regular build keeps the existing Clerk and dashboard behavior.

Run from the repository root with Node 22.12+ and pnpm 10.30.1.

```sh
pnpm install --frozen-lockfile
pnpm --filter @prooflog/web run build:public
pnpm --filter @prooflog/web run preview
```

The default site origin is https://prooflog.pages.dev. For a custom domain, first bind it in Pages and verify HTTPS. Set PROOFLOG_SITE_URL to the final HTTPS origin in the build environment and rebuild. For example, in a POSIX shell run `PROOFLOG_SITE_URL=https://prooflog.page pnpm --filter @prooflog/web run build:public`. The build updates canonical URLs, structured data, robots.txt and the sitemap. No Clerk, database or Redis credentials are required.

Check the homepage scenarios, mobile menu, theme toggle, documentation clipboard buttons, About, Changelog and a direct refresh of /docs. Confirm /verification leads to the verification guide. Verify the custom domain in robots.txt and sitemap.xml.

## Publish

For Git integration use the repository root, production branch `main`, build command `pnpm --filter @prooflog/web run build:public` and output `apps/web/dist`. Confirm the Pages project belongs to your account before publishing.

For an existing Direct Upload project named `prooflog`, authenticate and check the production branch is main. Run these from the repository root after building. Use the preview URL printed by Wrangler before the last command.

```sh
pnpm --filter @prooflog/api exec wrangler login
pnpm --filter @prooflog/api exec wrangler pages project list
pnpm --filter @prooflog/api exec wrangler pages deploy ../web/dist --project-name=prooflog --branch=launch-preview
pnpm --filter @prooflog/api exec wrangler pages deploy ../web/dist --project-name=prooflog --branch=main
```

Repeat the checks on the live URL. Use Pages deployments to roll back to the previous successful production deployment if needed.

## Connect the two Pages sites for development testing

Use the same Clerk development instance for both apps. In Clerk's Domains settings, add `prooflog.pages.dev` as a satellite of the dashboard if required. The primary app handles login on `https://prooflog-dashboard.pages.dev/login`. Clerk may briefly redirect first-time visitors to check their session.

Set `VITE_WEB_URL=https://prooflog.pages.dev` and the development publishable key in `apps/dashboard/.env.production`. The connected build reads only the publishable key from the dashboard config. Keep secret keys out of Vite. Deploy the dashboard first so it accepts redirects back to the site.

```sh
pnpm --filter @prooflog/dashboard build &&
pnpm --filter @prooflog/api exec wrangler pages deploy ../dashboard/dist --project-name=prooflog-dashboard --branch=main &&
pnpm --filter @prooflog/web run build:connected &&
pnpm --filter @prooflog/web run deploy
```

Check Sign in in a private window. After signing in, revisit the landing page and confirm Dashboard opens the workspace. Sign out and revisit to check Sign in returns. Use `build:public` for the standalone site without authentication.

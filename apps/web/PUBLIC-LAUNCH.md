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

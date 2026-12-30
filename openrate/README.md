# openrate.email

Plug your AI into your email list, then talk to it.

- `kit/`: the product. An MCP server with the rules and the memory of the list. See `kit/README.md`.
- `web/`: what openrate.email serves: the guide as home page, with the waitlist form at the end.
- `site/`: the product page, not on openrate.email yet, with the 2 install files built by `cd kit && npm run pack` (`openrate.mcpb`, `openrate.tgz`).
- `site/app/`: the first mockup, a dashboard. Kept for reference.
- Waitlist backend: lives in `wellness-api/` (Convex deployment fiery-eel-944), table `waitlist`.
- `guide/`: the email list guide. Edit `course.src.md` (chapters) or `rules.src.md` (numbered rules), then run `node guide/build.mjs`. It writes the home page of openrate.email and `guide.md`, the same text for an AI, in `web/`.
- `brand/`: white logo, square versions.

## Deploy the waitlist (Convex, deployment fiery-eel-944)

The waitlist shares one Convex deployment with `/wellness`. A deploy replaces every function on it, so deploy only from `wellness-api/`.

1. `cd wellness-api && npm install`
2. `CONVEX_DEPLOY_KEY="$BACKEND" npx convex deploy`
3. Test: POST `{"email":"test@example.com"}` to `https://fiery-eel-944.eu-west-1.convex.site/waitlist`. Expect `{"status":"added"}`.
4. Delete a test row: `npx convex run waitlist:remove '{"email":"test@example.com"}'`.

Use the address with `eu-west-1`. The short address returns 404.

## Host the page

Upload everything in `web/` to Cloudflare Pages (project "openrate", Create deployment, Production). The domains openrate.email and www.openrate.email are set.

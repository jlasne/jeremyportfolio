# openrate.email

Landing page and waitlist for openrate.email, the agentic email list.

- `site/`: the one-screen hero (static, hosted on Cloudflare Pages).
- Waitlist backend: lives in `wellness-api/` (Convex deployment fiery-eel-944), table `waitlist`.
- `brand/`: white logo, square versions.

## Deploy the waitlist (Convex, deployment fiery-eel-944)

The waitlist shares one Convex deployment with `/wellness`. A deploy replaces every function on it, so deploy only from `wellness-api/`.

1. `cd wellness-api && npm install`
2. `CONVEX_DEPLOY_KEY="$BACKEND" npx convex deploy`
3. Test: POST `{"email":"test@example.com"}` to `https://fiery-eel-944.eu-west-1.convex.site/waitlist`. Expect `{"status":"added"}`.
4. Delete a test row: `npx convex run waitlist:remove '{"email":"test@example.com"}'`.

Use the address with `eu-west-1`. The short address returns 404.

## Host the page

Upload the 3 files in `site/` to Cloudflare Pages (project "openrate"), then add the custom domains openrate.email and www.openrate.email.

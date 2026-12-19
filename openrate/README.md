# openrate.email

Landing page and waitlist for openrate.email, the agentic email list.

- `site/`: the one-screen hero (static, hosted on Cloudflare Pages).
- `backend/`: Convex waitlist. One row per email in the `waitlist` table.
- `brand/`: white logo, square versions.

## Deploy the waitlist (Convex, deployment fiery-eel-944)

The production deploy key is stored in the cloud environment as the variable `BACKEND`.

1. `cd openrate/backend && npm install`
2. `CONVEX_DEPLOY_KEY="$BACKEND" npx convex deploy`
3. Test: POST `{"email":"test@example.com"}` to `https://fiery-eel-944.convex.site/waitlist`. Expect `{"status":"added"}`.

The form in `site/index.html` already posts to that address.

## Host the page

Upload the 3 files in `site/` to Cloudflare Pages (project "openrate"), then add the custom domains openrate.email and www.openrate.email.

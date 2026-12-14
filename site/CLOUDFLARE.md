# Deploying on Cloudflare Pages with a private section

Public: everything outside `/private/`. Private: `/private/*`, gated by Cloudflare Access.

## 1. Use a PRIVATE GitHub repo
Private case studies are plain files here, so the repo itself must be private. Copy `site/`
into a new private repo (name it e.g. `portfolio`).

## 2. Create the Pages project
Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git -> pick the repo.
- Framework preset: None
- Build command: (leave empty)
- Build output directory: `site`   (or `/` if `site/` contents are at the repo root)
Every push to the main branch redeploys.

## 3. Gate /private with Access (Zero Trust, free up to 50 users)
Zero Trust -> Access -> Applications -> Add an application -> Self-hosted.
- Domain: your `*.pages.dev` hostname (or custom domain), Path: `private`
  (add a second entry for `private/*` if the UI asks for both)
- Policy: Action = Allow, Include = Emails -> list the people you approve
  (or "Emails ending in" for a company domain)
- Login method: One-time PIN (emailed code) works with no setup
Check it in a private window: `/` is open, `/private/` asks for an email PIN.

## 4. Revoking / auditing
Remove an email from the policy to revoke; Access logs show who logged in and when.
Also: Pages preview deployments (`*.pages.dev` branch URLs) are separate hostnames, so
protect them too (Pages project -> Settings -> General -> Enable Access policy).

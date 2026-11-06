# LOCATIONATY

Film-location marketplace for Riyadh: public site, location library, supplier portal, Ops dashboard and crew app.

| Folder | What |
|---|---|
| `locationati/` | The website (plain HTML/CSS/JS, no build). This is what Vercel serves. |
| `supabase/` | Database setup (`schema.sql`) and demo logins (`demo_accounts.sql`). |
| `scraper/` | Imports a supplier's items from their website. |

## Branches and deploys
- **`staging`**: every push deploys to the staging site. Try changes here first.
- **`main`**: production (`locationaty.vercel.app`). Only merge `staging` → `main` once staging looks right.

Deploys run on GitHub (Actions → "Deploy to Vercel") on every push to either branch, so no terminal is needed. Staging: https://locationaty-staging.vercel.app

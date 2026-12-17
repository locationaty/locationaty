# LOCATIONATY

Film-location marketplace for Riyadh: public site, location library, supplier portal, Ops dashboard and crew app.

| Folder | What |
|---|---|
| `locationati/` | The website (plain HTML/CSS/JS, no build). This is what Vercel serves. |
| `supabase/` | Database setup (`schema.sql`), demo logins (`demo_accounts.sql`), and location inventory (`staff.sql`, `sourcing.sql`, `publishing.sql`, `outreach.sql`) and the supplier marketplace (`calendar.sql`, `projects.sql`, `notifications.sql`, `addons.sql`, `messages.sql`, `reliability.sql`, `bookings.sql`) and field execution and finance (`performance.sql`, `checkins.sql`, `field.sql`, `inspections.sql`, `agreements.sql`, `invoices.sql`, `payouts.sql`) and supplier teams and request answers (`supplier_portal.sql`) and legal, compliance and account restrictions (`legal.sql`, ships switched off); see SETUP_LIVE.md. |
| `locationati/api/` | Server code Vercel runs next to the site: `scan-products` reads a supplier's website for Supplier studio → Import from website. |
| `scraper/` | Offline tools: finds Riyadh venues for Ops → Sourcing (`scrape_places.py`), and a command-line version of the website import (`scrape_vendor.py`). |

## Branches and deploys
- **`staging`**: every push deploys to the staging site. Try changes here first.
- **`main`**: production (`locationaty.vercel.app`). Only merge `staging` → `main` once staging looks right.

Deploys run on GitHub (Actions → "Deploy to Vercel") on every push to either branch, so no terminal is needed. Staging: https://locationaty-staging.vercel.app

# Going live: Supabase + Vercel

The site works in two modes:
- **Demo mode** (now): no setup. Everything is saved in the visitor's own browser.
- **Live mode**: suppliers, listings, photos, requests and the service fee are stored in Supabase and shared by everyone.

## 1. Supabase (about 10 minutes)
1. Sign in at https://supabase.com and click **New project**. Region: closest to Saudi, e.g. *Middle East (Bahrain)* or *Frankfurt*.
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql` and click **Run**.
3. **Authentication → Sign In / Providers → Email**: for quick demos, turn **Confirm email** off. If you leave it on, suppliers must click the email link before their first sign-in. That works too.
4. **Project Settings → API**: copy the **Project URL** and the **anon public** key.
5. Put them in `locationati/js/config.js`:
   ```js
   window.LOC_SUPABASE = { url: "https://xxxx.supabase.co", anonKey: "eyJ..." };
   ```
   The anon key is meant to be public. **Never** use the `service_role` key here.

## 2. Make yourself admin
1. Open the site → **Ops → Marketplace** → enter your email and a password → **Create admin login**.
2. In Supabase **SQL Editor**, run (with your email):
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'YOUR_EMAIL';
   ```
3. Back on the site, click **I've done it — check again**.
4. Click **Load demo data** (twice) if you want the 4 demo suppliers and their listings in the live database.
5. **Open portal as** lets you manage any supplier's listings, including demo suppliers that have no login of their own.

## 3. Location inventory (Ops → Sourcing and Outreach)
Run these in **SQL Editor**, one at a time and in this order (each is safe to run again):
`supabase/staff.sql` → `supabase/sourcing.sql` → `supabase/publishing.sql` → `supabase/outreach.sql`.

Then add each team member who works on locations (admins already count as staff):
```sql
insert into public.staff (id, user_id, name)
select 'ST-' || split_part(email, '@', 1), id, 'Their name' from auth.users where email = 'THEIR_EMAIL'
on conflict (id) do nothing;
```
Before the first venues.csv import, open **Ops → Sourcing → Sources**, confirm the Google Places source is switched on and its permission is set (it ships as "Official API"). In **Ops → Outreach → Templates**, add the company profile link, then write and approve the message templates staff will use (the live database starts with none).

## 4. Supplier marketplace (Ops → Projects and Reliability, Supplier studio → Jobs)
Run these in **SQL Editor** after step 3, one at a time and in this order (each is safe to run again):
`supabase/calendar.sql` → `supabase/projects.sql` → `supabase/notifications.sql` → `supabase/addons.sql` → `supabase/messages.sql` → `supabase/reliability.sql`.

- `reliability.sql` hides suspended suppliers from the marketplace by redefining two views from `schema.sql`. If you ever run `schema.sql` again, run `reliability.sql` straight after it.
- Job reminders (48, 24, 3 and 1 hours before) and the monthly "is your calendar up to date?" check are sent whenever someone opens the site. To send them on time even when nobody is on the site, switch on **Database → Extensions → pg_cron** and run `notifications.sql` again; it then runs every 5 minutes. This is optional.
- Notifications show inside Supplier studio. Email, push and SMS need a sending provider and are not built.

## 5. Deploys (GitHub → Vercel)
Code lives in the private repo `locationaty/locationaty`. Every push deploys automatically (GitHub Actions → "Deploy to Vercel"):
- `staging` → https://locationaty-staging.vercel.app (Vercel sign-in required)
- `main` → https://locationaty.vercel.app (production)

Each deploy first runs the automated walkthrough test; if it finds an error, nothing is deployed.
Always push to `staging`, check it, then fast-forward `main`.

## What's live vs still demo
| Live in Supabase | Still demo (browser only) |
|---|---|
| Supplier accounts and logins | Location listings, Explore, Shortlist |
| Supplier listings and photos | Ops Today / Leads / Inventory / Calendar |
| Location sourcing, owner outreach and published locations (after step 3) | |
| Projects, quotes, supplier jobs, calendars, reminders, extras, job messages and reliability points (after step 4) | |
| Booking requests to suppliers | Crew app |
| Service fee and review settings, approvals | "Scan website" (sample results; the real scraper runs on your Mac) |

Security is enforced in the database, not just in the page:
- Visitors only see live listings, with the fee already added.
- Suppliers can only read and change their own data, and can't verify themselves, set their own fee or approve their own casting profiles.
- Only admins can see settings and all suppliers.

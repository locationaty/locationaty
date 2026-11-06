# Going live: Supabase + Netlify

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

## 3. Netlify
Option A, no token: run
```bash
python3 deploy_netlify.py --zip
```
then drag `locationaty-site.zip` onto https://app.netlify.com/drop. To update later: your site → **Deploys** → drag the new zip onto the page.

Option B, one command: create a token at https://app.netlify.com/user/applications, then in Terminal:
```bash
cd ~/Desktop/locationaty && NETLIFY_TOKEN="paste-token" python3 deploy_netlify.py
```
The first run creates `locationaty.netlify.app` (or a random name if that one's taken). Later runs update the same site.

## What's live vs still demo
| Live in Supabase | Still demo (browser only) |
|---|---|
| Supplier accounts and logins | Location listings, Explore, Shortlist |
| Supplier listings and photos | Ops Today / Leads / Inventory / Calendar |
| Booking requests to suppliers | Crew app |
| Service fee and review settings, approvals | "Scan website" (sample results; the real scraper runs on your Mac) |

Security is enforced in the database, not just in the page:
- Visitors only see live listings, with the fee already added.
- Suppliers can only read and change their own data, and can't verify themselves, set their own fee or approve their own casting profiles.
- Only admins can see settings and all suppliers.

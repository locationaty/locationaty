# Going live: Supabase + Vercel

The site works in two modes:
- **Demo mode** (now): no setup. Everything is saved in the visitor's own browser.
- **Live mode**: suppliers, listings, photos, requests and the service fee are stored in Supabase and shared by everyone.

## 1. Supabase (about 10 minutes)
1. Sign in at https://supabase.com and click **New project**. Region: closest to Saudi, e.g. *Middle East (Bahrain)* or *Frankfurt*.
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql` and click **Run**.
   Then run `supabase/talent_crew.sql` and `supabase/hardening.sql` the same way. `hardening.sql` adds the request and size limits (one visitor can't flood booking requests) and must not be skipped.
   `supabase/demo_accounts.sql` is optional: it creates the demo supplier logins listed on `/#/access`. It does not create an admin login (see step 2).
3. **Authentication → Sign In / Providers → Email**: keep **Confirm email** on, so people must click the emailed link before their first sign-in. The emails need step 1b.
4. **Project Settings → API**: copy the **Project URL** and the **anon public** key.
5. Put them in `locationati/js/config.js`:
   ```js
   window.LOC_SUPABASE = { url: "https://xxxx.supabase.co", anonKey: "eyJ..." };
   ```
   The anon key is meant to be public. **Never** use the `service_role` key here.

## 1b. Sign-up and password emails (SMTP)
Until an SMTP service is set, Supabase sends only 2 emails an hour, and only to members of the Supabase team. Everyone else gets "We couldn't send the confirmation email". Staging and the live site share this setting.

1. **Choose the sender.** Recommended: [Resend](https://resend.com) (free plan: 3,000 emails a month, 100 a day). It needs a domain you own: add it under **Domains**, add the DNS records Resend shows, wait for **Verified**, leave click tracking off, then create an API key with sending access only.
   No domain yet? A Gmail account with 2-step verification and an [app password](https://myaccount.google.com/apppasswords) works for testing, from that Gmail address.
2. In Supabase, **Authentication → Emails → SMTP Settings**, switch on custom SMTP:

   | | Resend | Gmail |
   |---|---|---|
   | Sender email | `no-reply@your-domain` | the Gmail address |
   | Sender name | `LOCATIONATY` | `LOCATIONATY` |
   | Host | `smtp.resend.com` | `smtp.gmail.com` |
   | Port | `465` | `465` |
   | Username | `resend` | the Gmail address |
   | Password | the API key | the app password |

   Type the password only into Supabase. Never put it in this repo, `config.js` or a chat.
3. **Authentication → URL Configuration**: Site URL `https://locationaty.vercel.app`; add the redirect URLs `https://locationaty.vercel.app/**` and `https://locationaty-staging.vercel.app/**`. Without them, links don't come back to the right site.
4. **Authentication → Rate Limits**: custom SMTP starts at 30 emails an hour. Raise it if more people sign up than that.
5. Optional: under **Authentication → Emails**, paste `supabase/email-templates/confirm-signup.html` into **Confirm sign up** and `reset-password.html` into **Reset password**.
6. Test on staging with an address that isn't in the Supabase team: sign up, click the link, and check that the portal opens. Then try **Forgot password?**.

Signing in uses email and password; no email is sent at each login. Accounts that are already confirmed are not affected.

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
`supabase/calendar.sql` → `supabase/projects.sql` → `supabase/notifications.sql` → `supabase/addons.sql` → `supabase/messages.sql` → `supabase/reliability.sql` → `supabase/location_bookings.sql` → `supabase/bookings.sql`.

- `location_bookings.sql` stops the same location being confirmed for two projects at once and asks staff to record how the owner confirmed (who, how, when) before a location is marked confirmed. If you already ran step 3 before this change, run `supabase/sourcing.sql` and `supabase/publishing.sql` again too: they add price history, keep switched-off sources from adding locations, and take a published location off the website while it is no longer ready to book.

- `reliability.sql` hides suspended suppliers from the marketplace by redefining two views from `schema.sql`. If you ever run `schema.sql` again, run `reliability.sql` straight after it.
- `bookings.sql` checks booking requests on the server (dates, quantity, contact details, one reference per request), keeps every quote sent to a client as a numbered version with the client's approval, and sends a job back to the supplier when its dates change. If you ever run `schema.sql` again, run `reliability.sql` and then `bookings.sql` straight after it. Its checks run locally with `tests/db/run-section03.sh` (needs a local PostgreSQL).
- Job reminders (48, 24, 3 and 1 hours before) and the monthly "is your calendar up to date?" check are sent whenever someone opens the site. To send them on time even when nobody is on the site, switch on **Database → Extensions → pg_cron** and run `notifications.sql` again; it then runs every 5 minutes. This is optional.
- Notifications show inside Supplier studio. Email, push and SMS need a sending provider and are not built.

## 5. Field execution and finance (Ops → Field, Agreements, Finance; Supplier studio → Earnings)
Run these in **SQL Editor** after step 4, one at a time and in this order (each is safe to run again):
`supabase/performance.sql` → `supabase/checkins.sql` → `supabase/field.sql` → `supabase/inspections.sql` → `supabase/agreements.sql` → `supabase/invoices.sql` → `supabase/payouts.sql` → `supabase/finance_audit.sql` → `supabase/job_runs.sql`, then `supabase/performance.sql` once more (it adds indexes for the new tables and makes every security rule run once per query).

- Arrival photos, condition-report photos/videos and supplier invoices go to a **private** storage bucket (`field-evidence`) created by `checkins.sql`. Only staff and the supplier on that job can open them, through links that expire after an hour.
- The supplier terms and client booking terms are saved as **unpublished drafts**. Saudi counsel must finalise the wording; then an admin publishes them from **Ops → Agreements**. Until a version is published, nothing is blocked.
- `finance_audit.sql` keeps an audit log of finance actions (invoices, payments, refunds, payouts, handovers, finance settings, report downloads), stops the same payment reference being recorded twice on one invoice, and adds the revenue, cost and margin report in Ops → Finance. Only admins can download the report.
- `job_runs.sql` logs every run of the reminders and field-alerts job, shows its health in Ops → Finance → Scheduled jobs (with a Run now button), and moves the pg_cron schedule onto the monitored runner. If you switch pg_cron on later, run `job_runs.sql` again.
- Late/absent alerts are worked out whenever someone opens the site. With **pg_cron** switched on, run `field.sql` again and they run every 5 minutes.
- Check **Ops → Finance → Invoice settings** (VAT number, CR number, bank details) before issuing the first real invoice.
- Money is not moved by the site: client payments and supplier payouts are recorded after they happen (bank transfer or a licensed payment provider).

## 5b. Supplier verification, job history and reassignment (Ops → Verification; QA section 04)
Run `supabase/section04.sql` in **SQL Editor** after step 5, then `supabase/performance.sql` once more (both are safe to run again).

- Supplier identity documents go to a **private** storage bucket (`supplier-documents`), one folder per supplier. Each upload is kept as a numbered version; nothing can be overwritten or deleted.
- **Before running it:** suppliers that are already marked verified stay verified, but have no documents on file. If an admin later removes and gives back their verification, the required documents must be uploaded or recorded as "seen offline" in **Ops → Verification** first.
- From now on only active, verified, not suspended suppliers can be offered or accept a job or a booking request, and a job that has been offered can't be deleted or quietly moved to another supplier: use **Reassign** on the project line. Every change is kept in the job's history.

## 5c. Supplier teams and request answers (supabase/supplier_portal.sql)
Run `supabase/supplier_portal.sql` in **SQL Editor** after `section04.sql` (before or after `legal.sql`), then `supabase/section01.sql` and `supabase/performance.sql` once more. It is safe to run again. **Run it before the matching site update goes live:** the new supplier screens save to these columns.

Then run `supabase/storefront.sql` (after `reliability.sql`, `finance_audit.sql` and `supplier_portal.sql`). Suppliers see their rate, the service fee and the client price once **Ops > Settings > Show suppliers the client price** is also ticked. It lets suppliers save delivery and overtime prices, shows their showreel, past work and photos on their public page, and writes to the audit log each time an admin opens a supplier's portal. **Run it before publishing the site version that uses it**: without it those prices are refused and "Open portal as" stays closed. If you run `reliability.sql` again later, run `storefront.sql` straight after it. It is safe to run again.

- **Team & roles is real now.** A supplier's owner invites people by email as **Manager** (listings, rates and requests) or **Staff** (requests only, no prices). The invited person creates a login at **Supplier portal → Join your team** with the same email; once the email is confirmed they're in. Team members never see payouts, documents, jobs, the team list or other suppliers. Only the owner can invite or remove people, and removing someone takes their access away at once.
- **Team size limit:** 5 people per supplier (the owner doesn't count). Suppliers can't raise it; an admin changes it in **Ops → Marketplace → Suppliers → Team limit** (0 to 200).
- **Request answers:** suppliers (and their team) see only their own requests and answer **Available** with their price and a note, or **Not available**. Only the owner or a Manager can send a price. Who answered and when is recorded. Ops sees every request with the supplier's answer.
- Database checks: `bash tests/supplier-portal/run.sh` (local PostgreSQL; never point it at Supabase).

## Last: security hardening (run after every other file)
Run `supabase/section01.sql` last, and again whenever you add or re-run any other file:
- public views become read-only (a write through a view would skip the table's security rules),
- logged-out visitors can only call the database functions the site uses,
- changes to suppliers, listings, booking requests, settings, admins and staff are kept in an audit log that staff can read and nobody can edit.

The database checks for these and the earlier files run locally with `bash tests/db/run.sh` (needs PostgreSQL 16 on the machine; nothing is sent to Supabase).

## 6. Deploys (GitHub → Vercel)
Code lives in the private repo `locationaty/locationaty`. Every push deploys automatically (GitHub Actions → "Deploy to Vercel"):
- `staging` → https://locationaty-staging.vercel.app (Vercel sign-in required)
- `main` → https://locationaty.vercel.app (production)

Each deploy first runs the automated walkthrough test; if it finds an error, nothing is deployed.
Always push to `staging`, check it, then fast-forward `main`.

## 7. Legal, compliance and account restrictions (supabase/legal.sql, run last)
Run `supabase/legal.sql` after every other setup file above (steps 1 to 5 and any later database steps), then `supabase/performance.sql` once more. It is safe to run again.

- **It ships switched off.** Nothing is blocked, nobody is signed out and no device or network data is collected until an admin runs `select public.set_legal_enforcement(true, '<legal approval reference and date>');`. Legal must first approve the contract wording, the penalty terms, the identity/device signals and the restriction rules. While it is off, every rule still runs and writes what it would have blocked to the restricted audit trail (`legal_audit`, action `shadow_block`).
- `select public.legal_readiness();` shows what is still missing before it can be switched on (an approved jurisdiction and a published version of every required agreement).
- The NDA, non-circumvention agreement and the four penalty terms are saved as **placeholders**. They can't be published or approved until legal's final text replaces them. Publishing any agreement now needs a legal approval reference (Ops → Agreements has a field for it).
- Add the legal team with `insert into public.legal_team (user_id, role) values ('<auth user id>', 'reviewer' | 'approver');`. Admins count as approvers.
- Signed agreements and incident evidence go to a private bucket, `legal-docs`.
- With **pg_cron** switched on, run `legal.sql` again: restrictions that start later and the retention clean-up then run hourly.
- Database tests: `bash tests/sql/run.sh` (needs a local PostgreSQL 16).

## What's live vs still demo
| Live in Supabase | Still demo (browser only) |
|---|---|
| Supplier accounts and logins | Location listings, Explore, Shortlist |
| Supplier listings and photos | Ops leads and listing drafts, and the sample visits in Today and Calendar |
| Location sourcing, owner outreach and published locations (after step 3) | |
| Projects, quotes, supplier jobs, calendars, reminders, extras, job messages and reliability points (after step 4) | |
| Check-ins, field board, condition reports, damage, agreements, invoices, payments and supplier payouts (after step 5) | |
| Supplier documents and verification reviews, job history, reassignment and job files (after step 5b) | |
| Booking requests to suppliers | Field capture (photos and measurements stay in the browser) |
| Service fee and review settings, approvals | "Scan website" (sample results; the real scraper runs on your Mac) |

Security is enforced in the database, not just in the page:
- Visitors only see live listings, with the fee already added.
- Suppliers can only read and change their own data, and can't verify themselves, set their own fee or approve their own casting profiles.
- Only admins can see settings and all suppliers.

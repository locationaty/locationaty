# LOCATIONATY — MVP design prototype

A clickable prototype of the Phase 1 MVP from the Product Vision brief and the Website Blueprint.
Plain HTML, CSS and JavaScript. No frameworks, no build step. The only external resources are Google Fonts (IBM Plex Sans / Plex Sans Arabic / Plex Mono, Source Serif 4) and Unsplash photos.

## Run it

Any static file server works. On macOS:

```bash
ruby -run -e httpd . -p 8642
```

Then open http://localhost:8642

## Live version

Published on claude.ai: https://claude.ai/artifact/92RaJfP3w4MjgEzB2VECwo (private until shared from the page's Share menu).

- Photos are bundled in `img/` because the host blocks images from other websites.
- The host also blocks browser pop-up dialogs and file downloads, so confirmations are "click again" buttons and leads export copies CSV to the clipboard.

## What's in it

| Surface | Route | Covers |
|---|---|---|
| Discover | `#/` | Hero search, trust row, rails, collections, how it works, brief CTA |
| | `#/explore` | Brief-style search parsed into filters ("20 crew, parking, under SAR 8,000"), filter chips, grid and schematic map (homes shown as approximate area), no-results recovery |
| | `#/location/LOC-0142` | Production dossier: gallery, key facts, production facts, rooms with measurements and to-scale footprints, rules (allowed / on request / not allowed), badge evidence, privacy note, pricing panel, sticky mobile CTA |
| | `#/shortlist` | Saved locations, side-by-side compare (up to 4), shareable link |
| | `#/request`, `#/brief`, `#/owners` | Short forms with validation, draft autosave, double-submit protection, reference number |
| | `#/how` | Client-facing booking stages, badge definitions, property protection |
| Ops | `#/ops` | Today queue, approvals, schedule, holds and money |
| | `#/ops/leads` | Pipeline board; website inquiries appear in New; assign, move stage, export CSV, itemised quote with internal margin and approval rule |
| | `#/ops/inventory` | Listing status, completeness, verification age, missing evidence |
| | `#/ops/listing/new` | Listing editor: Basics → Photos → Rooms → Logistics → Rules → Pricing → Rights & evidence → Preview & submit. Autosaves, shows what's missing per step, blocks submit until complete, admin approves to publish. Edits to a live listing stay pending until approved; "Discard changes" restores the live version. Badges are generated from recorded evidence. |
| | `#/ops/sourcing` | Location sourcing: every location from first find to published, with stage, flags (no decision-maker, pin unverified, possible duplicate, needs photos…), add by hand with duplicate check, import venues.csv from the venue finder |
| | `#/ops/sourcing/LOC-5003` | Location record: next action, details, photos (approved / rejected, Google photos never publishable), spaces with measurement basis, map pin and pin research task, contacts and decision-maker, pricing and negotiation with margin, sources, history, merge duplicates. Publishing is blocked until pin, decision-maker, verification, legal clearance, price and 3 approved photos are in place |
| | `#/ops/sourcing/sources` | Where locations come from: switch a source on or off, permission status, throttle |
| | `#/ops/outreach` | Owner outreach: messages waiting for approval, ready to send (WhatsApp / SMS / email), new replies, follow-ups due, negotiations. Nothing is mass-sent |
| | `#/ops/outreach/templates` | Approved message templates (Arabic and English), company profile and photo guide links |
| | `#/photo-guide` | Public photo guide for owners |
| | `#/preview/LOC-0231` | Full public-page preview of any draft |
| Crew | `#/crew` | Field capture: rooms, camera input, measurements, offline queue, checklist, issue report |

| Suppliers | `#/suppliers` | Public "for suppliers" page: booking workflow per category with role switch (Producer / Supplier / LOCATIONATY), documents to prepare, team roles table |
| | `#/market`, `#/market/cameras` … | Public marketplace: cameras & gear, production services, casting & talent, vehicles & caravans. Search, filters, item pages with booking request |
| | `#/portal` | Supplier studio: sign in (4 demo accounts, password `demo1234`), sign up, setup guide, overview with charts, listings (grid/list, on/off switches), add/edit with category-specific forms and photo upload, import from website or file, requests, team & roles, profile |
| | `#/ops/market` | Ops: review queue, suppliers (fee override, pause, verify, open portal as), service fee % per category with rounding, website imports, demo reset |

Arabic: the عربي button switches the interface chrome to Arabic with full right-to-left layout. Listing content stays in English for now.

## Notes

- All listings, companies, people and prices are fictional. Photos are Unsplash stand-ins until rights-cleared location photography exists.
- State (shortlist, inquiries, ops changes) is kept in the browser's localStorage. Clear it to reset the demo.
- Files: `index.html`, `css/styles.css`, `js/data.js` (demo data), `js/app.js` (router and screens).

## Location inventory notes

- Files: `js/db.js` (shared data layer: browser storage in demo mode, Supabase tables in live mode), `js/sourcing-data.js` + `js/sourcing.js` (Ops → Sourcing), `js/src-import.js` (venues.csv import), `js/publish.js` (published locations appear in Explore and on location pages), `js/outreach-data.js` + `js/outreach.js` (Ops → Outreach, photo guide).
- Database: `../supabase/staff.sql`, `sourcing.sql`, `publishing.sql`, `outreach.sql` (run order in `../SETUP_LIVE.md`). Readiness is worked out from the facts, never stored. Visitors read public views without owner contacts, cost, notes or exact pins of homes.
- Test: `cd ../tests && npm run sourcing` walks find → contact → price → approve → publish.

## Marketplace notes

- Files: `js/market-data.js` (categories, form fields, workflows, onboarding, demo suppliers and listings) and `js/market.js` (portal, marketplace, Ops tab).
- Client price = supplier rate + service fee (Ops → Marketplace), rounded. Suppliers see their own rate.
- "Scan website" in the browser shows sample results. Real imports: `python3 ../scraper/scrape_vendor.py https://their-site.com` then upload the JSON in Import from website → Choose file.
- Deploy to Vercel: `python3 ../deploy_vercel.py` with `VERCEL_TOKEN` set (see the script header).
- Demo guide for supplier meetings: `../DEMO_GUIDE.md`.

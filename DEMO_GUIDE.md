# Supplier demo — Saturday meetings

Open the site (Vercel link, or locally). Before each meeting: **Ops → Marketplace → Reset demo** (click twice). That clears anything added in the last demo.

## 1. Start with "how it works" (2 min)
- Go to **/#/suppliers** (footer → *How it works for suppliers*).
- Click their category tab: **Cameras & gear**, **Production services**, **Casting & talent** or **Vehicles & caravans**.
- Click **Supplier** in the role switch, so their own steps are highlighted. Then click **Producer** to show what the client does.
- Point at *Have these ready* (their documents) and *Roles inside your supplier account* (Owner / Manager / Staff).

## 2. Sign them up live (3 min)
- Click **Become a supplier**. Their category is already selected.
- After sign-up, the **setup guide** opens: how bookings work → profile → documents → first listings → team → payouts → go live.
- In **First listings**, click **+ Add** on 2 templates. They become drafts in one click.

## 3. Add one item properly (3 min)
- **Add item**: title, type, details, **upload a real photo from your phone/laptop**, rate.
- The preview on the right shows how clients will see it.
- Click **Publish**, then the eye/"View" link → it's on the public marketplace.
- Casting: pick **Girls / Boys / Kids**. The guardian fields appear and are required, and the profile goes to review first.

## 4. "Give us your website" (1 min)
- **Import from website** → **Scan website** → review the table (new / price changed / already listed) → **Import selected**.
- In the browser this scan uses sample results. Real imports: run `scraper/scrape_vendor.py` on their site, then **Choose file** with the JSON it saves.

## 5. Requests and money (2 min)
- On another tab, open their item on the marketplace and **Request booking** as a client.
- Back in the portal: **Overview** / **Requests** → **Accept**.
- Ops → **Leads** shows the same request. Ops → **Marketplace** shows the service fee: change cameras from 10% to 15% and the public price updates. (Suppliers only see their own rate unless you turn on *Show suppliers the client price*.)

## Demo accounts (password `demo1234`)
| Category | Username |
|---|---|
| Cameras | `najdcamera` |
| Production services | `unitbase` |
| Casting | `wajeh` |
| Vehicles | `desertline` |

Ops → Marketplace → **Open portal as** also signs you straight into any supplier.

## What to say if asked
- **Is it live?** It's a working prototype. Their data is saved in the browser they use, not on a server yet. The real version needs a backend and logins. That's the next build.
- **Payment?** LOCATIONATI bills the client and pays the supplier their rate within 7 days.
- **Children?** First name only, guardian consent required, our team reviews every casting profile before it goes live.

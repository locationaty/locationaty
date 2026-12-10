# LOCATIONATY venue finder

Finds candidate filming locations in Riyadh (villas, cafés, warehouses, shops, halls…) using Google's official Places API, and saves them to `venues.csv` for owner outreach.

It uses the official API, not scraping of the Google Maps website, which breaks Google's terms and gets blocked.

## What you need (one-time setup)

1. **Google Cloud account**: sign in at https://console.cloud.google.com with your Google account.
2. **Create a project**, e.g. "locationaty".
3. **Turn on billing** (Billing → Link a billing account). Google requires a card, but there is a monthly free allowance per API. Check current prices at https://mapsplatform.google.com/pricing.
4. **Enable "Places API (New)"**: APIs & Services → Library → search "Places API (New)" → Enable.
5. **Create an API key**: APIs & Services → Credentials → Create credentials → API key. Then click the key → *API restrictions* → restrict it to Places API (New).
6. **Set a budget alert** (Billing → Budgets & alerts), e.g. $20, so a large run can't surprise you.
7. **Python 3**: already on macOS (`python3 --version`). No packages to install.

Keep the key private: don't commit it, and don't put it in the website files.

## Run it

```bash
cd ~/Desktop/locationaty/scraper
export GOOGLE_MAPS_API_KEY="paste-your-key-here"
```

Check how many searches a run will make (free, no API calls):

```bash
python3 scrape_places.py --dry-run
```

Small first test:

```bash
python3 scrape_places.py -q "villa" -q "rooftop" --grid 2
```

Full city run with the built-in list of 31 search terms:

```bash
python3 scrape_places.py
```

Running again adds to `venues.csv` and skips places already saved, so you can stop with Ctrl+C and continue later.

## Options

| Option | What it does |
|---|---|
| `-q "term"` | Search term; repeat for several. Default: built-in list (villa, palace, farm, istiraha, café, warehouse, school, hospital…) |
| `--queries-file terms.txt` | One search term per line |
| `--grid N` | Splits Riyadh into N×N tiles (default 3). Google returns at most 60 results per search, so a bigger grid finds more places and costs more |
| `--language ar` | Names and addresses in Arabic |
| `--photos N` | Download up to N photos per place into `photos/` (each photo is billed) |
| `--min-reviews N` | Skip places with fewer than N reviews |
| `--no-contact` | Skip phone and website (cheaper billing tier) |
| `--include-closed` | Keep closed businesses |
| `--max-searches N` | Safety cap per run (default 300) |
| `-o file.csv` | Output file (default `venues.csv`) |

## Output columns

`place_id, name, category, zone, primary_type, types, address, lat, lng, rating, reviews, phone, phone_intl, website, maps_url, status, photo_count, photo_files, found_by_query`

- `category` is mapped to LOCATIONATY's categories (Villa, Café, Grocery, Warehouse, Hotel…).
- `zone` is a rough North / South / East / West / Central from the city centre.
- The file is saved as UTF-8 with BOM, so Arabic shows correctly in Excel.

## Using the data responsibly

- Google's terms limit storing Places data long-term (place IDs can be kept; most other fields are meant to be refreshed). Treat the CSV as a working outreach list, not as listing content.
- Google photos belong to their uploaders and **must not** be used as LOCATIONATY listing photos. Use them only for internal scouting. Listings still need your own rights-cleared photography.
- Private homes rarely appear on Google Maps. For residential villas you'll still need owner sign-ups (`#/owners`) and scouting.

---

# Supplier catalogue import (`scrape_vendor.py`)

Suppliers no longer need this: Supplier studio → **Import from website** (also offered in the onboarding "Your first listings" step) scans their site on the server (`locationati/api/scan-products.mjs`) and shows every product with its photo, price and description for them to check before importing. Keep this script for sites the built-in scan can't finish, or for Ops to prepare a file.

Reads a supplier's own website and saves their items for the supplier portal (Import from website → Choose file). Use it only for suppliers who asked to be listed.

```bash
python3 scrape_vendor.py https://their-site.com -o their_items.json
```

It tries Shopify, then WooCommerce, then crawls the site (up to `--max-pages`, default 60) reading product data and SAR prices. Respects robots.txt, waits `--delay` seconds between pages. If nothing is found, the site probably loads its catalogue with JavaScript — ask for a CSV with columns `title, price, unit, subtype, image`.

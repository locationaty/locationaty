#!/usr/bin/env python3
"""Read a supplier's website and save their items as JSON for the LOCATIONATI supplier portal.

Use it only on websites of suppliers who asked to be listed (their own catalogue).
Then in the portal: Import from website -> Choose file -> pick the JSON.

It tries, in order:
  1. Shopify stores      (/products.json)
  2. WooCommerce stores  (/wp-json/wc/store/v1/products)
  3. Any other website   (crawls pages on the same site and reads product data
                          that sites publish for Google: JSON-LD "Product",
                          plus a "SAR 1,200" style price on the page as a fallback)

Standard library only. Respects robots.txt and waits between requests.

Examples:
  python3 scrape_vendor.py https://example-rentals.com
  python3 scrape_vendor.py https://example-rentals.com/rentals --max-pages 80 -o najd.json
"""

import argparse
import gzip
import html
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from datetime import datetime, timezone
from html.parser import HTMLParser

UA = "LOCATIONATI-catalogue-import/1.0 (+supplier-requested import)"
PRICE_RE = re.compile(r"(?:SAR|SR|ر\.?\s?س|﷼|ريال)\s*([\d٠-٩][\d٠-٩,\.]*)|([\d٠-٩][\d٠-٩,\.]*)\s*(?:SAR|SR|ر\.?\s?س|﷼|ريال)", re.I)
UNIT_RE = re.compile(r"(?:/|per\s+|لل?)\s*(day|week|hour|person|item|يوم|أسبوع|ساعة|شخص)", re.I)
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
UNIT_MAP = {"يوم": "day", "أسبوع": "week", "ساعة": "hour", "شخص": "person"}


def fetch(url, timeout=20):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/json;q=0.9,*/*;q=0.8", "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read()
        if r.headers.get("Content-Encoding") == "gzip":
            data = gzip.decompress(data)
        charset = r.headers.get_content_charset() or "utf-8"
        return data.decode(charset, "replace"), r.headers.get("Content-Type", "")


def fetch_json(url):
    try:
        text, ctype = fetch(url)
        if "json" not in ctype and not text.lstrip().startswith(("{", "[")):
            return None
        return json.loads(text)
    except (urllib.error.URLError, ValueError, TimeoutError, OSError):
        return None


def to_number(s):
    if s is None:
        return None
    s = str(s).translate(AR_DIGITS).replace(",", "")
    m = re.search(r"\d+(?:\.\d+)?", s)
    return round(float(m.group())) if m else None


def strip_tags(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def item(title, price=None, url="", image="", description="", unit="day", category=""):
    return {"title": strip_tags(title)[:160], "price": price, "unit": unit, "subtype": category,
            "url": url, "image": image, "description": strip_tags(description)[:600]}


# ---------- 1. Shopify ----------
def try_shopify(base):
    out, page = [], 1
    while page <= 20:
        data = fetch_json(f"{base}/products.json?limit=250&page={page}")
        if not data or not isinstance(data, dict) or not data.get("products"):
            break
        for p in data["products"]:
            v = (p.get("variants") or [{}])[0]
            img = (p.get("images") or [{}])[0].get("src", "")
            out.append(item(p.get("title", ""), to_number(v.get("price")), f"{base}/products/{p.get('handle', '')}", img, p.get("body_html", ""), category=p.get("product_type", "")))
        page += 1
        time.sleep(0.5)
    return out


# ---------- 2. WooCommerce ----------
def try_woocommerce(base):
    out, page = [], 1
    while page <= 20:
        data = fetch_json(f"{base}/wp-json/wc/store/v1/products?per_page=100&page={page}")
        if not data or not isinstance(data, list):
            break
        for p in data:
            prices = p.get("prices") or {}
            minor = int(prices.get("currency_minor_unit") or 0)
            raw = to_number(prices.get("price"))
            price = round(raw / (10 ** minor)) if raw is not None else None
            img = (p.get("images") or [{}])[0].get("src", "")
            cats = ", ".join(c.get("name", "") for c in p.get("categories") or [])
            out.append(item(p.get("name", ""), price, p.get("permalink", ""), img, p.get("short_description") or p.get("description", ""), category=cats))
        if len(data) < 100:
            break
        page += 1
        time.sleep(0.5)
    return out


# ---------- 3. Any website ----------
class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.jsonld, self.meta, self.text = [], [], {}, []
        self._in_ld = False
        self._skip = 0
        self._buf = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        elif tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self._in_ld, self._buf = True, []
        elif tag in ("script", "style", "noscript"):
            self._skip += 1
        elif tag == "meta":
            k = a.get("property") or a.get("name")
            if k:
                self.meta[k.lower()] = a.get("content", "")

    def handle_endtag(self, tag):
        if tag == "script" and self._in_ld:
            self._in_ld = False
            self.jsonld.append("".join(self._buf))
        elif tag in ("script", "style", "noscript") and self._skip:
            self._skip -= 1

    def handle_data(self, data):
        if self._in_ld:
            self._buf.append(data)
        elif not self._skip:
            self.text.append(data)


def walk_ld(node):
    """Yield every JSON-LD object, following @graph and lists."""
    if isinstance(node, list):
        for x in node:
            yield from walk_ld(x)
    elif isinstance(node, dict):
        yield node
        for k in ("@graph", "itemListElement", "item", "mainEntity"):
            if k in node:
                yield from walk_ld(node[k])


def products_from_page(url, p):
    found = []
    for block in p.jsonld:
        try:
            data = json.loads(block)
        except ValueError:
            continue
        for obj in walk_ld(data):
            t = obj.get("@type")
            types = t if isinstance(t, list) else [t]
            if not any(x in ("Product", "Vehicle", "Car", "Service", "Offer") for x in types if x):
                continue
            offers = obj.get("offers") or {}
            if isinstance(offers, list):
                offers = offers[0] if offers else {}
            price = to_number(offers.get("price") or offers.get("lowPrice") or (offers.get("priceSpecification") or {}).get("price"))
            img = obj.get("image")
            if isinstance(img, list):
                img = img[0] if img else ""
            if isinstance(img, dict):
                img = img.get("url", "")
            name = obj.get("name") or ""
            if name:
                found.append(item(name, price, obj.get("url") or url, img or "", obj.get("description", ""), category=obj.get("category", "") if isinstance(obj.get("category"), str) else ""))
    if found:
        return found
    # Fallback: a product-looking page with a visible SAR price.
    text = " ".join(" ".join(p.text).split())
    m = PRICE_RE.search(text)
    title = p.meta.get("og:title") or ""
    if m and title and p.meta.get("og:type", "").lower() in ("product", "og:product", "website", ""):
        unit_m = UNIT_RE.search(text[m.end(): m.end() + 30])
        unit = unit_m.group(1).lower() if unit_m else "day"
        found.append(item(title, to_number(m.group(1) or m.group(2)), url, p.meta.get("og:image", ""), p.meta.get("og:description", ""), UNIT_MAP.get(unit, unit)))
    return found


def crawl(start, max_pages, delay):
    host = urllib.parse.urlsplit(start).netloc
    robots = urllib.robotparser.RobotFileParser()
    robots.set_url(f"{urllib.parse.urlsplit(start).scheme}://{host}/robots.txt")
    try:
        robots.read()
    except Exception:
        robots = None
    queue, seen, out = [start], set(), []
    # Seed with sitemap URLs when there is one.
    try:
        sm, _ = fetch(f"{urllib.parse.urlsplit(start).scheme}://{host}/sitemap.xml")
        queue += re.findall(r"<loc>\s*([^<]+?)\s*</loc>", sm)[: max_pages * 2]
    except Exception:
        pass
    while queue and len(seen) < max_pages:
        url = urllib.parse.urldefrag(queue.pop(0))[0]
        if url in seen or urllib.parse.urlsplit(url).netloc != host:
            continue
        if robots and not robots.can_fetch(UA, url):
            continue
        if re.search(r"\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|mp4|css|js)(\?|$)", url, re.I):
            continue
        seen.add(url)
        try:
            text, ctype = fetch(url)
        except Exception as e:
            print(f"  skip {url}: {e}", file=sys.stderr)
            continue
        if url.endswith(".xml") or "xml" in ctype:
            queue += re.findall(r"<loc>\s*([^<]+?)\s*</loc>", text)
            continue
        if "html" not in ctype:
            continue
        p = PageParser()
        try:
            p.feed(text)
        except Exception:
            continue
        got = products_from_page(url, p)
        out += got
        print(f"  [{len(seen)}/{max_pages}] {url} — {len(got)} item(s)", file=sys.stderr)
        for href in p.links:
            nxt = urllib.parse.urljoin(url, href)
            if urllib.parse.urlsplit(nxt).netloc == host and nxt not in seen:
                queue.append(nxt)
        time.sleep(delay)
    return out


def dedupe(items):
    seen, out = set(), []
    for it in items:
        key = re.sub(r"\W+", " ", it["title"].lower()).strip()
        if key and key not in seen:
            seen.add(key)
            out.append(it)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("url", help="Supplier website or catalogue page")
    ap.add_argument("-o", "--out", default="vendor_items.json", help="Output file (default vendor_items.json)")
    ap.add_argument("--max-pages", type=int, default=60, help="Pages to read when crawling (default 60)")
    ap.add_argument("--delay", type=float, default=1.0, help="Seconds between page requests (default 1)")
    a = ap.parse_args()
    start = a.url if re.match(r"https?://", a.url) else "https://" + a.url
    parts = urllib.parse.urlsplit(start)
    base = f"{parts.scheme}://{parts.netloc}"

    print(f"Reading {start}", file=sys.stderr)
    method, items = "shopify", try_shopify(base)
    if not items:
        method, items = "woocommerce", try_woocommerce(base)
    if not items:
        method, items = "crawl", crawl(start, a.max_pages, a.delay)
    items = dedupe(items)

    with open(a.out, "w", encoding="utf-8") as f:
        json.dump({"source": start, "method": method, "scraped_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "items": items}, f, ensure_ascii=False, indent=2)
    priced = sum(1 for i in items if i["price"])
    print(f"\nFound {len(items)} items ({priced} with a price) using {method}. Saved to {a.out}")
    if not items:
        print("Nothing found. The site may load its catalogue with JavaScript — ask the supplier for a spreadsheet (CSV) instead.")


if __name__ == "__main__":
    main()

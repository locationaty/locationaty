#!/usr/bin/env python3
"""Deploy the LOCATIONATI site (the locationati/ folder) to Netlify.

No Node.js or Netlify CLI needed. Two ways:

A) No token — drag and drop:
       python3 deploy_netlify.py --zip
   then drag the zip it makes onto https://app.netlify.com/drop
   (for updates: your site → Deploys → drag the new zip onto the page).

B) With a token — one command, same site every time:
       export NETLIFY_TOKEN="..."      # https://app.netlify.com/user/applications → New access token
       python3 deploy_netlify.py
   First run creates the site (name below) and remembers it in .netlify-site.json.

Options:
    --name locationaty   Site name for the first deploy → https://locationaty.netlify.app (must be free)
    --zip                Only build the zip
"""

import argparse
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE / "locationati"
STATE = HERE / ".netlify-site.json"
ZIP_OUT = HERE / "locationaty-site.zip"
API = "https://api.netlify.com/api/v1"
SKIP_DIRS = {".claude", ".git", ".netlify", "node_modules"}
SKIP_FILES = {".DS_Store", "publish.html"}


def build_zip():
    buf = io.BytesIO()
    n = 0
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(ROOT.rglob("*")):
            rel = p.relative_to(ROOT)
            if p.is_dir() or any(x in SKIP_DIRS for x in rel.parts) or p.name in SKIP_FILES:
                continue
            z.write(p, rel.as_posix())
            n += 1
    return buf.getvalue(), n


def key_role(k):
    """The role inside a Supabase JWT key ("anon", "service_role"), or None for other key styles."""
    import base64
    try:
        part = k.split(".")[1]
        return json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))).get("role")
    except Exception:
        return None


def check_config():
    cfg = (ROOT / "js" / "config.js").read_text(encoding="utf-8")
    url = re.search(r'url:\s*"([^"]*)"', cfg)
    key = re.search(r'anonKey:\s*"([^"]*)"', cfg)
    if not (url and url.group(1) and key and key.group(1)):
        print("Note: js/config.js has no Supabase URL/key — the site will run in DEMO mode (browser storage).")
    elif key_role(key.group(1)) not in ("anon", None) or key.group(1).startswith("sb_secret_"):
        sys.exit("js/config.js holds a secret key. Only the anon / publishable key belongs there.")
    else:
        print(f"Live mode: {url.group(1)}")


def call(method, path, token, body=None, raw=None, ctype=None):
    data, headers = None, {"Authorization": f"Bearer {token}", "User-Agent": "locationaty-deploy"}
    if body is not None:
        data, headers["Content-Type"] = json.dumps(body).encode(), "application/json"
    if raw is not None:
        data, headers["Content-Type"] = raw, ctype
    req = urllib.request.Request(API + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors="replace")
        return {"_error": e.code, "_msg": msg}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--name", default="locationaty")
    ap.add_argument("--zip", action="store_true")
    a = ap.parse_args()

    check_config()
    data, n = build_zip()
    print(f"{n} files, {len(data) / 1e6:.1f} MB zipped")
    if a.zip:
        ZIP_OUT.write_bytes(data)
        print(f"Saved {ZIP_OUT}\nDrag it onto https://app.netlify.com/drop")
        return

    token = os.environ.get("NETLIFY_TOKEN", "").strip()
    if not token and sys.stdin.isatty():
        import getpass
        token = getpass.getpass("Paste your Netlify token (hidden), then press Enter: ").strip()
    if not token:
        sys.exit("Set NETLIFY_TOKEN first (https://app.netlify.com/user/applications → New access token), or use --zip.")

    site = json.loads(STATE.read_text()) if STATE.exists() else None
    if not site:
        res = call("POST", "/sites", token, body={"name": a.name})
        if res.get("_error") == 422:
            print(f"The name '{a.name}' is taken — creating a site with a random name instead.")
            res = call("POST", "/sites", token, body={})
        if res.get("_error"):
            sys.exit(f"Netlify said: {res['_error']} {res['_msg'][:300]}")
        site = {"id": res["id"], "url": res.get("ssl_url") or res.get("url"), "admin": res.get("admin_url")}
        STATE.write_text(json.dumps(site, indent=2))
        print(f"Created site {site['url']}")

    dep = call("POST", f"/sites/{site['id']}/deploys", token, raw=data, ctype="application/zip")
    if dep.get("_error"):
        sys.exit(f"Netlify said: {dep['_error']} {dep['_msg'][:300]}")
    print("Deploying", end="", flush=True)
    for _ in range(90):
        d = call("GET", f"/deploys/{dep['id']}", token)
        if d.get("state") == "ready":
            print(f" done.\n\n  {site['url']}\n")
            return
        if d.get("state") == "error":
            sys.exit(f"\nDeploy failed: {d.get('error_message')}")
        print(".", end="", flush=True)
        time.sleep(2)
    print(f"\nStill processing — check {site.get('admin') or 'app.netlify.com'}")


if __name__ == "__main__":
    main()

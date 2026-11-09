#!/usr/bin/env python3
"""Deploy the LOCATIONATY prototype (the locationati/ folder) to Vercel.

No Node.js or Vercel CLI needed — this talks to Vercel's API directly.

One-time: create a token at https://vercel.com/account/tokens
Then, in Terminal:

    cd ~/Desktop/locationaty
    export VERCEL_TOKEN="paste-your-token-here"
    python3 deploy_vercel.py

Options:
    --name locationaty     Vercel project name (default: locationaty)
    --root locationati     Folder to upload (default: the site; e.g. techana-audit/dist)
    --team TEAM_ID         Deploy into a team instead of your personal account
    --dry-run              List what would be uploaded, upload nothing

Re-running deploys a new version to the same project and URL.
"""

import argparse
import hashlib
import json
import re
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "locationati"
API = "https://api.vercel.com"
SKIP_DIRS = {".claude", ".git", ".vercel", "node_modules"}
SKIP_FILES = {".DS_Store"}


def collect():
    files = []
    for p in sorted(ROOT.rglob("*")):
        rel = p.relative_to(ROOT)
        if p.is_dir() or any(part in SKIP_DIRS for part in rel.parts) or p.name in SKIP_FILES:
            continue
        data = p.read_bytes()
        files.append({"file": rel.as_posix(), "sha": hashlib.sha1(data).hexdigest(), "size": len(data), "data": data})
    return files


def call(method, path, token, team, body=None, headers=None, raw=None):
    url = API + path + (("&" if "?" in path else "?") + f"teamId={team}" if team else "")
    h = {"Authorization": f"Bearer {token}"}
    h.update(headers or {})
    data = raw
    if body is not None:
        data = json.dumps(body).encode()
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method, headers=h)
    try:
        for attempt in range(4):                       # network hiccups (timeouts, resets): wait and try again
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    txt = r.read().decode()
                    return json.loads(txt) if txt else {}
            except urllib.error.HTTPError:
                raise
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                if attempt == 3:
                    raise
                print(f"  network problem ({e}), retrying in {5 * (attempt + 1)}s", flush=True)
                time.sleep(5 * (attempt + 1))
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors="replace")
        try:
            msg = json.loads(msg).get("error", {}).get("message", msg)
        except ValueError:
            pass
        sys.exit(f"Vercel said: {e.code} {msg}")


def check_config():
    import base64
    cfg = (ROOT / "js" / "config.js").read_text(encoding="utf-8")
    url = re.search(r'url:\s*"([^"]*)"', cfg)
    key = re.search(r'anonKey:\s*"([^"]*)"', cfg)
    if not (url and url.group(1) and key and key.group(1)):
        print("Note: js/config.js has no Supabase URL/key — the site will run in DEMO mode (browser storage).")
        return
    k = key.group(1)
    try:
        part = k.split(".")[1]
        role = json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))).get("role")
    except Exception:
        role = None
    if k.startswith("sb_secret_") or role not in ("anon", None):
        sys.exit("js/config.js holds a secret key. Only the anon / publishable key belongs there.")
    print(f"Live mode: {url.group(1)}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--name", default="locationaty")
    ap.add_argument("--root", default="locationati", help="folder to upload, relative to this script (default: the Locationaty site)")
    ap.add_argument("--team", default=os.environ.get("VERCEL_TEAM_ID", ""))
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--target", choices=["production", "preview"], default="production", help="preview = staging")
    ap.add_argument("--alias", default="", help="Also serve this deploy at this *.vercel.app name (used for staging)")
    a = ap.parse_args()

    global ROOT
    ROOT = (Path(__file__).resolve().parent / a.root).resolve()
    if not ROOT.is_dir():
        sys.exit(f"{ROOT} is not a folder")
    if a.root == "locationati":
        check_config()
    files = collect()
    total = sum(f["size"] for f in files)
    print(f"{len(files)} files, {total / 1e6:.1f} MB from {ROOT}")
    if a.dry_run:
        for f in files:
            print(f"  {f['size']:>9,}  {f['file']}")
        return

    token = os.environ.get("VERCEL_TOKEN", "").strip()
    if not token and sys.stdin.isatty():
        import getpass
        token = getpass.getpass("Paste your Vercel token (hidden), then press Enter: ").strip()
    if not token:
        sys.exit("Set VERCEL_TOKEN first (create one at https://vercel.com/account/tokens).")

    for i, f in enumerate(files, 1):
        call("POST", "/v2/files", token, a.team, raw=f["data"], headers={"Content-Type": "application/octet-stream", "x-vercel-digest": f["sha"], "Content-Length": str(f["size"])})
        print(f"\rUploading {i}/{len(files)}", end="", flush=True)
    print()

    dep = call("POST", "/v13/deployments?skipAutoDetectionConfirmation=1", token, a.team, body={
        "name": a.name,
        **({"target": "production"} if a.target == "production" else {}),
        "files": [{"file": f["file"], "sha": f["sha"], "size": f["size"]} for f in files],
        "projectSettings": {"framework": None, "buildCommand": None, "outputDirectory": None, "installCommand": None},
    })
    print(f"Deploying {dep.get('id')} …", end="", flush=True)
    for _ in range(90):
        d = call("GET", f"/v13/deployments/{dep['id']}", token, a.team)
        state = d.get("readyState")
        if state == "READY":
            if a.alias:
                call("POST", f"/v2/deployments/{dep['id']}/aliases", token, a.team, body={"alias": a.alias})
                d["alias"] = [a.alias]
            urls = d.get("alias") or [d.get("url")]
            print(" ready.\n")
            for u in urls:
                print(f"  https://{u}")
            return
        if state in ("ERROR", "CANCELED"):
            sys.exit(f" failed: {state}. Check the deployment on vercel.com.")
        print(".", end="", flush=True)
        time.sleep(2)
    print("\nStill building — check vercel.com for the URL.")


if __name__ == "__main__":
    main()

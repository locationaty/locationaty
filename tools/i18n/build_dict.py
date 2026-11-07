import json, re, glob, sys
# Usage: python3 build_dict.py tools/i18n locationati/js/i18n-ar.js
S = sys.argv[1]; OUT = sys.argv[2]
d = json.load(open(S + "/strings.json"))
MON = r"Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر"
# Same rule as js/i18n.js: a date ("Wed 5 Nov 2026") or a number is one "#". "3D" is not a number.
TOK = re.compile(r"(?:(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*,?\s)?\d{1,2}\s(?:" + MON + r")(?![A-Za-z\u0600-\u06FF])(?:,?\s\d{4}(?!\d))?|\d(?:[\d,.]*\d)?(?!D\b)")
def canon(s):
    s = re.sub(r"[‎‏؜]", "", s); s = re.sub(r"\s+", " ", s).strip()
    s = s.replace("LOCATIONATI", "LOCATIONATY")
    return TOK.sub("#", s)
def tpl(s): return re.sub(r"\d[\d,.]*", "#", s)
# segs were built from number-templates; find a raw example for each template so dates can be re-tokenised
SEP = re.compile(r"\s+(?:—|·|→|\|)\s+")
example = {}
for k in d:
    k = k.strip()
    parts = SEP.split(k)
    for p in ([k] + parts):
        example.setdefault(tpl(p.strip()), p.strip())
segs = json.load(open(S + "/segs.json"))
D = {}
for f in sorted(glob.glob(S + "/ar_[a-e].tsv")):
    for line in open(f, encoding="utf-8"):
        line = line.rstrip("\n")
        if not line.strip(): continue
        i, ar = line.split("\t", 1)
        raw = example.get(segs[int(i)], segs[int(i)])
        key = canon(raw)
        if key.strip("# ") and ar.strip(): D[key] = ar.strip()
for line in open(S + "/ar_extra.tsv", encoding="utf-8"):
    line = line.rstrip("\n")
    if "\t" not in line: continue
    en, ar = line.split("\t", 1)
    D.setdefault(canon(en), ar.strip())
# existing hand-written dictionary in app.js (keeps its wording)
src = open("/Users/macbook/Desktop/locationaty/locationati/js/app.js", encoding="utf-8").read().split("let lang")[0]
for en, ar in re.findall(r'"((?:[^"\\]|\\.)*)":\s*"((?:[^"\\]|\\.)*)"', src):
    D[canon(en)] = ar
body = json.dumps(D, ensure_ascii=False, separators=(",", ":"))
open(OUT, "w", encoding="utf-8").write("/* Arabic text for every page. Loaded only when Arabic is on. Built from tools in the repo; keys are English with numbers/dates as #. */\nwindow.LOC_AR=" + body + ";\n")
print(len(D), "entries,", len(body.encode()) // 1024, "KB")

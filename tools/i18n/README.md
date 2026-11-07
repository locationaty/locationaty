# Arabic text

`locationati/js/i18n.js` translates every page when a visitor picks عربي. It reads the
dictionary in `locationati/js/i18n-ar.js`, which is built from the files here.

- `strings.json` — every English string the site showed when `crawl.js` last ran (demo mode).
- `segs.json` — those strings, de-duplicated, numbered.
- `ar_a.tsv` … `ar_e.tsv` — `number<TAB>Arabic` for `segs.json`.
- `ar_extra.tsv` — `English<TAB>Arabic` for anything else (toasts, new labels). Add new text here.

Numbers and dates are written as `#` on both sides (`# locations` → `# موقع`).

Rebuild after editing:

    python3 tools/i18n/build_dict.py tools/i18n locationati/js/i18n-ar.js

Then bump `?v=` on `i18n-ar.js` in `locationati/js/i18n.js` so browsers fetch the new copy.
Names of people, venues and camera brands are left in English on purpose.

/* Arabic for every page.
   When Arabic is on, this loads js/i18n-ar.js (the dictionary) and translates whatever text the
   pages render — including text added later (toasts, filters, editors) — without touching the
   page code. Numbers and dates are matched as "#", so "12 locations" uses the "# locations" entry.
   English stays exactly as written; nothing is loaded for English visitors. */
(() => {
  "use strict";
  let lang = "en";
  try { lang = JSON.parse(localStorage.getItem("loc_lang") || '"en"'); } catch {}
  window.LOC_I18N = { lang, ready: Promise.resolve() };
  if (lang !== "ar") return;

  const root = document.documentElement;
  root.lang = "ar"; root.dir = "rtl";
  root.classList.add("i18n-wait"); // hidden until the dictionary arrives, so English never flashes
  const reveal = () => root.classList.remove("i18n-wait");
  setTimeout(reveal, 2500);

  const MON_EN = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const MON_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const WD = { sun: "الأحد", mon: "الاثنين", tue: "الثلاثاء", wed: "الأربعاء", thu: "الخميس", fri: "الجمعة", sat: "السبت" };
  const MON = "Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|" + MON_AR.join("|");
  // Same rule as tools/i18n/build_dict.py — keep them in step. A date or a number is one "#"; "3D" is not a number.
  const TOK = new RegExp(`(?:(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*,?\\s)?\\d{1,2}\\s(?:${MON})(?![A-Za-z\\u0600-\\u06FF])(?:,?\\s\\d{4}(?!\\d))?|\\d(?:[\\d,.]*\\d)?(?!D\\b)`, "g");
  const IS_DATE = new RegExp(`\\d\\s(?:${MON})`);
  const arDate = (t) => {
    const wd = t.match(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)/);
    const day = t.match(/\d{1,2}(?=\s)/)[0];
    const mm = t.match(new RegExp(MON));
    const mi = MON_EN.indexOf(mm[0].slice(0, 3).toLowerCase());
    const yr = t.match(/\d{4}$/);
    return `${wd ? WD[wd[1].toLowerCase()] + "، " : ""}${day} ${mi >= 0 ? MON_AR[mi] : mm[0]}${yr ? " " + yr[0] : ""}`;
  };
  const tokAr = (t) => IS_DATE.test(t) ? arDate(t) : t;
  const flip = (s) => s.replace(/→/g, "\u0000").replace(/←/g, "→").replace(/\u0000/g, "←");

  let D = {};
  const fill = (ar, toks) => { let i = 0; return ar.replace(/#/g, () => (i < toks.length ? tokAr(toks[i++]) : "")); };

  // Patterns for text that wraps a name or another phrase.
  const RULES = [
    [/^(.+) in \dD$/, (m) => `${tr(m[1]) || m[1]} (ثلاثي الأبعاد)`],
    [/^(.+): physical profile$/, (m) => `${m[1]}: الملف الجسدي`],
    [/^Edit (.+)$/, (m) => `تعديل ${tr(m[1]) || m[1]}`],
    [/^Search (.+)$/, (m) => { const x = tr(m[1]); return x ? `ابحث في ${x}` : null; }],
    [/^Publish (.+)$/, (m) => `انشر ${tr(m[1]) || m[1]}`],
    [/^Set up (.+)$/, (m) => `إعداد ${tr(m[1]) || m[1]}`],
    [/^Good morning, (.+)\.$/, (m) => `صباح الخير، ${m[1]}.`],
    [/^Welcome back, (.+)$/, (m) => `مرحباً بعودتك، ${m[1]}`],
    [/^Welcome to LOCATIONATY, (.+?)\. (.+)$/, (m) => `مرحباً بك في LOCATIONATY، ${m[1]}. ${tr(m[2]) || m[2]}`],
    [/^Open portal as (.+)$/, (m) => `افتح البوابة باسم ${m[1]}`],
    [/^(.+) added as a draft$/, (m) => `أُضيف ${m[1]} كمسودة`],
    [/^Assigned to (.+)$/, (m) => `أُسند إلى ${tr(m[1]) || m[1]}`],
    [/^Couldn't read (.+)$/, (m) => `تعذّرت قراءة ${m[1]}`],
    [/^You accepted version (\d+) on (.+) as (.+)\.$/, (m) => `وافقت على الإصدار ${m[1]} بتاريخ ${tr(m[2]) || m[2]} باسم ${m[3]}.`],
    [/^Submitted (.+?) by (.+?)(?: · agreed with (.+))?\.$/, (m) => `أُرسل ${tr(m[1]) || m[1]} بواسطة ${m[2]}${m[3] ? ` · بحضور ${m[3]}` : ""}.`],
    [/^Your invoice (.+) was received\.$/, (m) => `استُلمت فاتورتك ${m[1]}.`]
  ];

  function core(s, depth = 0) {
    let r = D[s];
    if (r != null) return r;
    const toks = [];
    const key = s.replace(TOK, (m) => { toks.push(m); return "#"; });
    if (toks.length) {
      if (key === "#") return IS_DATE.test(toks[0]) ? arDate(toks[0]) : null;
      r = D[key] ?? D[key.replace(/# ر\.س/g, "SAR #")]; // prices already shown in Arabic format
      if (r != null) return fill(r, toks);
    }
    if (depth > 4) return null;
    for (const [re, f] of RULES) { const m = s.match(re); if (m) { const out = f(m); if (out) return out; } }
    // "A · B", "A — B", "A → B": translate each piece. Then the softer "A / B" and "A – B".
    for (const sep of [/(\s+(?:—|·|→|←|\|)\s+)/, /(\s+(?:\/|–)\s+)/]) {
      const parts = s.split(sep);
      if (parts.length < 2) continue;
      let any = false;
      const out = parts.map((x, i) => { if (i % 2) return flip(x); const t = core(x.trim(), depth + 1); if (t) { any = true; return t; } return x; });
      if (any) return out.join("");
    }
    // "Label: value"
    const c = s.match(/^([^:]{2,40}):\s+(.+)$/);
    if (c) { const a = core(c[1], depth + 1), b = core(c[2], depth + 1); if (a || b) return `${a || c[1]}: ${b || c[2]}`; }   // "Name: known phrase" too
    // "Saudi, Gulf, Mixed" when every piece is known
    if (s.includes(", ")) { const out = s.split(", ").map((x) => core(x, depth + 1)); if (out.every(Boolean)) return out.join("، "); }
    // Leading/trailing punctuation, arrows or reference IDs around a known phrase.
    const p = s.match(/^((?:[\s·—–\-←→:(),.“”"]|(?:LOC|ITM|LCN|MKT|REQ|FT|V)-[\d-]+\s)*)(.*?)([\s·—–\-←→:(),.“”"↗]*)$/);
    if (p && (p[1] || p[3]) && p[2]) { const c = core(p[2], depth + 1); if (c) return flip(p[1]) + c + flip(p[3]); }
    return null;
  }
  const memo = new Map();
  function tr(raw) {
    const s = String(raw).replace(/[‎‏؜]/g, "").replace(/\s+/g, " ").trim();
    if (!s || !/[A-Za-z]{2}/.test(s)) return null;
    if (memo.has(s)) return memo.get(s);
    const out = core(s);
    if (memo.size < 5000) memo.set(s, out);
    return out;
  }

  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE|NOSCRIPT)$/;
  const ATTRS = ["placeholder", "title", "aria-label", "alt"];
  const done = new WeakMap(); // text node -> the Arabic we wrote (so our own edits don't loop)
  function textNode(n) {
    const v = n.nodeValue;
    if (done.get(n) === v) return;
    const p = n.parentNode;
    if (!p || SKIP.test(p.nodeName) || p.closest?.("[translate=no]")) return;
    const t = tr(v);
    if (t == null) return;
    if (p.nodeName === "OPTION" && !p.hasAttribute("value")) p.setAttribute("value", p.textContent); // keep the English value forms submit
    const lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0];
    const nv = lead + t + trail;
    done.set(n, nv);
    n.nodeValue = nv;
  }
  function attrs(el) {
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v) continue;
      const t = tr(v);
      if (t != null && t !== v) el.setAttribute(a, t);
    }
  }
  function walk(rootEl) {
    if (rootEl.nodeType === 3) return textNode(rootEl);
    if (rootEl.nodeType !== 1 || SKIP.test(rootEl.nodeName)) return;
    attrs(rootEl);
    rootEl.querySelectorAll("[placeholder],[title],[aria-label],[alt]").forEach(attrs);
    const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) textNode(n);
  }
  function title() { const t = tr(document.title); if (t && t !== document.title) document.title = t; }

  const queue = new Set();
  let scheduled = false;
  const flush = () => { scheduled = false; queue.forEach(walk); queue.clear(); title(); };
  const obs = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "childList") m.addedNodes.forEach((n) => queue.add(n));
      else if (m.type === "characterData") queue.add(m.target);
      else if (m.type === "attributes") queue.add(m.target);
    }
    if (!scheduled) { scheduled = true; queueMicrotask(flush); }
  });

  window.LOC_I18N.tr = (s) => tr(s) || s;
  window.LOC_I18N.ready = new Promise((ok) => {
    const s = document.createElement("script");
    s.src = "js/i18n-ar.js?v=5";
    s.onload = () => {
      D = window.LOC_AR || {};
      const start = () => {
        walk(document.body); title();
        obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
        new MutationObserver(title).observe(document.querySelector("title"), { childList: true, characterData: true, subtree: true });
        reveal(); ok();
      };
      if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
    };
    s.onerror = () => { reveal(); ok(); };
    document.head.appendChild(s);
  });
})();

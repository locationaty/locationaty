// In-page crawler: visits every route in demo mode and POSTs every visible English string to /strings.json
window.__crawl = async () => {
  const out = new Map();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const add = (s, w) => { s = String(s || "").replace(/\s+/g, " ").trim(); if (s && /[A-Za-z]/.test(s) && !out.has(s)) out.set(s, w); };
  const collect = (w) => {
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) ? 2 : 1 });
    let n; while ((n = tw.nextNode())) add(n.nodeValue, w);
    document.querySelectorAll("[placeholder],[title],[aria-label],[alt],[data-tip]").forEach((e) => ["placeholder", "title", "aria-label", "alt", "data-tip"].forEach((a) => e.getAttribute(a) && add(e.getAttribute(a), w)));
    add(document.title, w);
  };
  const go = async (h, ms = 250) => { location.hash = h.slice(1); await sleep(ms); collect(h); };
  const clickAll = async (sel, w, ms = 150) => { const n = document.querySelectorAll(sel).length; for (let i = 0; i < n; i++) { const el = document.querySelectorAll(sel)[i]; if (!el) continue; try { el.click(); } catch {} await sleep(ms); collect(w); } };
  const submitEmpty = async (w) => { const b = document.querySelector("#view form button[type=submit]"); if (b) { b.click(); await sleep(200); collect(w + " submit"); } };

  const R = ["#/", "#/explore", "#/library", "#/collections", "#/how", "#/owners", "#/brief", "#/shortlist", "#/sent?type=quote", "#/sent?type=scout", "#/sent?type=brief",
    "#/market", "#/market/cameras", "#/market/production", "#/market/casting", "#/market/crew", "#/market/vehicles", "#/suppliers", "#/access",
    "#/portal", "#/portal/signup", "#/crew", "#/crew/join?kind=talent", "#/crew/join?kind=crew", "#/crew/field", "#/nope",
    "#/ops", "#/ops/leads", "#/ops/inventory", "#/ops/calendar", "#/ops/market"];
  for (const r of R) { await go(r); await submitEmpty(r); }
  for (const l of LOCATIONS) { await go(`#/location/${l.id}`, 200); await clickAll(".sp [data-room], .sp button", "space " + l.id, 60); await go(`#/preview/${l.id}`, 120); await go(`#/ops/listing/${l.id}`, 150); await clickAll("[data-step]", "ops listing", 120); }
  for (const c of COLLECTIONS) await go(`#/collection/${c.slug}`, 120);
  for (const i of SEED_ITEMS) await go(`#/item/${i.id}`, 120);
  for (const v of SEED_VENDORS) await go(`#/supplier/${v.id}`, 120);
  await go("#/explore"); await clickAll("[data-view]", "explore");
  await go("#/library"); await clickAll("#view .chip, #view [data-g]", "library", 120);
  for (const k of ["food", "heritage", "office"]) await go(`#/library?g=${k}`, 150);
  localStorage.setItem("loc_shortlist", JSON.stringify(["LOC-0142", "LOC-0157"]));
  await go("#/shortlist"); await go("#/request?ids=LOC-0142,LOC-0157"); await submitEmpty("request");
  await go("#/request?ids=LOC-0142&type=scout"); await go("#/crew/field");
  await go("#/ops"); await clickAll(".crew-tabs [data-tab]", "field", 150);
  // demo suppliers
  for (const v of SEED_VENDORS.filter((x) => x.password)) {
    await go("#/portal", 300);
    const b = document.querySelector(`[data-demo="${v.id}"]`); if (!b) continue;
    b.click(); await sleep(600); collect("portal " + v.id);
    for (const p of ["#/portal", "#/portal/items", "#/portal/requests", "#/portal/import", "#/portal/item/new"]) { await go(p, 400); }
    for (const it of SEED_ITEMS.filter((i) => i.vendor === v.id).slice(0, 2)) { await go(`#/portal/item/${it.id}`, 700); await clickAll("[data-mqb]", "mq", 80); await submitEmpty("item"); }
    await go("#/portal/setup", 400);
    for (let s = 0; s < 8; s++) { const n = [...document.querySelectorAll(".ob-foot button, .ob-foot a")].pop(); if (!n || n.tagName === "A") break; n.click(); await sleep(300); collect("setup"); }
    await go("#/portal/logout", 300);
  }
  // talent + crew sign-up → editor
  for (const kind of ["talent", "crew"]) {
    await go(`#/crew/join?kind=${kind}`, 300);
    const f = document.querySelector("#jForm"); if (!f) continue;
    const set = (s, v) => { const e = document.querySelector(s); if (e) e.value = v; };
    set("#jn", kind + " Test"); const sel = document.querySelector("#jr"); if (sel) sel.selectedIndex = 1;
    set("#ja", "27"); set("#jp", "+966500000000"); set("#je", `${kind}${Date.now()}@example.com`); set("#jx", "secret123");
    const ok = f.querySelector('input[name="ok"]'); if (ok) ok.checked = true;
    f.requestSubmit(); await sleep(1500); collect(kind + " editor");
    await clickAll("[data-mqb]", "mq", 80);
    await go("#/portal/logout", 300);
  }
  await go("#/ops/leads"); await clickAll("#view tbody tr, [data-lead]", "leads", 120);
  await go("#/ops/market"); await clickAll("#view [data-tab], #view .tabs button", "ops market", 150);
  await fetch(window.__out || "/strings.json", { method: "POST", body: JSON.stringify(Object.fromEntries(out), null, 1) });
  return out.size;
};

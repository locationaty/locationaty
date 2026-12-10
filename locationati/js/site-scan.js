/* Website product scan for Supplier studio → Import from website.
   Calls the server scanner (/api/scan-products) step by step until it has read the whole
   catalogue, and turns what it finds into rows for the review table. Nothing is saved here:
   the supplier checks and edits every row before importing. */
window.SiteScan = (() => {
  const ENDPOINT = "api/scan-products";

  /* Runs a scan. onStep({ items, pages, left, source, log }) after every step with everything found so far.
     Resolves { items, source, pages, stopped } or rejects with Error(.code: "no_server" | server code). */
  async function run(url, { onStep = () => {}, signal } = {}) {
    let cursor = null, pages = 0, source = null; const found = new Map();
    for (let step = 0; step < 40; step++) {
      if (signal?.aborted) return { items: [...found.values()], source, pages, stopped: true };
      let r, j;
      try {
        r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, cursor }), signal });
      } catch (e) {
        if (signal?.aborted) return { items: [...found.values()], source, pages, stopped: true };
        throw Object.assign(new Error("We couldn't reach the website scanner. Check your connection and try again."), { code: step ? "network" : "no_server" });
      }
      try { j = await r.json(); } catch { j = null; }
      if (!r.ok || !j) {
        if (!j && (r.status === 404 || r.status === 405 || r.status === 501)) throw Object.assign(new Error("The website scanner isn't available on this copy of the site."), { code: "no_server" });
        throw Object.assign(new Error((j && j.error) || "The scan stopped unexpectedly. Try again, or upload a CSV file."), { code: (j && j.code) || "error" });
      }
      (j.items || []).forEach((x) => { const k = (x.url || "") + "|" + String(x.title).toLowerCase(); if (!found.has(k)) found.set(k, x); });
      pages = j.pages || pages; source = j.source || source;
      onStep({ items: [...found.values()], pages, left: j.left, source, log: j.log || [] });
      if (j.done) return { items: [...found.values()], source, pages, stopped: false };
      cursor = j.cursor;
    }
    return { items: [...found.values()], source, pages, stopped: true };
  }

  /* Scanner items → review rows used by the import table. */
  function toRows(items, units) {
    return items.map((x) => ({
      title: x.title,
      price: x.price != null ? Math.round(x.price) : "",
      currency: x.currency || "",
      unit: units.includes(x.unit) ? x.unit : units[0],
      subtype: x.category || "",
      url: x.url || "",
      image: (x.images || [])[0] || "",
      images: (x.images || []).filter((u) => /^https?:/.test(u)).slice(0, 8),
      desc: x.description || "",
      f: {}
    }));
  }

  return { run, toRows };
})();

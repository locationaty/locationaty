/* Import the venue finder's output (scraper/scrape_places.py → venues.csv) into
   location sourcing. Each row keeps its provenance (source + Google place_id), so a
   place is never imported twice; rows that look like an existing location are flagged
   for review instead of being merged automatically. A switched-off source, or one whose
   permission hasn't been reviewed, can't be imported from. */

window.SRC_IMPORT = (() => {
"use strict";
const SOURCE = "SRC-google-places";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// The scraper's categories → One Click category codes.
const CAT = { "Villa": "villa", "Café": "cafe", "Restaurant": "restaurant", "Supermarket": "supermarket", "Grocery": "grocery", "Hotel": "hotel", "Gym": "sports", "Barber": "retail", "Salon": "retail",
  "School": "school", "Hospital": "hospital", "Clinic": "clinic", "Mall": "mall", "Showroom": "showroom", "Gas station": "street", "Gallery": "venue", "Museum": "venue",
  "Mosque": "venue", "Park": "park", "Natural landscape": "landscape", "Event hall": "event_hall", "Farm": "farm", "Warehouse": "warehouse", "Office": "office", "Rooftop": "rooftop", "Studio": "studio" };

/* RFC 4180 CSV: quoted fields, doubled quotes, newlines inside quotes, optional BOM. */
function parseCSV(text) {
  const rows = []; let row = [], f = "", q = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

function classify(rows) {
  const existing = new Set(DB.all("location_sources", (s) => s.source_id === SOURCE && s.external_ref).map((s) => s.external_ref));
  const seen = new Set();
  return rows.map((r) => {
    const lat = parseFloat(r.lat), lng = parseFloat(r.lng);
    const cand = { id: "", name: r.name, lat: isFinite(lat) ? lat : null, lng: isFinite(lng) ? lng : null, category_code: CAT[r.category] || "venue" };
    let state = "new", dups = [];
    if (!r.place_id || !r.name) state = "invalid";
    else if (existing.has(r.place_id) || seen.has(r.place_id)) state = "imported";
    else if (r.status && r.status !== "OPERATIONAL") state = "closed";
    else { dups = SOURCING.dupCandidates(cand); if (dups.length) state = "duplicate"; }
    seen.add(r.place_id);
    return { r, cand, state, dups };
  });
}

const LABEL = { new: ["New", "green"], duplicate: ["Possible duplicate", "amber"], imported: ["Already imported", ""], closed: ["Closed business", "red"], invalid: ["Missing name or place_id", "red"] };

function open(done) {
  const src = DB.get("sources", SOURCE);
  const blocked = !src ? "The Google Places source is missing. Add it in Sources." : !src.enabled ? "The Google Places source is switched off (Sources)." : src.access_basis === "needs_review" ? "The Google Places source hasn't had its permission reviewed (Sources)." : "";
  const { md, close } = SOURCING.modal(`<header><h2>Import venues.csv</h2><button class="btn btn-sm" type="button" data-close>Close</button></header>
    <div class="mb">
      ${blocked ? `<div class="src-warn">${esc(blocked)}</div>` : `<p class="muted small" style="margin-top:0">Run <span class="mono">python3 scraper/scrape_places.py</span> on your Mac (see scraper/README.md), then choose the <span class="mono">venues.csv</span> it saved. Places already imported are skipped. Google photos are not imported — they can't be used on the website.</p>
      <input type="file" id="impFile" accept=".csv,text/csv" aria-label="venues.csv">`}
      <div id="impOut" style="margin-top:14px"></div>
    </div>`);
  if (blocked) return;
  md.querySelector("#impFile").addEventListener("change", async (e) => {
    const file = e.target.files[0]; if (!file) return;
    let rows;
    try { rows = parseCSV(await file.text()); } catch { rows = []; }
    if (!rows.length || !("place_id" in rows[0])) { md.querySelector("#impOut").innerHTML = `<div class="src-warn">That doesn't look like venues.csv from the venue finder (no place_id column).</div>`; return; }
    const list = classify(rows);
    const count = (s) => list.filter((x) => x.state === s).length;
    md.querySelector("#impOut").innerHTML = `
      <p class="small">${rows.length} rows · <b>${count("new")}</b> new · ${count("duplicate")} possible duplicates · ${count("imported")} already imported · ${count("closed") + count("invalid")} skipped</p>
      <div style="max-height:46vh;overflow:auto;border:1px solid var(--line)"><table class="dtable"><thead><tr><th><span class="sr-only">Import</span></th><th>Place</th><th>Category</th><th>Status</th></tr></thead><tbody>
      ${list.map((x, i) => `<tr><td><input type="checkbox" data-i="${i}" ${x.state === "new" ? "checked" : ""} ${["new", "duplicate"].includes(x.state) ? "" : "disabled"} aria-label="Import ${esc(x.r.name)}"></td>
        <td style="white-space:normal"><b style="font-weight:500">${esc(x.r.name)}</b><div class="small muted">${esc(x.r.address)}</div></td><td>${esc(x.r.category || "Other")}</td>
        <td style="white-space:normal"><span class="tag ${LABEL[x.state][1]}">${LABEL[x.state][0]}</span>${x.dups.length ? `<div class="small muted">${x.dups.map((d) => `${esc(d.name)} <span class="mono">${d.id}</span>`).join(", ")}</div>` : ""}</td></tr>`).join("")}
      </tbody></table></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-sm" type="button" data-close>Cancel</button><button class="btn btn-sm btn-ink" type="button" id="impGo">Import selected</button></div>`;
    md.querySelector("#impGo").addEventListener("click", () => {
      const pick = [...md.querySelectorAll("[data-i]:checked")].map((c) => list[+c.dataset.i]);
      if (!pick.length) return;
      for (const x of pick) {
        const r = x.r;
        SOURCING.createLocation({
          import: true, name: r.name, category_code: x.cand.category_code, neighborhood: null, address: r.address || null,
          lat: x.cand.lat != null ? +x.cand.lat.toFixed(6) : null, lng: x.cand.lng != null ? +x.cand.lng.toFixed(6) : null,
          description: null, source_id: SOURCE, external_ref: r.place_id, source_url: r.maps_url || null,
          contact_name: r.phone || r.phone_intl ? "Front desk (from Google)" : null, contact_phone: r.phone_intl || r.phone || null, contact_role: "staff",
          next_action: x.state === "duplicate" ? "Check possible duplicate" : "Review, then find the decision-maker"
        });
      }
      DB.update("sources", SOURCE, { last_run_at: new Date().toISOString(), last_error: null });
      close(); done(pick.length);
    });
  });
}
return { open, parseCSV };
})();

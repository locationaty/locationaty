/* Published locations on the website (brief §05). Locations that reach "Published" in
   Ops → Sourcing appear in Explore, the map, the shortlist and their own detail page
   (#/location/LOC-5001), next to the existing listings. Nothing is copied: the public
   listing is built from the sourcing record each time the page draws.
   Visitors only ever receive the public views in supabase/publishing.sql. */

window.PUBLISH = (() => {
"use strict";
DB.define("locations", { seed: () => SRC_SEED.locations, view: "public_locations" });
DB.define("location_photos", { seed: () => SRC_SEED.location_photos, view: "public_location_photos" });
DB.define("location_spaces", { seed: () => SRC_SEED.location_spaces, view: "public_location_spaces" });

const RIYADH = { lat: 24.7136, lng: 46.6753 };
const BOX = { south: 24.45, north: 25.05, west: 46.45, east: 47.0 };
// Same rough zones as scraper/scrape_places.py.
function zone(lat, lng) {
  if (lat == null) return "Central";
  const dlat = lat - RIYADH.lat, dlng = lng - RIYADH.lng;
  if (Math.abs(dlat) < 0.04 && Math.abs(dlng) < 0.04) return "Central";
  if (Math.abs(dlat) >= Math.abs(dlng)) return dlat > 0 ? "North" : "South";
  return dlng > 0 ? "East" : "West";
}
// Lat/lng → the schematic Explore map (900 × 700).
const mapXY = (lat, lng) => lat == null ? { x: 480, y: 380 } : {
  x: Math.round(Math.min(880, Math.max(20, (lng - BOX.west) / (BOX.east - BOX.west) * 900))),
  y: Math.round(Math.min(680, Math.max(20, (BOX.north - lat) / (BOX.north - BOX.south) * 700)))
};
const BASIS_NOTE = { unverified: "Unverified", supplier_reported: "Supplier reported", measured_on_site: "Measured on site" };

function toListing(l, fmtDate) {
  const cat = DB.get("location_categories", l.category_code) || { name: "Location" };
  const photos = DB.all("location_photos", (p) => p.location_id === l.id && p.approved).sort((a, b) => a.sort - b.sort);
  const spaces = DB.all("location_spaces", (s) => s.location_id === l.id && s.length_m && s.width_m).sort((a, b) => a.sort - b.sort);
  const words = [cat.name, l.neighborhood, ...spaces.flatMap((s) => String(s.features || "").split(","))].map((x) => String(x || "").trim().toLowerCase()).filter(Boolean);
  return {
    id: l.id, name: l.name, area: l.neighborhood || l.city, zone: zone(l.lat, l.lng), category: cat.name,
    kind: l.private_address ? "residential" : "commercial", privateAddress: !!l.private_address,
    blurb: l.description || "", tags: [...new Set(words)],
    images: photos.length ? photos.map((p) => p.url) : ["photo-1604134967494-8a9ed3adea0d"], captions: photos.length ? photos.map((p) => p.caption || "") : [""],
    pricing: { mode: l.sell_price ? "from" : "request", day: l.sell_price || null, half: null, overtimeHr: null, deposit: null, minHours: null },
    crewMax: null, parking: l.parking_spaces ?? 0, setting: cat.name, power: l.power || "—", noise: l.noise || "—", restrooms: l.toilets ?? 0,
    makeup: "—", holding: "—", access: l.loading_access || "—", daylight: "—", ac: l.ac || "—",
    rooms: spaces.length ? spaces.map((s) => ({ name: s.name, l: +s.length_m, w: +s.width_m, h: s.height_m ? +s.height_m : null, doors: s.features || "—", basis: s.basis })) : [{ name: "Not measured yet", l: 0, w: 0, h: null, doors: "—", basis: "unverified" }],
    rules: { allowed: [], onRequest: [], notAllowed: [] }, rulesText: l.access_rules || "", availability: l.availability || "", suitability: l.filming_suitability || "",
    badges: [{ code: "VERIFIED", evidence: `Checked on site by One Click, ${fmtDate(l.last_verified_on)}` }],
    verified: l.last_verified_on, map: mapXY(l.lat, l.lng), filmedCount: 0, cancellation: "Shared with your quote.", sourced: true
  };
}

/* Put the currently published locations into the site's list (LOCATIONS). */
function sync(fmtDate) {
  for (let i = LOCATIONS.length - 1; i >= 0; i--) if (LOCATIONS[i].sourced) LOCATIONS.splice(i, 1);
  // Only list a published location while it is still ready to book (OC-204/207). Staff and demo
  // mode hold every table, so the rules are checked here; live visitors read the public views,
  // which already leave out anything that stopped being ready.
  const ready = (l) => !DB.isStaff() || !window.SOURCING || Object.values(SOURCING.readiness(l)).every(Boolean);
  DB.all("locations", (l) => l.stage === "published" && !l.duplicate_of && ready(l)).forEach((l) => LOCATIONS.push(toListing(l, fmtDate)));
}
return { sync, BASIS_NOTE };
})();

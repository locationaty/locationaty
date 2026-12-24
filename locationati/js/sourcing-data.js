/* Location sourcing: fixed lists and the demo rows used when there is no database.
   Table shapes match supabase/sourcing.sql exactly (one object per row). */

const SRC_STAGES = [
  ["discovered", "Discovered"], ["deduplicated", "Deduplicated"], ["reviewed", "Reviewed"], ["contacted", "Contacted"],
  ["interested", "Interested"], ["negotiation", "Negotiation"], ["contracted", "Contracted"], ["data_complete", "Photos & data complete"],
  ["published", "Published"], ["inactive", "Inactive"], ["declined", "Declined"]
];
const SRC_GROUPS = { commercial: "Commercial", institution: "Institutions & venues", outdoor: "Outdoor & public", additional: "Homes, studios & industrial" };
const SRC_BASIS = { unverified: "Unverified", supplier_reported: "Supplier reported", measured_on_site: "Measured on site" };
const SRC_ORIGINS = { source: "From source (internal only)", owner: "From owner", one_click: "One Click photographer" };

const SRC_CATEGORIES = [
  ["office", "Office / corporate space", "commercial"], ["restaurant", "Restaurant", "commercial"], ["cafe", "Café", "commercial"],
  ["hotel", "Hotel", "commercial"], ["retail", "Retail store", "commercial"], ["fashion", "Fashion shop", "commercial"],
  ["toy_store", "Toy store", "commercial"], ["grocery", "Grocery", "commercial"], ["supermarket", "Supermarket", "commercial"],
  ["mall", "Shopping centre", "commercial"], ["showroom", "Showroom", "commercial"], ["clinic", "Clinic", "commercial"],
  ["hospital", "Hospital", "commercial"],
  ["theater", "Theatre", "institution"], ["school", "School", "institution"], ["university", "University", "institution"],
  ["event_hall", "Event hall", "institution"], ["sports", "Sports facility", "institution"], ["venue", "Other controlled-access venue", "institution"],
  ["park", "Park / garden", "outdoor"], ["promenade", "Promenade", "outdoor"], ["landscape", "Natural landscape", "outdoor"],
  ["desert", "Desert", "outdoor"], ["farm", "Farm", "outdoor"], ["street", "Scenic street / city area", "outdoor"],
  ["villa", "Villa", "additional"], ["apartment", "Apartment", "additional"], ["rooftop", "Rooftop", "additional"],
  ["studio", "Studio", "additional"], ["warehouse", "Warehouse", "additional"], ["factory", "Factory", "additional"],
  ["workshop", "Workshop", "additional"], ["parking", "Parking structure", "additional"], ["compound", "Compound", "additional"],
  ["heritage", "Heritage site", "additional"], ["industrial", "Industrial / construction site", "additional"]
].map(([code, name, grp]) => ({ code, name, grp }));

const SRC_SEED = (() => {
  const at = (d, h = "10:00") => `${d}T${h}:00Z`;
  const loc = (o) => ({
    city: "Riyadh", neighborhood: null, address: null, private_address: false, lat: null, lng: null, pin_verified: false,
    description: null, access_rules: null, filming_suitability: null, availability: null, parking_spaces: null, power: null, ac: null,
    toilets: null, noise: null, loading_access: null, owner_ask: null, cost_limit: null, supplier_cost: null, sell_price: null,
    consent: "none", contract_signed_on: null, usage_rights: null, last_verified_on: null, stage: "discovered", assigned_to: null,
    next_action: null, next_action_due: null, duplicate_of: null, internal_notes: null, created_at: at("2026-10-20"), updated_at: at("2026-10-20"), ...o
  });
  const locations = [
    loc({ id: "LOC-5001", name: "Al Rawdah Courtyard Café", category_code: "cafe", neighborhood: "Al Rawdah", address: "Khalid Bin Al Walid Rd, Al Rawdah",
      lat: 24.733112, lng: 46.770418, pin_verified: true, description: "Two-level café around an open courtyard: palm trees, warm brick, brass lamps. Big windows on the street side.",
      access_rules: "Closed to customers 07:00–11:00 and all day Friday for shoots. Max 25 crew inside.", filming_suitability: "Lifestyle commercials, dialogue scenes, food content.",
      availability: "Mornings Sat–Thu, all day Friday", parking_spaces: 8, power: "3-phase, 63A, 6 circuits", ac: "Central, can switch off for sound", toilets: 2,
      noise: "Quiet before 11:00, road noise on street side", loading_access: "Rear service door 1.4 m, kerbside loading", owner_ask: 5000, cost_limit: 4500,
      supplier_cost: 4200, sell_price: 6200, consent: "granted", contract_signed_on: "2026-10-28", usage_rights: "Filming and stills for commercial use. No brand signage shown without approval.",
      last_verified_on: "2026-10-30", stage: "published", assigned_to: "ST-noura", next_action: "Re-verify photos before 30 Apr 2027", next_action_due: "2027-04-30",
      internal_notes: "Owner prefers WhatsApp. Manager Fahad on site daily." }),
    loc({ id: "LOC-5002", name: "Industrial Warehouse 9, Al Sulay", category_code: "warehouse", neighborhood: "Al Sulay", address: "2nd Industrial City, Gate 3",
      lat: 24.575640, lng: 46.865210, pin_verified: true, description: "Empty 1,200 m² steel-frame warehouse, 9 m clear height, roller doors at both ends.",
      access_rules: "Security guard 24 h. Vehicles inside allowed.", parking_spaces: 30, power: "3-phase, 200A", ac: "None — bring cooling", toilets: 2, loading_access: "Two roller doors 5 × 6 m",
      owner_ask: 9000, cost_limit: 7000, consent: "requested", last_verified_on: "2026-10-22", stage: "negotiation", assigned_to: "ST-majed",
      next_action: "Counter-offer at SAR 6,500 / day", next_action_due: "2026-11-03", internal_notes: "Owner asked 9,000. Comparable warehouses go for 6–7k." }),
    loc({ id: "LOC-5003", name: "Rooftop, King Fahd Rd tower", category_code: "rooftop", neighborhood: "Al Olaya", lat: 24.711950, lng: 46.674310, pin_verified: false,
      description: "Open rooftop facing Kingdom Centre, glass balustrade, good for skyline and night shots.", stage: "contacted", assigned_to: "ST-noura",
      next_action: "Wait for building manager reply", next_action_due: "2026-11-05", created_at: at("2026-10-26") }),
    loc({ id: "LOC-5004", name: "Heritage mud house, Diriyah outskirts", category_code: "heritage", neighborhood: "Al Uyaynah road",
      description: "Restored mud-brick house with palm-trunk ceilings. Seen in an Instagram post; no address or pin yet.", stage: "reviewed", assigned_to: "ST-lina",
      next_action: "Find the pin, then identify the owner", next_action_due: "2026-11-04", created_at: at("2026-10-29") }),
    loc({ id: "LOC-5005", name: "Corner baqala, Al Malaz", category_code: "grocery", neighborhood: "Al Malaz", address: "Salah Al Din St, Al Malaz",
      lat: 24.664820, lng: 46.731905, description: "Old-style grocery with full shelves and a hand-painted sign.", stage: "discovered", created_at: at("2026-11-02") }),
    loc({ id: "LOC-5006", name: "Baqala Al Malaz", category_code: "grocery", neighborhood: "Al Malaz", lat: 24.664950, lng: 46.731770,
      stage: "discovered", created_at: at("2026-11-03", "08:10") }),
    loc({ id: "LOC-5007", name: "Al Narjis family villa", category_code: "villa", neighborhood: "Al Narjis", private_address: true, lat: 24.858400, lng: 46.651900, pin_verified: true,
      description: "Modern white villa, double-height majlis, pool and garden.", access_rules: "Family away on weekdays. No shoes indoors on carpets.",
      parking_spaces: 6, power: "3-phase, 4 circuits", ac: "Split units", toilets: 4, owner_ask: 6000, cost_limit: 6000, supplier_cost: 5500, sell_price: 7900,
      consent: "granted", contract_signed_on: "2026-11-01", usage_rights: "Filming allowed; no exterior shots showing the house number.", last_verified_on: "2026-11-02",
      stage: "contracted", assigned_to: "ST-abdullah", next_action: "Book One Click photographer", next_action_due: "2026-11-06" }),
    loc({ id: "LOC-5008", name: "Private school gym, Al Yasmin", category_code: "school", neighborhood: "Al Yasmin", stage: "declined", assigned_to: "ST-lina",
      next_action: null, internal_notes: "Ministry permission needed for every shoot. Declined by principal 28 Oct.", created_at: at("2026-10-15") })
  ];
  const sources = [
    { id: "SRC-manual", name: "Entered by staff", kind: "manual", url: null, access_basis: "manual", enabled: true, throttle_per_min: 30, refresh_days: null, last_run_at: null, last_error: null, notes: "Locations a team member adds by hand." },
    { id: "SRC-owner-form", name: "Owner sign-up form", kind: "website", url: null, access_basis: "manual", enabled: true, throttle_per_min: 30, refresh_days: null, last_run_at: null, last_error: null, notes: "Owners who list their property on the website." },
    { id: "SRC-google-places", name: "Google Places API", kind: "api", url: "https://developers.google.com/maps/documentation/places/web-service", access_basis: "official_api", enabled: true, throttle_per_min: 30, refresh_days: 30, last_run_at: at("2026-11-02", "21:00"), last_error: null, notes: "scraper/scrape_places.py → venues.csv → Import. Google photos are for internal scouting only." },
    { id: "SRC-instagram", name: "Instagram (manual review)", kind: "social", url: "https://www.instagram.com", access_basis: "needs_review", enabled: true, throttle_per_min: 10, refresh_days: null, last_run_at: null, last_error: null, notes: "Staff save posts by hand. No automated collection until permission is reviewed." }
  ];
  const location_sources = [
    { id: "LS-1", location_id: "LOC-5001", source_id: "SRC-google-places", external_ref: "ChIJdemoRawdahCafe", url: "https://maps.google.com/?cid=1", found_at: at("2026-10-20") },
    { id: "LS-2", location_id: "LOC-5002", source_id: "SRC-manual", external_ref: null, url: null, found_at: at("2026-10-18") },
    { id: "LS-3", location_id: "LOC-5003", source_id: "SRC-google-places", external_ref: "ChIJdemoKFRtower", url: "https://maps.google.com/?cid=3", found_at: at("2026-10-26") },
    { id: "LS-4", location_id: "LOC-5004", source_id: "SRC-instagram", external_ref: null, url: "https://www.instagram.com/p/demo-mudhouse/", found_at: at("2026-10-29") },
    { id: "LS-5", location_id: "LOC-5005", source_id: "SRC-google-places", external_ref: "ChIJdemoMalazBaqala", url: "https://maps.google.com/?cid=5", found_at: at("2026-11-02") },
    { id: "LS-6", location_id: "LOC-5006", source_id: "SRC-manual", external_ref: null, url: null, found_at: at("2026-11-03", "08:10") },
    { id: "LS-7", location_id: "LOC-5007", source_id: "SRC-owner-form", external_ref: null, url: null, found_at: at("2026-10-24") },
    { id: "LS-8", location_id: "LOC-5008", source_id: "SRC-manual", external_ref: null, url: null, found_at: at("2026-10-15") }
  ];
  const contacts = [
    { id: "CT-1", name: "Abu Fahad (owner)", phone: "+966 50 000 0101", email: null, preferred_lang: "ar", created_at: at("2026-10-21") },
    { id: "CT-2", name: "Fahad (café manager)", phone: "+966 50 000 0102", email: null, preferred_lang: "ar", created_at: at("2026-10-21") },
    { id: "CT-3", name: "Saleh Al-Qahtani", phone: "+966 55 000 0201", email: "leasing@example.sa", preferred_lang: "ar", created_at: at("2026-10-19") },
    { id: "CT-4", name: "Building management office", phone: "+966 11 000 0301", email: "fm@example.sa", preferred_lang: "en", created_at: at("2026-10-26") },
    { id: "CT-5", name: "Umm Khalid", phone: "+966 54 000 0701", email: null, preferred_lang: "ar", created_at: at("2026-10-24") }
  ];
  const location_contacts = [
    { id: "LC-1", location_id: "LOC-5001", contact_id: "CT-1", role: "owner", authority: "verified", decision_maker: true },
    { id: "LC-2", location_id: "LOC-5001", contact_id: "CT-2", role: "manager", authority: "claimed", decision_maker: false },
    { id: "LC-3", location_id: "LOC-5002", contact_id: "CT-3", role: "owner", authority: "verified", decision_maker: true },
    { id: "LC-4", location_id: "LOC-5003", contact_id: "CT-4", role: "manager", authority: "unknown", decision_maker: false },
    { id: "LC-5", location_id: "LOC-5007", contact_id: "CT-5", role: "owner", authority: "verified", decision_maker: true }
  ];
  const ph = (id, loc, url, origin, approved, sort, caption) => ({ id, location_id: loc, url, origin, approved, sort, caption, created_at: at("2026-10-30") });
  const location_photos = [
    ph("LP-1", "LOC-5001", "photo-1517574394752-94986fc2c084", "one_click", true, 0, "Courtyard from the upper floor"),
    ph("LP-2", "LOC-5001", "photo-1600489000022-c2086d79f9d4", "one_click", true, 1, "Window seating, street side"),
    ph("LP-3", "LOC-5001", "photo-1611416457332-946853cc75d6", "one_click", true, 2, "Counter and brass lamps"),
    ph("LP-4", "LOC-5001", "photo-1621293954908-907159247fc8", "owner", true, 3, "Upper floor lounge"),
    ph("LP-5", "LOC-5002", "photo-1553525514-8ef6f052f52b", "owner", false, 0, "Main hall from the north door"),
    ph("LP-6", "LOC-5003", "photo-1652047567284-66229598070d", "source", false, 0, "Google Maps photo (scouting only)"),
    ph("LP-7", "LOC-5007", "photo-1613977257365-aaae5a9817ff", "owner", false, 0, "Front garden"),
    ph("LP-8", "LOC-5007", "photo-1600489000022-c2086d79f9d4", "owner", false, 1, "Majlis")
  ];
  const location_spaces = [
    { id: "SP-1", location_id: "LOC-5001", name: "Courtyard", length_m: 14, width_m: 9, height_m: null, basis: "measured_on_site", features: "Open sky, palm trees", sort: 0 },
    { id: "SP-2", location_id: "LOC-5001", name: "Ground-floor café", length_m: 11.5, width_m: 7.2, height_m: 3.6, basis: "measured_on_site", features: "Floor-to-ceiling windows, south facing", sort: 1 },
    { id: "SP-3", location_id: "LOC-5002", name: "Main hall", length_m: 40, width_m: 30, height_m: 9, basis: "supplier_reported", features: "Roller doors both ends", sort: 0 },
    { id: "SP-4", location_id: "LOC-5007", name: "Majlis", length_m: 9, width_m: 6, height_m: 6, basis: "unverified", features: "Double height", sort: 0 }
  ];
  const pin_tasks = [
    { id: "PT-1", location_id: "LOC-5004", clues: "Instagram caption: 'old house near Uyaynah, 20 min from Diriyah'. Palm grove on the left, water tower behind. Post geotag: Al Uyaynah.", suggested_lat: null, suggested_lng: null, status: "open", resolved_by: null, created_at: at("2026-10-29"), resolved_at: null }
  ];
  const ev = (id, loc, d, staff, kind, detail) => ({ id, location_id: loc, at: at(d), staff_id: staff, kind, detail });
  const location_events = [
    ev("EV-1", "LOC-5001", "2026-10-20", null, "import", "Imported from Google Places API"),
    ev("EV-2", "LOC-5001", "2026-10-21", "ST-noura", "stage", "Discovered → Contacted"),
    ev("EV-3", "LOC-5001", "2026-10-28", "ST-noura", "stage", "Negotiation → Contracted"),
    ev("EV-4", "LOC-5001", "2026-10-31", "ST-abdullah", "stage", "Photos & data complete → Published"),
    ev("EV-5", "LOC-5002", "2026-10-18", "ST-majed", "created", "Added by hand"),
    ev("EV-6", "LOC-5002", "2026-10-27", "ST-majed", "stage", "Interested → Negotiation"),
    ev("EV-7", "LOC-5004", "2026-10-29", "ST-lina", "pin", "Pin research task opened")
  ];
  return demoDates({ locations, sources, location_sources, contacts, location_contacts, location_photos, location_spaces, pin_tasks, location_events });
})();

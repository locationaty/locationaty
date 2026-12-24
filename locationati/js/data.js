/* Sample rows were written around 3 Nov 2026. demoDates() moves every date in them by the same number of
   days, so "today", overdue follow-ups and upcoming shoots always read correctly. LOC_TODAY is today in Riyadh. */
const DEMO_DAY = "2026-11-03";
const LOC_TODAY = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const demoDates = (() => {
  const shift = Math.round((Date.parse(LOC_TODAY) - Date.parse(DEMO_DAY)) / 864e5);
  const MON = { Oct: 9, Nov: 10 };
  const move = (t) => new Date(t + shift * 864e5);
  const one = (s) => s
    .replace(/\b2026-\d{2}-\d{2}/g, (d) => move(Date.parse(d)).toISOString().slice(0, 10))
    .replace(/\b((?:Sun|Mon|Tue|Wed|Thu|Fri|Sat) )?(\d{1,2})( (?:Oct|Nov))?–(\d{1,2}) (Oct|Nov)\b|\b((?:Sun|Mon|Tue|Wed|Thu|Fri|Sat) )?(\d{1,2}) (Oct|Nov)\b/g, (m, w1, a, m1, b, m2, w2, d, mo) => {
      const f = (day, month, week) => move(Date.UTC(2026, MON[month], +day)).toLocaleDateString("en-GB", { ...(week ? { weekday: "short" } : {}), day: "numeric", month: "short", timeZone: "UTC" }).replace(",", "");
      return d ? f(d, mo, w2) : `${f(a, (m1 || " " + m2).trim(), w1)} – ${f(b, m2)}`;
    });
  const walk = (x) => typeof x === "string" ? one(x) : Array.isArray(x) ? x.map(walk) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)])) : x;
  return walk;
})();

/* Demo inventory for the MVP prototype.
   Every listing, company and person here is fictional. Photos are Unsplash
   stock used as stand-ins until rights-cleared location photography exists. */

/* Photos are bundled in img/ (Unsplash licence) so they load on hosts that block outside images.
   Each one comes in three WebP widths (img/400, img/800, img/1200; made by tools/images.py).
   IMG(id, width) picks the smallest that is sharp at that width on this screen, so a card
   thumbnail downloads ~20 KB instead of the full photo. */
const IMG_W = [400, 800, 1200];
const IMG = (id, w = 800) => {
  if (/^(data:|blob:|https?:)/.test(id)) return id;
  const need = w * Math.min(2, (typeof devicePixelRatio === "number" && devicePixelRatio) || 1);
  return `img/${IMG_W.find((x) => x >= need) || 1200}/${id}.webp`;
};

const LOCATIONS = [
  {
    id: "LOC-0142", name: "Al Malqa Retro House", area: "Al Malqa", zone: "North",
    category: "Villa", kind: "residential", privateAddress: true,
    blurb: "Late-80s family villa kept almost untouched: patterned tiles, saturated wall colours, a sunken living room and original kitchen cabinets. Works for period drama, family commercials and music videos.",
    tags: ["retro", "colourful walls", "80s", "family home", "period", "wide living room", "tiles"],
    images: ["photo-1632119580908-ae947d4c7691", "photo-1618221381711-42ca8ab6e908", "photo-1583076748543-20c31900e65b", "photo-1622763846204-5d0bf5031e06", "photo-1598737652403-6e0ee5bf5cf2"],
    captions: ["Living room, looking south", "Family lounge, orange sofa set", "Practical CRT TV (working)", "Guest majlis, blue upholstery", "Exterior, street side"],
    pricing: { mode: "from", day: 6500, half: 4200, overtimeHr: 650, deposit: 5000, minHours: 6 },
    crewMax: 25, parking: 6, setting: "Indoor + garden", power: "3-phase, 4 circuits, 60A main", noise: "Quiet residential street; school 400 m (7:00–13:30)",
    restrooms: 3, makeup: "Upstairs bedroom, 4×4 m", holding: "Garden tent area, ~40 m²", access: "Ground floor, 2 steps at entrance", daylight: "Living room faces south", ac: "Split units, can be switched off for sound",
    rooms: [
      { name: "Sunken living room", l: 8.4, w: 6.1, h: 3.2, doors: "Double door 1.6 m" },
      { name: "Family lounge", l: 6.0, w: 4.8, h: 3.0, doors: "0.9 m" },
      { name: "Kitchen (original)", l: 4.5, w: 3.6, h: 2.9, doors: "0.9 m" },
      { name: "Guest majlis", l: 7.2, w: 5.0, h: 3.2, doors: "Double door 1.4 m" },
      { name: "Garden", l: 14.0, w: 9.0, h: null, doors: "Side gate 2.4 m" }
    ],
    rules: {
      allowed: ["Night shoots until 23:00", "Food on set", "Moving furniture (reset map required)"],
      onRequest: ["Repainting (restored at production cost)", "Children on set", "Smoke / haze"],
      notAllowed: ["Drones over neighbouring plots", "Animals indoors", "Wet work"]
    },
    badges: [
      { code: "VERIFIED", evidence: "Field visit and measurements, 14 Oct 2026" },
      { code: "NEVER_FILMED", evidence: "No known commercial booking through LOCATIONATY; owner-declared" },
      { code: "360", evidence: "360 capture, 14 Oct 2026" }
    ],
    verified: "2026-10-14", map: { x: 420, y: 150 }, filmedCount: 0, cancellation: "Free cancellation up to 72 h before the shoot day; 50% after."
  },
  {
    id: "LOC-0157", name: "Corner Grocery, Al Olaya", area: "Al Olaya", zone: "Central",
    category: "Grocery", kind: "commercial", privateAddress: false,
    blurb: "Working neighbourhood baqala with full shelves, a hand-painted sign and a deep street frontage. Available before 9:00 and after 22:00, or full day on Fridays.",
    tags: ["old-style grocery", "baqala", "shop", "street frontage", "shelves", "retail"],
    images: ["photo-1606824722920-4c652a70f348", "photo-1695721157873-0c87f59a8ea1", "photo-1681276145283-dc19e0ffb8d1"],
    captions: ["Main aisle", "Rear shelving (can be emptied)", "Street frontage"],
    pricing: { mode: "from", day: 3800, half: 2400, overtimeHr: 400, deposit: 2000, minHours: 4 },
    crewMax: 12, parking: 3, setting: "Indoor + street", power: "Single-phase, 2 circuits — generator advised", noise: "Busy road at frontage; quiet inside after 22:00",
    restrooms: 1, makeup: "Not on site — van recommended", holding: "Pavement only", access: "Street level", daylight: "Frontage faces west", ac: "Ceiling cassette, noisy",
    rooms: [
      { name: "Shop floor", l: 9.0, w: 4.2, h: 3.4, doors: "Glass door 1.2 m" },
      { name: "Store room", l: 3.0, w: 2.5, h: 3.0, doors: "0.8 m" }
    ],
    rules: {
      allowed: ["Shooting with real stock", "Night shoots (after 22:00)"],
      onRequest: ["Brand covers on shelves", "Closing the shop during hours"],
      notAllowed: ["Smoke / haze", "Removing refrigerated stock"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 2 Oct 2026" }, { code: "SCOUT_READY", evidence: "Owner confirms scouts with 24 h notice" }],
    verified: "2026-10-02", map: { x: 470, y: 360 }, filmedCount: 2, cancellation: "Free cancellation up to 48 h before."
  },
  {
    id: "LOC-0163", name: "Clinic Corridor, Al Sulimaniyah", area: "Al Sulimaniyah", zone: "Central",
    category: "Hospital / clinic", kind: "commercial", privateAddress: false,
    blurb: "Decommissioned floor of a private clinic. Long corridor with practical overhead lighting, two patient rooms and a reception desk. Medical props on site.",
    tags: ["hospital corridor", "medical props", "clinic", "corridor", "ward", "reception", "white"],
    images: ["photo-1629410484397-a4dcd74088a0", "photo-1530299297082-0846efbd2cdd", "photo-1628372095387-017d1099fc19", "photo-1611587266391-2e1605329537"],
    captions: ["Main corridor, 32 m", "Side corridor", "Patient room A", "Patient room B with bed"],
    pricing: { mode: "from", day: 7800, half: 5200, overtimeHr: 800, deposit: 6000, minHours: 8 },
    crewMax: 35, parking: 12, setting: "Indoor", power: "3-phase, 8 circuits, house tie-in available", noise: "Quiet floor; lift noise at east end",
    restrooms: 4, makeup: "Consultation room, 5×4 m", holding: "Waiting area, ~80 m²", access: "Goods lift 1.4 × 2.2 m", daylight: "Corridor has no windows", ac: "Central, controllable per zone",
    rooms: [
      { name: "Main corridor", l: 32.0, w: 2.8, h: 2.9, doors: "Fire doors 1.8 m" },
      { name: "Patient room A", l: 5.2, w: 4.0, h: 2.9, doors: "1.2 m" },
      { name: "Patient room B", l: 5.2, w: 4.0, h: 2.9, doors: "1.2 m" },
      { name: "Reception", l: 9.5, w: 7.0, h: 3.4, doors: "Glass double 2.0 m" }
    ],
    rules: {
      allowed: ["Night shoots", "Medical props on site", "Haze (detectors isolated by building staff)"],
      onRequest: ["Fake blood / SFX", "Signage changes"],
      notAllowed: ["Real medical gas", "Open flame"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit and measurements, 21 Sep 2026" }, { code: "360", evidence: "360 capture, 21 Sep 2026" }, { code: "RECENTLY_USED", evidence: "Booked through LOCATIONATY, Oct 2026" }],
    verified: "2026-09-21", map: { x: 520, y: 330 }, filmedCount: 4, cancellation: "Free cancellation up to 5 days before."
  },
  {
    id: "LOC-0171", name: "Warehouse 4, Al Sulay", area: "Al Sulay", zone: "South",
    category: "Warehouse", kind: "commercial", privateAddress: false,
    blurb: "Clear-span steel warehouse with racking along one side and an empty 900 m² floor. Truck access through a 5 m roller door. Good for car commercials and big set builds.",
    tags: ["warehouse", "industrial", "large space", "set build", "racking", "truck access", "high ceiling"],
    images: ["photo-1644079446600-219068676743", "photo-1652047567284-66229598070d", "photo-1546102741-936b7dcc25af"],
    captions: ["Racking aisle", "Roof structure, 9.5 m to truss", "Pendant practicals (office mezzanine)"],
    pricing: { mode: "from", day: 9500, half: 6000, overtimeHr: 900, deposit: 8000, minHours: 8 },
    crewMax: 80, parking: 30, setting: "Indoor + yard", power: "3-phase, 400A board on site", noise: "Industrial area, trucks on access road daytime",
    restrooms: 4, makeup: "Office mezzanine, 60 m²", holding: "Yard, ~1,200 m²", access: "Roller door 5.0 × 5.5 m, ground level", daylight: "Skylights can be blacked out (extra)", ac: "None on floor — cooling units on request",
    rooms: [
      { name: "Main floor", l: 45.0, w: 20.0, h: 9.5, doors: "Roller door 5.0 m" },
      { name: "Racking aisle", l: 45.0, w: 4.0, h: 8.0, doors: "—" },
      { name: "Office mezzanine", l: 12.0, w: 6.0, h: 2.8, doors: "Stairs only" }
    ],
    rules: {
      allowed: ["Vehicles inside", "Set builds", "Night shoots", "Smoke / haze", "Drones indoors"],
      onRequest: ["Pyrotechnics (civil defence permit)", "Floor painting"],
      notAllowed: ["Moving racking"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 9 Oct 2026" }, { code: "INSTANT_REQUEST", evidence: "Owner pre-approved standard terms" }],
    verified: "2026-10-09", map: { x: 560, y: 560 }, filmedCount: 6, cancellation: "Free cancellation up to 7 days before."
  },
  {
    id: "LOC-0178", name: "Rooftop, King Fahd Road", area: "Al Olaya", zone: "Central",
    category: "Rooftop", kind: "commercial", privateAddress: false,
    blurb: "Roof terrace on a 22-storey office tower with an open view of the Kingdom Centre and the King Fahd Road traffic line. Best after sunset.",
    tags: ["rooftop", "night shoots", "skyline", "city view", "Riyadh night"],
    images: ["photo-1611416457332-946853cc75d6", "photo-1603793510575-a8cf24361baa", "photo-1506795213373-430e921fe2ed"],
    captions: ["North view after sunset", "Looking down on King Fahd Rd", "Kingdom Centre at dusk"],
    pricing: { mode: "request" , day: null, half: null, overtimeHr: null, deposit: 10000, minHours: 5 },
    crewMax: 20, parking: 8, setting: "Outdoor", power: "Single-phase roof sockets; generator via goods lift", noise: "Wind above 25 km/h; HVAC hum near plant room",
    restrooms: 2, makeup: "Floor 21 meeting room", holding: "Floor 21", access: "Goods lift to 21, stairs to roof", daylight: "Open 360°", ac: "—",
    rooms: [
      { name: "Roof deck", l: 28.0, w: 16.0, h: null, doors: "Stair door 1.0 m" },
      { name: "Floor 21 holding", l: 10.0, w: 8.0, h: 2.8, doors: "1.0 m" }
    ],
    rules: {
      allowed: ["Night shoots", "Small cranes / jibs under 150 kg"],
      onRequest: ["Drones (GACA permit + building approval)", "Shoots before 18:00 on weekdays"],
      notAllowed: ["Smoke / haze", "Fire effects", "Shooting into neighbouring offices"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 27 Sep 2026" }, { code: "PREMIUM", evidence: "Editorial selection" }],
    verified: "2026-09-27", map: { x: 455, y: 300 }, filmedCount: 3, cancellation: "Building management terms apply; shared on quote."
  },
  {
    id: "LOC-0185", name: "Show Kitchen, Hittin", area: "Hittin", zone: "North",
    category: "Villa", kind: "residential", privateAddress: true,
    blurb: "Newly finished villa with a large kitchen island, matte cabinetry and good north light. Owner keeps it staged for food and appliance commercials.",
    tags: ["commercial-ready kitchen", "modern kitchen", "island", "food", "appliance", "modern family home"],
    images: ["photo-1600489000022-c2086d79f9d4", "photo-1622372738946-62e02505feb3", "photo-1628797285815-453c1d0d21e3", "photo-1507089947368-19c1da9775ae"],
    captions: ["Kitchen, island view", "Kitchen, breakfast bar", "Dining end, wood island", "Pantry kitchen"],
    pricing: { mode: "from", day: 5500, half: 3600, overtimeHr: 550, deposit: 5000, minHours: 6 },
    crewMax: 18, parking: 5, setting: "Indoor", power: "3-phase, 6 circuits", noise: "Very quiet compound",
    restrooms: 4, makeup: "Guest suite, 5×4.5 m", holding: "Majlis, ~45 m²", access: "Ground floor, no steps", daylight: "Kitchen faces north (soft all day)", ac: "Central, can be switched off",
    rooms: [
      { name: "Main kitchen", l: 7.8, w: 5.6, h: 3.1, doors: "Open plan" },
      { name: "Dining", l: 6.0, w: 4.5, h: 3.1, doors: "Open plan" },
      { name: "Pantry kitchen", l: 4.0, w: 3.0, h: 2.8, doors: "0.9 m" }
    ],
    rules: {
      allowed: ["Cooking on set", "Food styling", "Moving furniture (reset map required)"],
      onRequest: ["Night shoots after 21:00", "Children on set"],
      notAllowed: ["Smoke / haze", "Repainting", "Animals"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit and measurements, 18 Oct 2026" }, { code: "NEW", evidence: "Published 22 Oct 2026" }],
    verified: "2026-10-18", map: { x: 270, y: 170 }, filmedCount: 1, cancellation: "Free cancellation up to 72 h before."
  },
  {
    id: "LOC-0190", name: "Arched Courtyard House, Al Hamra", area: "Al Hamra", zone: "East",
    category: "Heritage-style house", kind: "residential", privateAddress: true,
    blurb: "Andalusian-style family house built in the 1970s around a tiled, arched courtyard with a gallery on the upper floor. Strong for period drama, weddings and music videos.",
    tags: ["heritage", "period drama", "courtyard", "arches", "tiles", "traditional", "andalusian"],
    images: ["photo-1689958270296-0874646defbf", "photo-1672753147005-9f56f4548216", "photo-1517574394752-94986fc2c084", "photo-1552573033-b7bb437bf953"],
    captions: ["Courtyard and upper gallery", "Tiled doorway, ground floor", "Arcade, courtyard side", "Side entrance"],
    pricing: { mode: "from", day: 8500, half: 5500, overtimeHr: 850, deposit: 8000, minHours: 8 },
    crewMax: 22, parking: 4, setting: "Indoor + courtyard", power: "Single-phase only — generator required", noise: "Quiet residential street",
    restrooms: 2, makeup: "Annex room, 4×3 m", holding: "Rented tent outside walls", access: "3 steps to courtyard; tiled floors", daylight: "Courtyard open sky, direct sun 11:00–14:00; interiors dark", ac: "Portable only",
    rooms: [
      { name: "Courtyard", l: 11.0, w: 9.5, h: null, doors: "Main gate 1.8 m" },
      { name: "Sitting room", l: 6.5, w: 3.8, h: 3.6, doors: "0.8 m, low lintel 1.8 m" },
      { name: "Upper terrace", l: 9.0, w: 4.0, h: null, doors: "Narrow stair" }
    ],
    rules: {
      allowed: ["Period costume and props", "Natural light work"],
      onRequest: ["Night shoots until 23:00", "Haze (low density)"],
      notAllowed: ["Fixing anything to walls", "Vehicles in courtyard", "Food indoors"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 30 Sep 2026" }, { code: "NEVER_FILMED", evidence: "No known commercial booking through LOCATIONATY; owner-declared" }],
    verified: "2026-09-30", map: { x: 640, y: 330 }, filmedCount: 0, cancellation: "Free cancellation up to 7 days before."
  },
  {
    id: "LOC-0196", name: "Desert Road, Thumamah", area: "Al Thumamah", zone: "North-east",
    category: "Outdoor", kind: "outdoor", privateAddress: false,
    blurb: "Straight two-lane road through open desert, 6 km of usable length with a closed private section. Used for car commercials and travel sequences.",
    tags: ["desert road", "outdoor", "car commercial", "open landscape", "road"],
    images: ["photo-1508166587935-ceab275da5e8", "photo-1547235001-d703406d3f17", "photo-1505578399858-ce09b2f9485f"],
    captions: ["Closed section, looking north", "Dunes beside road", "Road at golden hour"],
    pricing: { mode: "from", day: 4500, half: 3000, overtimeHr: 450, deposit: 3000, minHours: 6 },
    crewMax: 60, parking: 40, setting: "Outdoor", power: "None — bring generators", noise: "Silent except wind",
    restrooms: 0, makeup: "Bring trailers", holding: "Unlimited hard shoulder", access: "Paved road, 4×4 not required", daylight: "Open; sunset ~17:20 in November", ac: "—",
    rooms: [{ name: "Closed road section", l: 6000, w: 9.0, h: null, doors: "Gate at south end" }],
    rules: {
      allowed: ["Vehicles at speed with traffic control", "Drones (GACA permit)", "Night shoots"],
      onRequest: ["Pyrotechnics", "Road markings changes"],
      notAllowed: ["Off-road driving on dunes"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 11 Oct 2026" }],
    verified: "2026-10-11", map: { x: 780, y: 110 }, filmedCount: 5, cancellation: "Free cancellation up to 48 h before."
  },
  {
    id: "LOC-0203", name: "Specialty Café, Al Nakheel", area: "Al Nakheel", zone: "North",
    category: "Café", kind: "commercial", privateAddress: false,
    blurb: "Specialty coffee shop with a curved terrazzo counter and warm wood. Owner closes for shoots on Sunday mornings; staff can stay on as background baristas.",
    tags: ["cafe", "coffee shop", "counter", "warm wood", "lifestyle"],
    images: ["photo-1567880905822-56f8e06fe630", "photo-1511081692775-05d0f180a065", "photo-1538333581680-29dd4752ddf2"],
    captions: ["Counter", "Seating, hanging bulbs", "Seating area, evening"],
    pricing: { mode: "from", day: 4800, half: 3000, overtimeHr: 500, deposit: 3000, minHours: 4 },
    crewMax: 15, parking: 6, setting: "Indoor", power: "3-phase, 3 circuits", noise: "Espresso machines can be off; road noise low",
    restrooms: 2, makeup: "Back office, 3×3 m", holding: "Outdoor terrace", access: "Street level, ramp", daylight: "Glass front faces east", ac: "Ducted, quiet",
    rooms: [{ name: "Café floor", l: 12.0, w: 7.5, h: 3.6, doors: "Glass 1.8 m" }, { name: "Terrace", l: 8.0, w: 4.0, h: null, doors: "—" }],
    rules: {
      allowed: ["Food and drink on set", "Staff as background (paid separately)"],
      onRequest: ["Changing menu boards", "Night shoots"],
      notAllowed: ["Smoke / haze", "Showing competitor brands"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 25 Oct 2026" }, { code: "NEW", evidence: "Published 28 Oct 2026" }],
    verified: "2026-10-25", map: { x: 350, y: 230 }, filmedCount: 0, cancellation: "Free cancellation up to 48 h before."
  },
  {
    id: "LOC-0209", name: "Barber Shop, Al Murabba", area: "Al Murabba", zone: "Central",
    category: "Salon / barber", kind: "commercial", privateAddress: false,
    blurb: "Long-running barber shop with exposed brick, two vintage chairs and mirrors on both walls. Small footprint — plan for a compact crew.",
    tags: ["barber", "salon", "brick", "vintage", "small space", "mirrors"],
    images: ["photo-1585747860715-2ba37e788b70", "photo-1621645582931-d1d3e6564943", "photo-1503951914875-452162b0f3f1"],
    captions: ["Chair one, brick wall", "Chair two", "In use (reference only)"],
    pricing: { mode: "from", day: 2800, half: 1800, overtimeHr: 300, deposit: 1500, minHours: 4 },
    crewMax: 8, parking: 2, setting: "Indoor", power: "Single-phase, 2 circuits", noise: "Street noise moderate",
    restrooms: 1, makeup: "Not on site", holding: "Neighbouring café (by arrangement)", access: "One step", daylight: "Shopfront faces north", ac: "Split unit",
    rooms: [{ name: "Shop floor", l: 6.5, w: 3.4, h: 3.0, doors: "0.9 m" }],
    rules: {
      allowed: ["Real haircuts on camera", "Night shoots until midnight"],
      onRequest: ["Removing mirrors"],
      notAllowed: ["Smoke / haze"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 5 Oct 2026" }],
    verified: "2026-10-05", map: { x: 500, y: 410 }, filmedCount: 1, cancellation: "Free cancellation up to 48 h before."
  },
  {
    id: "LOC-0214", name: "Open-plan Office, Al Aqiq", area: "Al Aqiq", zone: "North",
    category: "Office", kind: "commercial", privateAddress: false,
    blurb: "Vacant fitted office floor: 60 desks, frosted meeting rooms and a boardroom with a 6 m table. Weekends available at short notice.",
    tags: ["office", "corporate", "boardroom", "open plan", "meeting room"],
    images: ["photo-1577412647305-991150c7d163", "photo-1503423571797-2d2bb372094a", "photo-1571055931484-22dce9d6c510"],
    captions: ["Open plan, east side", "Boardroom", "Small meeting room"],
    pricing: { mode: "from", day: 5200, half: 3400, overtimeHr: 500, deposit: 4000, minHours: 6 },
    crewMax: 45, parking: 20, setting: "Indoor", power: "3-phase, 10 circuits", noise: "Quiet at weekends",
    restrooms: 6, makeup: "Meeting room 3, 5×4 m", holding: "Break-out area, ~120 m²", access: "Two passenger lifts, goods lift", daylight: "Floor-to-ceiling glass, east and south", ac: "Central, controllable",
    rooms: [{ name: "Open plan", l: 30.0, w: 18.0, h: 2.9, doors: "Glass double" }, { name: "Boardroom", l: 9.0, w: 5.5, h: 2.9, doors: "1.0 m" }],
    rules: {
      allowed: ["Night shoots", "Moving desks (reset map required)"],
      onRequest: ["Branding on screens / walls"],
      notAllowed: ["Smoke / haze (sprinkler system)"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 16 Oct 2026" }, { code: "INSTANT_REQUEST", evidence: "Owner pre-approved standard terms" }],
    verified: "2026-10-16", map: { x: 390, y: 240 }, filmedCount: 2, cancellation: "Free cancellation up to 72 h before."
  },
  {
    id: "LOC-0220", name: "Hotel Lobby, Al Wurud", area: "Al Wurud", zone: "Central",
    category: "Hotel", kind: "commercial", privateAddress: false,
    blurb: "Boutique hotel lobby with wood-slat walls, designer seating and a marble reception desk. Lobby can be closed 1:00–6:00; suites bookable separately.",
    tags: ["hotel", "lobby", "luxury", "reception", "marble"],
    images: ["photo-1621293954908-907159247fc8", "photo-1573052905904-34ad8c27f0cc", "photo-1660557989695-14fac79c086d"],
    captions: ["Lobby lounge", "Lobby seating", "Reception desk"],
    pricing: { mode: "request", day: null, half: null, overtimeHr: null, deposit: 10000, minHours: 5 },
    crewMax: 25, parking: 15, setting: "Indoor", power: "3-phase via hotel engineering", noise: "Guests present outside closure window",
    restrooms: 4, makeup: "Function room", holding: "Function room, ~90 m²", access: "Service entrance with goods lift", daylight: "Limited", ac: "Central",
    rooms: [{ name: "Lobby", l: 18.0, w: 12.0, h: 5.5, doors: "Revolving + side door 1.6 m" }, { name: "Reception", l: 8.0, w: 4.0, h: 5.5, doors: "Open" }],
    rules: {
      allowed: ["Night shoots in closure window"],
      onRequest: ["Daytime shoots with guests present", "Suites"],
      notAllowed: ["Smoke / haze", "Showing hotel branding without approval"]
    },
    badges: [{ code: "VERIFIED", evidence: "Field visit, 8 Oct 2026" }],
    verified: "2026-10-08", map: { x: 430, y: 270 }, filmedCount: 3, cancellation: "Hotel terms apply; shared on quote."
  }
];

const BADGES = {
  VERIFIED: "Verified",
  NEVER_FILMED: "Never filmed",
  "360": "360 ready",
  NEW: "New",
  SCOUT_READY: "Scout-ready",
  INSTANT_REQUEST: "Fast approval",
  PREMIUM: "Premium",
  RECENTLY_USED: "Recently used",
  EXCLUSIVE: "Exclusive"
};

const COLLECTIONS = [
  { slug: "night-shoots", title: "Riyadh night shoots", note: "Places that allow work after dark.", ids: ["LOC-0178", "LOC-0171", "LOC-0163", "LOC-0209", "LOC-0214"] },
  { slug: "untouched", title: "Never filmed", note: "No known commercial booking through LOCATIONATY.", ids: ["LOC-0142", "LOC-0190", "LOC-0203"] },
  { slug: "kitchens", title: "Commercial-ready kitchens & homes", note: "Food, appliance and family spots.", ids: ["LOC-0185", "LOC-0142", "LOC-0203"] },
  { slug: "period", title: "Period & heritage", note: "Pre-2000 interiors and traditional architecture.", ids: ["LOC-0190", "LOC-0142", "LOC-0157", "LOC-0209"] }
];


const OWNER_COST = { "LOC-0142": 4200, "LOC-0157": 2500, "LOC-0163": 5400, "LOC-0171": 6800, "LOC-0178": 9000, "LOC-0185": 3600, "LOC-0190": 5800, "LOC-0196": 2800, "LOC-0203": 3200, "LOC-0209": 1700, "LOC-0214": 3400, "LOC-0220": 11000 };

const STAFF = ["Abdullah", "Noura", "Majed", "Lina"];

const SEED_LEADS = demoDates([
  { ref: "LCN-2610-4817", created: "2026-10-27T10:12", stage: "Quote sent", type: "Quote", name: "Reem K.", company: "Sadu Productions", email: "reem@sadu.example", phone: "", production: "Commercial", dates: "2026-11-12 → 2026-11-13", crew: 30, locations: ["LOC-0163"], notes: "Pharma spot, two shoot days, night on day 2.", owner: "Noura", next: "Chase quote — expires 6 Nov", due: "2026-11-04" },
  { ref: "LCN-2610-5170", created: "2026-10-30T15:40", stage: "Scout scheduled", type: "Scout", name: "Faisal A.", company: "Wadi Films", email: "faisal@wadi.example", phone: "", production: "Series", dates: "2026-11-20 → 2026-11-28", crew: 24, locations: ["LOC-0142", "LOC-0190"], notes: "Period series, 1987 setting. Need house + heritage exterior.", owner: "Abdullah", next: "Scout Thu 5 Nov, 10:00 — LOC-0142 then LOC-0190", due: "2026-11-05" },
  { ref: "LCN-2611-0233", created: "2026-11-01T09:05", stage: "Qualified", type: "Brief", name: "Sara M.", company: "Northlight Agency", email: "sara@northlight.example", phone: "", production: "Brand campaign", dates: "Early Dec, flexible", crew: 15, locations: [], notes: "Coffee brand. Looking for 3 cafés with different moods.", owner: "Majed", next: "Send shortlist (LOC-0203 + 2 sourcing)", due: "2026-11-03" },
  { ref: "LCN-2611-0391", created: "2026-11-02T18:22", stage: "New", type: "Availability", name: "Omar H.", company: "Independent", email: "", phone: "+966 5x xxx xxxx", production: "Music video", dates: "2026-11-15", crew: 10, locations: ["LOC-0178"], notes: "Night, 4 hours.", owner: null, next: "Assign and reply", due: "2026-11-03" },
  { ref: "LCN-2610-3022", created: "2026-10-18T11:00", stage: "Won", type: "Quote", name: "Khalid S.", company: "Studio Najd", email: "k@najd.example", phone: "", production: "Commercial", dates: "2026-10-24", crew: 40, locations: ["LOC-0171"], notes: "", owner: "Lina", next: "Handover report due", due: "2026-10-26" },
  { ref: "LCN-2610-2980", created: "2026-10-15T13:30", stage: "Lost", type: "Quote", name: "Huda B.", company: "Frame 9", email: "huda@frame9.example", phone: "", production: "Film", dates: "2026-10-30", crew: 50, locations: ["LOC-0220"], notes: "", owner: "Noura", next: "Lost — budget", due: null }
]);

const SCHEDULE = demoDates([
  { on: "2026-11-03", day: "Tue 3 Nov", time: "14:00", what: "Scout", where: "LOC-0185 Show Kitchen, Hittin", who: "Majed + client (Northlight)" },
  { on: "2026-11-04", day: "Wed 4 Nov", time: "09:00", what: "Field capture", where: "LOC-0231 Al Narjis Villa", who: "Crew: Turki (360), Yousef (photo)" },
  { on: "2026-11-05", day: "Thu 5 Nov", time: "10:00", what: "Scout route", where: "LOC-0142 → LOC-0190", who: "Abdullah + Wadi Films" },
  { on: "2026-11-05", day: "Thu 5 Nov", time: "16:00", what: "Owner meeting", where: "LOC-0234 Car Workshop", who: "Lina (sourcing)" },
  { on: "2026-11-07", day: "Sat 7 Nov", time: "06:30", what: "Shoot day", where: "LOC-0196 Desert Road", who: "Location manager: Turki" }
]);

/* Ops-only data. In the real system none of this reaches the public API. */
const ARCHIVED_INVENTORY = [
  { id: "LOC-0119", name: "Wedding Hall, Al Rimal", area: "Al Rimal", category: "Event hall", status: "Archived", completeness: 88, verified: "2025-12-02", missing: ["Verification expired"] }
];

/* Listing drafts edited in the Ops listing wizard. Same shape the wizard saves. */
const SEED_DRAFTS = demoDates([
  {
    id: "LOC-0228", status: "In review", name: "School Classroom Block, Al Rawdah", area: "Al Rawdah", zone: "East", category: "School", privateAddress: false,
    blurb: "Private school wing closed for refurbishment until March. Six classrooms off one corridor, original chalkboards, and a small staff room. Available weekends and evenings.",
    tags: ["school", "classroom", "corridor", "chalkboard", "education"],
    photos: [
      { src: "photo-1580582932707-520aed937b7b", caption: "Classroom 2, from the back", room: "Classroom 2", rights: true },
      { src: "photo-1635424239131-32dc44986b56", caption: "Classroom 4, window side", room: "Classroom 4", rights: true },
      { src: "photo-1510531704581-5b2870972060", caption: "Classroom 1", room: "Classroom 1", rights: true },
      { src: "photo-1657534076033-093b5c6047df", caption: "Main corridor", room: "Corridor", rights: true },
      { src: "photo-1553525514-8ef6f052f52b", caption: "Corridor doors, east end", room: "Corridor", rights: true }
    ],
    rooms: [
      { name: "Classroom 2", l: 9.0, w: 7.2, h: 3.1, doors: "1.0 m" },
      { name: "Classroom 4", l: 9.0, w: 7.2, h: 3.1, doors: "1.0 m" },
      { name: "Corridor", l: 42.0, w: 3.0, h: 3.1, doors: "Fire doors 1.8 m" },
      { name: "Staff room", l: 6.0, w: 5.0, h: 2.9, doors: "0.9 m" }
    ],
    measuredOn: "2026-10-29",
    logistics: { setting: "Indoor", crewMax: 40, parking: 25, power: "3-phase, 6 circuits", access: "Ground floor, ramp at main entrance", restrooms: 8, makeup: "Staff room, 6×5 m", holding: "Classroom 6", noise: "Quiet at weekends; main road 150 m", daylight: "Classrooms face north", ac: "Split units, switch off for sound" },
    rules: { "Night shoots": "allowed", "Smoke / haze": "notAllowed", "Drones": "notAllowed", "Food on set": "allowed", "Children on set": "allowed", "Animals": "notAllowed", "Repainting": "onRequest", "Moving furniture": "allowed" },
    extraRules: { allowed: "", onRequest: "Writing on chalkboards", notAllowed: "School branding on camera" },
    pricing: { mode: "from", day: 5800, half: 3800, overtimeHr: 550, deposit: 5000, minHours: 6, ownerCost: 3900, cancellation: "Free cancellation up to 72 h before." },
    rights: { agreement: true, agreementDate: "2026-10-27", agreementFile: "LOC-0228_owner_agreement_signed.pdf", authority: true, mediaRelease: true, verifiedOn: "2026-10-29", neverFilmedDeclared: false, has360: false },
    history: [
      { at: "2026-10-26T11:20", who: "Lina", what: "Created draft from owner lead" },
      { at: "2026-10-29T16:05", who: "Turki", what: "Field capture uploaded: 5 photos, 4 rooms measured" },
      { at: "2026-10-30T09:40", who: "Lina", what: "Submitted for approval" }
    ]
  },
  {
    id: "LOC-0231", status: "Draft", name: "Al Narjis Villa (pool)", area: "Al Narjis", zone: "North", category: "Villa", privateAddress: true,
    blurb: "New-build villa with a long pool, outdoor majlis and a double-height living room. Owner lives abroad; house is empty and furnished.",
    tags: ["villa", "pool", "modern family home", "outdoor"],
    photos: [
      { src: "photo-1613977257365-aaae5a9817ff", caption: "Pool and rear facade", room: "Pool deck", rights: true },
      { src: "photo-1692736933760-8a8a9b8c1b6f", caption: "Pool seating", room: "Pool deck", rights: false }
    ],
    rooms: [], measuredOn: "",
    logistics: { setting: "Indoor + garden", crewMax: 30, parking: 8, power: "", access: "Ground floor, no steps", restrooms: 5, makeup: "", holding: "Outdoor majlis", noise: "Quiet compound", daylight: "", ac: "Central" },
    rules: { "Night shoots": "allowed", "Smoke / haze": "", "Drones": "onRequest", "Food on set": "allowed", "Children on set": "", "Animals": "", "Repainting": "notAllowed", "Moving furniture": "" },
    extraRules: { allowed: "", onRequest: "Swimming in the pool", notAllowed: "" },
    pricing: { mode: "from", day: 7000, half: 4500, overtimeHr: 700, deposit: 6000, minHours: 6, ownerCost: 6100, cancellation: "Free cancellation up to 72 h before." },
    rights: { agreement: false, agreementDate: "", agreementFile: "", authority: true, mediaRelease: false, verifiedOn: "", neverFilmedDeclared: true, has360: false },
    history: [
      { at: "2026-10-31T13:10", who: "Lina", what: "Created draft" },
      { at: "2026-11-01T10:02", who: "Lina", what: "Field capture booked: FT-0918, Wed 4 Nov" }
    ]
  },
  {
    id: "LOC-0234", status: "Draft", name: "Car Workshop, Al Sinaiyah", area: "Al Sinaiyah", zone: "South", category: "Workshop", privateAddress: false,
    blurb: "", tags: ["workshop", "garage"],
    photos: [{ src: "photo-1615906655593-ad0386982a0f", caption: "Owner's photo — bay 1", room: "", rights: false }],
    rooms: [], measuredOn: "",
    logistics: { setting: "Indoor + yard", crewMax: "", parking: "", power: "", access: "", restrooms: "", makeup: "", holding: "", noise: "", daylight: "", ac: "" },
    rules: {}, extraRules: { allowed: "", onRequest: "", notAllowed: "" },
    pricing: { mode: "request", day: "", half: "", overtimeHr: "", deposit: "", minHours: "", ownerCost: "", cancellation: "" },
    rights: { agreement: false, agreementDate: "", agreementFile: "", authority: false, mediaRelease: false, verifiedOn: "", neverFilmedDeclared: false, has360: false },
    history: [{ at: "2026-11-02T15:30", who: "Lina", what: "Created draft after owner meeting request" }]
  }
]);

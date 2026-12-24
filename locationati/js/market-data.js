/* Marketplace demo data: supplier categories, the fields each one fills in,
   demo supplier accounts and their listings. All companies, people and
   prices are fictional. */

const LIST = (s) => s.split("|");

/* Each category defines the form suppliers fill in. Field types:
   text, number, select, chips (multi-pick), textarea, toggle, url. */
const MARKET_CATS = {
  cameras: {
    label: "Cameras & gear", supplier: "Camera & equipment rental", noun: "item", nounPl: "items", accent: "#087d80",
    blurb: "Cinema cameras, lenses, lighting, grip, audio and drones from rental houses in Riyadh.",
    subtypes: LIST("Full camera package|Camera body|Lens / lens set|Lighting|Grip & support|Audio|Monitoring|Drone|Power & batteries"),
    units: LIST("day|week|item"),
    fields: [
      { k: "brand", label: "Brand", type: "text", ph: "e.g. ARRI", req: true },
      { k: "model", label: "Model", type: "text", ph: "e.g. Alexa Mini LF" },
      { k: "specs", label: "Key specs", type: "text", ph: "e.g. 4.5K large format, LPL mount, ProRes + ARRIRAW" },
      { k: "includes", label: "What's in the kit", type: "textarea", ph: "One item per line: batteries, media, cage, monitor…" },
      { k: "week", label: "Weekly rate (SAR)", type: "number", opt: true, hint: "Leave empty to quote on request" },
      { k: "deposit", label: "Deposit (SAR)", type: "number", opt: true },
      { k: "operator", label: "Operator / technician available", type: "toggle" },
      { k: "delivery", label: "Delivery", type: "select", options: LIST("Pickup only|Delivery in Riyadh|Delivery anywhere in KSA") },
      { k: "deliveryFee", label: "Delivery cost (SAR)", type: "number", opt: true, hint: "To the location and back. Leave empty if it's included or depends on distance" },
      { k: "insurance", label: "Client must show equipment insurance", type: "toggle" }
    ],
    facts: (f) => [f.brand && f.model ? `${f.brand} ${f.model}` : f.brand, f.specs, f.delivery]
  },
  production: {
    label: "Production services", supplier: "Production services", noun: "service", nounPl: "services", accent: "#8a5a00",
    blurb: "Catering trucks, tents, tables and chairs, generators, toilets and everything a unit base needs.",
    subtypes: LIST("Catering truck|Craft service / coffee|Tents & shade|Tables & chairs|Generator|Portable toilets|Air cooling|Walkie-talkies|Set construction|Security|Cleaning & waste|Other"),
    units: LIST("day|person|item|job"),
    fields: [
      { k: "capacity", label: "Size / capacity", type: "text", ph: "e.g. Serves 80 people · 10 × 20 m · 100 kVA", req: true },
      { k: "includes", label: "What's included", type: "textarea", ph: "Staff, setup, cleaning, fuel, transport…" },
      { k: "setup", label: "Setup time", type: "text", ph: "e.g. 2 hours on site", opt: true },
      { k: "lead", label: "Notice needed", type: "select", options: LIST("Same day|24 hours|48 hours|1 week") },
      { k: "areaServed", label: "Area served", type: "select", options: LIST("Riyadh only|Riyadh + 150 km|All of KSA") },
      { k: "week", label: "Weekly rate (SAR)", type: "number", opt: true, hint: "Leave empty to quote on request" },
      { k: "deliveryFee", label: "Transport cost (SAR)", type: "number", opt: true, hint: "To the location and back. Leave empty if it's included" },
      { k: "staff", label: "Comes with staff", type: "toggle" }
    ],
    facts: (f) => [f.capacity, f.lead ? `Notice: ${f.lead}` : "", f.areaServed]
  },
  casting: {
    label: "Casting & talent", supplier: "Casting agency", noun: "talent profile", nounPl: "talent", accent: "#7a3b6b", person: true,
    blurb: "Actors, models, kids and extras from casting agencies. Booked through the agency, with guardian consent for minors.",
    subtypes: LIST("Women|Men|Girls (8–17)|Boys (8–17)|Kids (0–7)|Seniors (60+)|Extras / crowd group"),
    minors: LIST("Girls (8–17)|Boys (8–17)|Kids (0–7)"),
    units: LIST("day|half day|hour"),
    titleLabel: "Name shown to clients", titleHint: "First name and initial only, e.g. Lama A. Children: first name only.",
    fields: [
      { k: "age", label: "Age", type: "number", req: true },
      { k: "playing", label: "Playing age", type: "text", ph: "e.g. 25–32" },
      { k: "look", label: "Look", type: "chips", options: LIST("Saudi|Gulf|Levantine|Egyptian|North African|South Asian|East Asian|Filipino|African|European|Mixed") },
      { k: "languages", label: "Languages", type: "chips", options: LIST("Arabic|English|French|Urdu|Hindi|Tagalog|Turkish") },
      { k: "dialects", label: "Arabic dialects", type: "chips", options: LIST("Najdi|Hejazi|Gulf|Egyptian|Levantine|Classical (Fusha)") },
      { k: "experience", label: "Experience", type: "select", options: LIST("New face|Featured extra|Commercial actor|Lead / series actor|Model") },
      { k: "skills", label: "Skills", type: "chips", options: LIST("Driving licence|Horse riding|Camel riding|Swimming|Football|Dancing|Martial arts|Singing|Instrument|Cooking|Voice-over") },
      { k: "body", label: "Physical profile", type: "figure" },
      { k: "headcount", label: "People in group", type: "number", opt: true, hint: "Extras / crowd groups only" },
      { k: "reel", label: "Showreel link", type: "url", opt: true, ph: "https://" },
      { k: "consent", label: "Talent has agreed to be listed on LOCATIONATY", type: "toggle", req: true },
      { k: "guardian", label: "Parent / guardian name", type: "text", minorOnly: true, req: true },
      { k: "guardianOk", label: "Guardian has signed the consent form", type: "toggle", minorOnly: true, req: true }
    ],
    facts: (f) => [f.headcount ? `${f.headcount} people` : f.age ? `Age ${f.age}` : "", f.playing ? `Plays ${f.playing}` : "", (f.body?.height || f.height) ? `${f.body?.height || f.height} cm` : "", f.body?.build || "", (f.look || []).slice(0, 2).join(" / ")]
  },
  crew: {
    label: "Freelance crew", supplier: "Freelance crew", noun: "crew profile", nounPl: "crew", accent: "#9a5b13", person: true,
    blurb: "Directors, DOPs, gaffers, sound, makeup and fixers who list themselves. Checked by LOCATIONATY before they go live.",
    subtypes: LIST("Director|DOP / Cinematographer|Camera operator|Focus puller / AC|Gaffer|Grip|Sound recordist|Makeup artist|Hair stylist|Wardrobe stylist|Art director|Production assistant|Location manager|Fixer / translator|Driver"),
    minors: [],
    units: LIST("day|half day|hour|project"),
    titleLabel: "Name shown to clients", titleHint: "First name and initial, e.g. Faisal M.",
    fields: [
      { k: "years", label: "Years in the industry", type: "number", req: true },
      { k: "languages", label: "Languages", type: "chips", options: LIST("Arabic|English|French|Urdu|Hindi|Tagalog|Turkish") },
      { k: "credits", label: "Recent credits", type: "textarea", ph: "e.g. STC Ramadan ad (2025), 2nd unit DOP" },
      { k: "kit", label: "Own kit", type: "textarea", opt: true, ph: "e.g. Sony FX6 package, 3 primes, gimbal" },
      { k: "overtime", label: "Overtime rate (SAR per hour)", type: "number", opt: true, hint: "After the agreed hours. Leave empty to agree it per job." },
      { k: "travel", label: "Can travel outside Riyadh", type: "toggle" },
      { k: "reel", label: "Showreel / portfolio link", type: "url", opt: true, ph: "https://" },
      { k: "consent", label: "I agree to be listed on LOCATIONATY", type: "toggle", req: true }
    ],
    facts: (f) => [f.years ? `${f.years} yrs` : "", (f.languages || []).slice(0, 2).join(" / "), f.travel ? "Travels" : ""]
  },
  vehicles: {
    label: "Vehicles & caravans", supplier: "Vehicles & caravans", noun: "vehicle", nounPl: "vehicles", accent: "#2f5d8a",
    blurb: "Vanity and makeup caravans, crew vans, 4×4s, picture cars and grip trucks — with or without driver.",
    subtypes: LIST("Vanity caravan|Makeup / wardrobe caravan|Toilet trailer|Crew van / minibus|Picture car (on camera)|4×4 / desert vehicle|Grip & lighting truck|Camera / tracking car|Bus|Motorbike"),
    units: LIST("day|week|trip"),
    fields: [
      { k: "make", label: "Make", type: "text", ph: "e.g. Toyota", req: true },
      { k: "model", label: "Model", type: "text", ph: "e.g. Land Cruiser" },
      { k: "year", label: "Year", type: "number", opt: true },
      { k: "colour", label: "Colour", type: "text", opt: true },
      { k: "seats", label: "Seats", type: "number", opt: true },
      { k: "driver", label: "Driver", type: "select", options: LIST("With driver|Self-drive|Either") },
      { k: "onCamera", label: "Can appear on camera", type: "toggle" },
      { k: "fuel", label: "Fuel included", type: "toggle" },
      { k: "features", label: "Features", type: "textarea", ph: "e.g. 2 makeup stations, mirrors with lights, AC, own generator" },
      { k: "km", label: "Distance limit", type: "text", ph: "e.g. 250 km / day", opt: true },
      { k: "week", label: "Weekly rate (SAR)", type: "number", opt: true, hint: "Leave empty to quote on request" },
      { k: "deliveryFee", label: "Delivery to location (SAR)", type: "number", opt: true, hint: "Leave empty if it's included" }
    ],
    facts: (f) => [[f.year, f.make, f.model].filter(Boolean).join(" "), f.seats ? `${f.seats} seats` : "", f.driver]
  }
};

/* Default commission settings. Ops can change them in Ops → Marketplace. */
const MARKET_DEFAULT_SETTINGS = {
  markupOn: true,
  markup: { cameras: 10, production: 10, casting: 15, crew: 10, vehicles: 10 },
  round: 10,
  showSupplierClientPrice: true,
  review: { cameras: false, production: false, casting: true, crew: true, vehicles: false }
};

/* Demo supplier accounts. Passwords are demo values for the prototype only. */
const SEED_VENDORS = [
  { id: "V-101", cat: "cameras", company: "Najd Camera House", contact: "Turki Al-Harbi", username: "najdcamera", password: "demo1234", phone: "+966 50 000 1101", email: "rentals@najdcamera.example", website: "https://najdcamera.example", city: "Riyadh — Al Olaya", about: "Cinema camera and lighting rental since 2014. Prepped kits, 24/7 support on set.", showreel: "https://najdcamera.example/showreel", work: [{ title: "National Day commercial", client: "Sadu Productions", year: "2025", url: "" }, { title: "Desert road series, season 1", client: "Wadi Films", year: "2024", url: "" }], verified: true, markup: null, created: "2026-09-02" },
  { id: "V-102", cat: "production", company: "Riyadh Unit Base Services", contact: "Majed Al-Otaibi", username: "unitbase", password: "demo1234", phone: "+966 50 000 1102", email: "ops@unitbase.example", website: "https://unitbase.example", city: "Riyadh — Al Sulay", about: "Catering, tents, generators and toilets for film units. One call, everything on site by call time.", verified: true, markup: null, created: "2026-09-18" },
  { id: "V-103", cat: "casting", company: "Wajeh Casting Agency", contact: "Hessa Al-Qahtani", username: "wajeh", password: "demo1234", phone: "+966 50 000 1103", email: "casting@wajeh.example", website: "https://wajehcasting.example", city: "Riyadh — Hittin", about: "Licensed casting agency: actors, models, children and crowd. Chaperones provided for all minors.", verified: true, markup: null, created: "2026-10-04" },
  { id: "V-104", cat: "vehicles", company: "Desert Line Vehicles", contact: "Saad Al-Dosari", username: "desertline", password: "demo1234", phone: "+966 50 000 1104", email: "book@desertline.example", website: "https://desertline.example", city: "Riyadh — Exit 18", about: "Vanity caravans, crew transport and 4×4s for desert shoots. Experienced film drivers.", verified: true, markup: null, created: "2026-10-11" },
  { id: "V-105", cat: "crew", individual: true, company: "Faisal Al-Mutairi", contact: "Faisal Al-Mutairi", username: "faisaldop", password: "demo1234", phone: "+966 50 000 1105", email: "faisal@crew.example", city: "Riyadh — Al Malqa", about: "Freelance DOP. Commercials and documentary, 9 years.", verified: true, markup: null, created: "2026-10-18" },
  { id: "V-106", cat: "casting", individual: true, company: "Noura Al-Saud", contact: "Noura Al-Saud", username: "noura", password: "demo1234", phone: "+966 50 000 1106", email: "noura@talent.example", city: "Riyadh — Hittin", about: "Self-represented actor and presenter.", verified: true, markup: null, created: "2026-10-22" },
];

const _i = (id, vendor, cat, title, subtype, price, unit, f, extra = {}) => ({ id, vendor, cat, title, subtype, price, unit, qty: extra.qty || 1, desc: extra.desc || "", photos: [], f, status: extra.status || "live", source: extra.source || "manual", created: extra.created || "2026-10-20", views: extra.views || 0 });

const SEED_ITEMS = [
  /* Cameras — Najd Camera House */
  _i("ITM-1001", "V-101", "cameras", "ARRI Alexa Mini LF package", "Full camera package", 4500, "day", { brand: "ARRI", model: "Alexa Mini LF", specs: "4.5K large format, LPL mount, ARRIRAW", includes: "Body + LPL mount\n4 × 1 TB Codex drives + reader\n6 × V-mount batteries\nWooden Camera cage, top handle\nSmallHD Cine 7 monitor\nTeradek Bolt 6 wireless", week: 18000, deposit: 30000, operator: true, delivery: "Delivery in Riyadh", insurance: true }, { views: 214 }),
  _i("ITM-1002", "V-101", "cameras", "RED Komodo 6K kit", "Camera body", 1400, "day", { brand: "RED", model: "Komodo 6K", specs: "6K S35 global shutter, RF mount", includes: "Body\n2 × 512 GB CFast\n4 × batteries\nRF–PL adapter", week: 5600, deposit: 10000, operator: false, delivery: "Pickup only", insurance: true }, { views: 133 }),
  _i("ITM-1003", "V-101", "cameras", "Sony FX6 documentary kit", "Camera body", 850, "day", { brand: "Sony", model: "FX6", specs: "Full frame 4K, E-mount, dual base ISO", includes: "Body + handle\n24–70 GM II lens\n3 × batteries\n2 × CFexpress cards", week: 3400, deposit: 6000, delivery: "Delivery in Riyadh" }, { views: 98 }),
  _i("ITM-1004", "V-101", "cameras", "Cooke S4/i prime set (6 lenses)", "Lens / lens set", 2200, "day", { brand: "Cooke", model: "S4/i", specs: "18, 25, 32, 50, 75, 100 mm · T2 · PL", includes: "6 lenses in case\nLens data cable", week: 8800, deposit: 20000, delivery: "Delivery in Riyadh", insurance: true }, { views: 71 }),
  _i("ITM-1005", "V-101", "cameras", "ARRI SkyPanel S60-C", "Lighting", 600, "day", { brand: "ARRI", model: "SkyPanel S60-C", specs: "Full colour LED soft light, DMX", includes: "Head + yoke\nPower supply\nDiffusion + honeycomb\nC-stand", week: 2400, deposit: 4000, delivery: "Delivery in Riyadh" }, { views: 66 }),
  _i("ITM-1006", "V-101", "cameras", "Aputure LS 1200d Pro", "Lighting", 450, "day", { brand: "Aputure", model: "LS 1200d Pro", specs: "1200 W daylight LED, Bowens mount", includes: "Head, controller, reflector\nFresnel F14", delivery: "Delivery in Riyadh" }, { views: 52 }),
  _i("ITM-1007", "V-101", "cameras", "DJI Ronin 2 gimbal", "Grip & support", 900, "day", { brand: "DJI", model: "Ronin 2", specs: "Payload up to 13.6 kg", includes: "Gimbal + grips\n4 batteries\nMaster wheels", operator: true, delivery: "Delivery in Riyadh" }, { views: 40 }),
  _i("ITM-1008", "V-101", "cameras", "Sound kit — boom + wireless", "Audio", 500, "day", { brand: "Sennheiser", model: "MKH 416 + EW-DP", specs: "Shotgun boom + 3 wireless lavs, Zoom F8n recorder", includes: "Boom pole + blimp\n3 × lav kits\nRecorder + cards", operator: true, delivery: "Delivery in Riyadh" }, { views: 37 }),
  _i("ITM-1009", "V-101", "cameras", "DJI Inspire 3 with pilot", "Drone", 3500, "day", { brand: "DJI", model: "Inspire 3", specs: "8K full frame X9 gimbal camera", includes: "Drone + 2 controllers\n6 batteries\nLicensed pilot + GACA permit handling", operator: true, delivery: "Delivery anywhere in KSA", insurance: true }, { views: 120 }),

  /* Production services — Riyadh Unit Base Services */
  _i("ITM-2001", "V-102", "production", "Catering truck — hot lunch for 80", "Catering truck", 65, "person", { capacity: "Serves up to 80 people per meal", includes: "Hot lunch, salad, dessert, water\n2 chefs + 2 servers\nDisposable plates, cleanup", setup: "1 hour", lead: "48 hours", areaServed: "Riyadh + 150 km", staff: true }, { desc: "Kitchen truck that parks at unit base and cooks on site. Halal, vegetarian options every day.", views: 180 }),
  _i("ITM-2002", "V-102", "production", "Unit base tent 10 × 20 m", "Tents & shade", 2800, "day", { capacity: "10 × 20 m, seats 120", includes: "Tent + side walls\nFlooring\nSetup and strike crew", setup: "3 hours", lead: "48 hours", areaServed: "Riyadh + 150 km", staff: true }, { views: 94 }),
  _i("ITM-2003", "V-102", "production", "Tables & chairs set (10 + 60)", "Tables & chairs", 900, "day", { capacity: "10 folding tables, 60 chairs", includes: "Delivery, setup, collection", lead: "24 hours", areaServed: "Riyadh only" }, { views: 61 }),
  _i("ITM-2004", "V-102", "production", "Silent generator 100 kVA", "Generator", 1600, "day", { capacity: "100 kVA, super-silent", includes: "Generator + distro box\n100 m cable\nOperator on standby\nFirst 8 h of fuel", lead: "24 hours", areaServed: "All of KSA", staff: true }, { views: 88 }),
  _i("ITM-2005", "V-102", "production", "VIP toilet trailer (4 cabins)", "Portable toilets", 1200, "day", { capacity: "2 men + 2 women cabins, AC", includes: "Delivery, daily cleaning, water and waste", lead: "48 hours", areaServed: "Riyadh + 150 km", staff: true }, { views: 47 }),
  _i("ITM-2006", "V-102", "production", "Coffee & craft service station", "Craft service / coffee", 1500, "day", { capacity: "Up to 50 crew", includes: "Barista + Saudi coffee\nSnacks, fruit, water all day", lead: "24 hours", areaServed: "Riyadh only", staff: true }, { views: 73 }),
  _i("ITM-2007", "V-102", "production", "Evaporative air coolers (×6)", "Air cooling", 700, "day", { capacity: "6 coolers, 18,000 m³/h each", includes: "Delivery, water refills", lead: "24 hours", areaServed: "Riyadh only" }, { views: 22 }),

  /* Casting — Wajeh Casting Agency */
  _i("ITM-3001", "V-103", "casting", "Lama A.", "Women", 2500, "day", { body: { body: "Feminine", height: 165, build: "Slim", skin: "#c68f63", hairColor: "#1b1714", hairStyle: "Hijab", eyes: "#2b1a10", shoe: "38" }, age: 27, playing: "23–30", height: 165, look: ["Saudi", "Gulf"], languages: ["Arabic", "English"], dialects: ["Najdi", "Hejazi"], experience: "Commercial actor", skills: ["Driving licence", "Voice-over"], hair: "Dark brown, long", build: "Slim", consent: true }, { views: 160 }),
  _i("ITM-3002", "V-103", "casting", "Fahad R.", "Men", 3000, "day", { body: { body: "Masculine", height: 180, build: "Athletic", skin: "#a8714a", hairColor: "#1b1714", hairStyle: "Ghutra", eyes: "#2b1a10", shoe: "44" }, age: 34, playing: "30–40", height: 180, look: ["Saudi"], languages: ["Arabic", "English"], dialects: ["Najdi", "Gulf"], experience: "Lead / series actor", skills: ["Horse riding", "Driving licence", "Martial arts"], hair: "Black, short, beard", build: "Athletic", consent: true }, { views: 201 }),
  _i("ITM-3003", "V-103", "casting", "Yazeed T.", "Men", 1500, "day", { body: { body: "Masculine", height: 176, build: "Slim", skin: "#a8714a", hairColor: "#1b1714", hairStyle: "Short", eyes: "#5a3518", shoe: "42" }, age: 22, playing: "18–25", height: 176, look: ["Saudi", "Gulf"], languages: ["Arabic", "English"], dialects: ["Najdi"], experience: "Featured extra", skills: ["Football", "Driving licence"], hair: "Black, curly", build: "Athletic", consent: true }, { views: 84 }),
  _i("ITM-3004", "V-103", "casting", "Maria S.", "Women", 1800, "day", { body: { body: "Feminine", height: 160, build: "Slim", skin: "#d9a882", hairColor: "#1b1714", hairStyle: "Long", eyes: "#2b1a10", shoe: "37" }, age: 31, playing: "26–34", height: 160, look: ["Filipino", "East Asian"], languages: ["English", "Tagalog"], experience: "Model", skills: ["Dancing", "Singing"], hair: "Black, shoulder length", build: "Slim", consent: true }, { views: 58 }),
  _i("ITM-3005", "V-103", "casting", "Daniel W.", "Men", 2000, "day", { body: { body: "Masculine", height: 185, build: "Average", skin: "#e8c3a6", hairColor: "#9a9a98", hairStyle: "Short", eyes: "#3b6ea5", shoe: "45" }, age: 45, playing: "40–50", height: 185, look: ["European"], languages: ["English", "French"], experience: "Commercial actor", skills: ["Driving licence", "Voice-over"], hair: "Grey, short", build: "Average", consent: true }, { views: 49 }),
  _i("ITM-3006", "V-103", "casting", "Saleh K.", "Seniors (60+)", 1800, "day", { body: { body: "Masculine", height: 172, build: "Heavy-set", skin: "#8a5636", hairColor: "#ecebe6", hairStyle: "Ghutra", eyes: "#2b1a10", shoe: "42" }, age: 67, playing: "60–75", height: 172, look: ["Saudi"], languages: ["Arabic"], dialects: ["Najdi"], experience: "Commercial actor", skills: ["Camel riding"], hair: "White, beard", build: "Average", consent: true }, { views: 77 }),
  _i("ITM-3007", "V-103", "casting", "Jana", "Girls (8–17)", 1200, "day", { body: { body: "Feminine", height: 142, build: "Slim", skin: "#c68f63", hairColor: "#3b2618", hairStyle: "Bun", eyes: "#5a3518", shoe: "34" }, age: 11, playing: "9–12", height: 142, look: ["Saudi", "Gulf"], languages: ["Arabic", "English"], dialects: ["Najdi"], experience: "Commercial actor", skills: ["Swimming", "Singing"], consent: true, guardian: "Mother — on file with agency", guardianOk: true }, { views: 65 }),
  _i("ITM-3008", "V-103", "casting", "Rakan", "Boys (8–17)", 1200, "day", { body: { body: "Masculine", height: 133, build: "Slim", skin: "#a8714a", hairColor: "#1b1714", hairStyle: "Curly", eyes: "#2b1a10", shoe: "32" }, age: 9, playing: "8–10", height: 133, look: ["Saudi"], languages: ["Arabic"], dialects: ["Najdi"], experience: "New face", skills: ["Football"], consent: true, guardian: "Father — on file with agency", guardianOk: true }, { views: 39 }),
  _i("ITM-3009", "V-103", "casting", "Toleen", "Kids (0–7)", 900, "half day", { age: 5, playing: "4–6", look: ["Saudi", "Levantine"], languages: ["Arabic"], experience: "New face", consent: true, guardian: "Mother — on file with agency", guardianOk: true }, { views: 42 }),
  _i("ITM-3010", "V-103", "casting", "Riyadh crowd pool — 40 people", "Extras / crowd group", 350, "person", { age: 18, playing: "18–60 mixed", look: ["Saudi", "Gulf", "South Asian", "Egyptian", "Mixed"], languages: ["Arabic", "English"], experience: "Featured extra", headcount: 40, consent: true }, { desc: "Mixed men and women, ages 18–60. Wardrobe brief followed; coordinator on set. Price is per person per day.", views: 110 }),

  /* Vehicles — Desert Line Vehicles */
  _i("ITM-4001", "V-104", "vehicles", "Star vanity caravan — 2 rooms", "Vanity caravan", 2200, "day", { make: "Custom", model: "Double-room star trailer", year: 2023, seats: 4, driver: "With driver", onCamera: false, fuel: true, features: "2 private rooms with sofa and TV\nMirror with lights\nToilet + shower\nOwn silent generator, AC", km: "Riyadh + 150 km" }, { views: 140 }),
  _i("ITM-4002", "V-104", "vehicles", "Makeup & wardrobe caravan", "Makeup / wardrobe caravan", 1800, "day", { make: "Custom", model: "MUA trailer 8 m", year: 2022, seats: 6, driver: "With driver", fuel: true, features: "3 makeup stations\nWardrobe rail for 60 costumes\nWashing machine + steamer\nAC, generator" }, { views: 102 }),
  _i("ITM-4003", "V-104", "vehicles", "Toyota Land Cruiser 4×4 with desert driver", "4×4 / desert vehicle", 900, "day", { make: "Toyota", model: "Land Cruiser", year: 2024, colour: "White", seats: 7, driver: "With driver", onCamera: true, fuel: true, features: "Sand recovery kit\nDriver experienced with camera cars", km: "300 km / day" }, { views: 87 }),
  _i("ITM-4004", "V-104", "vehicles", "Toyota Hiace crew van (14 seats)", "Crew van / minibus", 650, "day", { make: "Toyota", model: "Hiace", year: 2023, colour: "White", seats: 14, driver: "With driver", fuel: true, km: "250 km / day" }, { views: 63 }),
  _i("ITM-4005", "V-104", "vehicles", "1986 Chevrolet Caprice — picture car", "Picture car (on camera)", 1500, "day", { make: "Chevrolet", model: "Caprice Classic", year: 1986, colour: "Two-tone brown", seats: 5, driver: "Either", onCamera: true, fuel: false, features: "Original interior, period-correct plates available\nGreat for 80s/90s Riyadh scenes" }, { views: 155 }),
  _i("ITM-4006", "V-104", "vehicles", "GMC Yukon Denali — black", "Picture car (on camera)", 1100, "day", { make: "GMC", model: "Yukon Denali", year: 2024, colour: "Black", seats: 7, driver: "With driver", onCamera: true, fuel: true }, { views: 70 }),
  _i("ITM-4007", "V-104", "vehicles", "5-ton grip & lighting truck", "Grip & lighting truck", 1300, "day", { make: "Isuzu", model: "NPR 5-ton", year: 2021, seats: 3, driver: "With driver", fuel: true, features: "Tail lift, shelving, tie-downs\nGood for full lighting package" }, { views: 31 }),
  /* Self-listed */
  _i("ITM-6001", "V-105", "crew", "Faisal M.", "DOP / Cinematographer", 3500, "day", { years: 9, languages: ["Arabic", "English"], credits: "Almarai Ramadan ad (2025), DOP\nSaudi Tourism docu-series, 2nd unit\nMusic video, Mohammed Abdu tribute", kit: "Sony FX6 package, Sigma cine primes, DJI RS3 Pro", travel: true, reel: "https://vimeo.com/", consent: true }, { views: 64, desc: "Calm, fast DOP for commercials and documentary. Arabic and English on set." }),
  _i("ITM-6002", "V-106", "casting", "Noura S.", "Women", 2000, "day", { age: 26, playing: "22–30", look: ["Saudi", "Gulf"], languages: ["Arabic", "English"], dialects: ["Najdi", "Gulf"], experience: "Commercial actor", skills: ["Driving licence", "Voice-over"], consent: true, body: { body: "Feminine", height: 168, build: "Average", skin: "#c68f63", hairColor: "#3b2618", hairStyle: "Long", eyes: "#5a3518", shoe: "39" } }, { views: 41, desc: "Presenter and actor. Comfortable with long dialogue and live-to-camera." })
];

/* Sample items for the "website scan" on a demo copy without the server (python3 -m http.server).
   On Vercel the real scan runs in api/scan-products.mjs. */
const IMPORT_SAMPLES = {
  cameras: [
    { title: "ARRI Alexa Mini LF package", subtype: "Full camera package", price: 4800, unit: "day", path: "/rentals/alexa-mini-lf", f: { brand: "ARRI", model: "Alexa Mini LF" } },
    { title: "ARRI Alexa 35 body", subtype: "Camera body", price: 5500, unit: "day", path: "/rentals/alexa-35", f: { brand: "ARRI", model: "Alexa 35", specs: "4.6K S35, 17 stops, LPL" } },
    { title: "Sony Venice 2 8K", subtype: "Camera body", price: 4200, unit: "day", path: "/rentals/venice-2", f: { brand: "Sony", model: "Venice 2", specs: "8.6K full frame, PL / E-mount" } },
    { title: "Canon C70 run & gun kit", subtype: "Camera body", price: 700, unit: "day", path: "/rentals/canon-c70", f: { brand: "Canon", model: "EOS C70", specs: "4K S35, RF mount, built-in ND" } },
    { title: "Zeiss Supreme Prime set (7)", subtype: "Lens / lens set", price: 2600, unit: "day", path: "/rentals/zeiss-supreme", f: { brand: "Zeiss", model: "Supreme Prime", specs: "21–100 mm · T1.5 · PL" } },
    { title: "Angenieux EZ-1 30–90 mm", subtype: "Lens / lens set", price: 900, unit: "day", path: "/rentals/ez-1", f: { brand: "Angenieux", model: "EZ-1", specs: "30–90 mm T2 · PL" } },
    { title: "Astera Titan Tube kit (8)", subtype: "Lighting", price: 750, unit: "day", path: "/rentals/astera-titan", f: { brand: "Astera", model: "Titan Tube", specs: "8 × RGB tubes, wireless DMX" } },
    { title: "ARRI SkyPanel S60-C", subtype: "Lighting", price: 600, unit: "day", path: "/rentals/skypanel-s60", f: { brand: "ARRI", model: "SkyPanel S60-C" } },
    { title: "Easyrig Vario 5", subtype: "Grip & support", price: 250, unit: "day", path: "/rentals/easyrig", f: { brand: "Easyrig", model: "Vario 5" } },
    { title: "Teradek Bolt 6 XT 750", subtype: "Monitoring", price: 450, unit: "day", path: "/rentals/bolt-6", f: { brand: "Teradek", model: "Bolt 6 XT", specs: "1 TX + 2 RX, 750 ft" } },
    { title: "V-mount battery pack (×8)", subtype: "Power & batteries", price: 200, unit: "day", path: "/rentals/vmount-8", f: { brand: "Core SWX", model: "Hypercore 150" } }
  ],
  production: [
    { title: "Catering truck — hot lunch for 80", subtype: "Catering truck", price: 65, unit: "person", path: "/services/catering", f: { capacity: "Serves up to 80 people" } },
    { title: "Breakfast service (per person)", subtype: "Catering truck", price: 35, unit: "person", path: "/services/breakfast", f: { capacity: "Up to 120 people" } },
    { title: "Pop-up shade tent 6 × 6 m", subtype: "Tents & shade", price: 650, unit: "day", path: "/services/tent-6x6", f: { capacity: "6 × 6 m, 30 people" } },
    { title: "Banquet tables (each)", subtype: "Tables & chairs", price: 40, unit: "item", path: "/services/tables", f: { capacity: "180 × 75 cm, seats 8" } },
    { title: "Generator 250 kVA", subtype: "Generator", price: 2900, unit: "day", path: "/services/gen-250", f: { capacity: "250 kVA, silent" } },
    { title: "Motorola walkie-talkies (×20)", subtype: "Walkie-talkies", price: 500, unit: "day", path: "/services/radios", f: { capacity: "20 radios + earpieces + chargers" } },
    { title: "Set security guards (12 h)", subtype: "Security", price: 450, unit: "person", path: "/services/security", f: { capacity: "Licensed guards, 12-hour shift" } },
    { title: "Location cleaning crew", subtype: "Cleaning & waste", price: 1200, unit: "job", path: "/services/cleaning", f: { capacity: "4 cleaners, before + after" } }
  ],
  casting: [
    { title: "Lama A.", subtype: "Women", price: 2500, unit: "day", path: "/talent/lama", f: { age: 27, playing: "23–30", height: 165, look: ["Saudi"] } },
    { title: "Nouf H.", subtype: "Women", price: 2200, unit: "day", path: "/talent/nouf", f: { age: 24, playing: "20–27", height: 168, look: ["Saudi", "Gulf"] } },
    { title: "Abdulrahman S.", subtype: "Men", price: 2800, unit: "day", path: "/talent/abdulrahman", f: { age: 38, playing: "34–44", height: 178, look: ["Saudi"] } },
    { title: "Omar F.", subtype: "Men", price: 1600, unit: "day", path: "/talent/omar", f: { age: 26, playing: "22–29", height: 182, look: ["Egyptian"] } },
    { title: "Priya N.", subtype: "Women", price: 1500, unit: "day", path: "/talent/priya", f: { age: 29, playing: "25–32", height: 158, look: ["South Asian"] } },
    { title: "Reem", subtype: "Girls (8–17)", price: 1100, unit: "day", path: "/talent/reem", f: { age: 14, playing: "13–16", look: ["Saudi"] } },
    { title: "Faris", subtype: "Boys (8–17)", price: 1100, unit: "day", path: "/talent/faris", f: { age: 12, playing: "11–13", look: ["Saudi"] } },
    { title: "Haya", subtype: "Kids (0–7)", price: 900, unit: "half day", path: "/talent/haya", f: { age: 4, playing: "3–5", look: ["Saudi"] } },
    { title: "Mohammed A.", subtype: "Seniors (60+)", price: 1700, unit: "day", path: "/talent/mohammed", f: { age: 71, playing: "65–75", look: ["Saudi"] } }
  ],
  vehicles: [
    { title: "Star vanity caravan — 2 rooms", subtype: "Vanity caravan", price: 2400, unit: "day", path: "/fleet/vanity-2", f: { make: "Custom", model: "Double-room star trailer" } },
    { title: "Single vanity trailer", subtype: "Vanity caravan", price: 1400, unit: "day", path: "/fleet/vanity-1", f: { make: "Custom", model: "Single-room trailer", seats: 2 } },
    { title: "Toilet trailer (6 cabins)", subtype: "Toilet trailer", price: 1500, unit: "day", path: "/fleet/toilet-6", f: { make: "Custom", model: "6-cabin VIP" } },
    { title: "Mercedes Sprinter VIP van", subtype: "Crew van / minibus", price: 950, unit: "day", path: "/fleet/sprinter", f: { make: "Mercedes-Benz", model: "Sprinter", seats: 9 } },
    { title: "Coaster bus (30 seats)", subtype: "Bus", price: 1300, unit: "day", path: "/fleet/coaster", f: { make: "Toyota", model: "Coaster", seats: 30 } },
    { title: "Nissan Patrol Safari 1998", subtype: "Picture car (on camera)", price: 1200, unit: "day", path: "/fleet/patrol-1998", f: { make: "Nissan", model: "Patrol Safari", year: 1998, onCamera: true } },
    { title: "Camera tracking car with arm", subtype: "Camera / tracking car", price: 7500, unit: "day", path: "/fleet/tracking", f: { make: "Mercedes-Benz", model: "ML tracking vehicle", seats: 4, driver: "With driver" } },
    { title: "Toyota Hilux 4×4 pickup", subtype: "4×4 / desert vehicle", price: 600, unit: "day", path: "/fleet/hilux", f: { make: "Toyota", model: "Hilux", seats: 5 } }
  ]
};

/* ---------- Roles, booking workflows and onboarding, per category ---------- */

/* Who takes part in a marketplace booking. */
const MARKET_ROLES = {
  producer: { label: "Producer", who: "The production company booking", color: "#6366f1" },
  supplier: { label: "Supplier", who: "You: the rental house, agency or fleet", color: "#087d80" },
  ops: { label: "LOCATIONATY", who: "Our team in the middle", color: "#0f172a" }
};

/* Roles inside a supplier's own account. */
const TEAM_ROLES = [
  { key: "Owner", note: "Runs the account. Only one per company.", can: { listings: true, requests: true, prices: true, payouts: true, team: true } },
  { key: "Manager", note: "Day-to-day: listings, prices and requests.", can: { listings: true, requests: true, prices: true, payouts: false, team: false } },
  { key: "Staff", note: "Answers requests and preps orders.", can: { listings: false, requests: true, prices: false, payouts: false, team: false } }
];
const TEAM_PERMS = [["listings", "Add and edit listings"], ["requests", "Accept or decline requests"], ["prices", "Change rates"], ["payouts", "See payouts and bank details"], ["team", "Invite and remove team members"]];

/* Booking workflow per category: each step says who acts and what they do. */
const MARKET_FLOWS = {
  cameras: [
    { who: "producer", t: "Finds the kit", d: "Searches the marketplace, compares packages and sends a request with dates." },
    { who: "ops", t: "Checks the request", d: "Confirms dates, crew and budget with the producer. Usually within 2 hours." },
    { who: "supplier", t: "Accepts and holds the kit", d: "One tap in the portal. The items are blocked for those dates." },
    { who: "producer", t: "Insurance and deposit", d: "Uploads equipment insurance and pays the deposit through LOCATIONATY." },
    { who: "supplier", t: "Preps and hands over", d: "Kit is checked out with a photo checklist — pickup or delivery." },
    { who: "producer", t: "Shoots and returns", d: "Returns the kit on time. Overtime days are added automatically." },
    { who: "supplier", t: "Checks condition", d: "Confirms everything is back in order, or reports damage with photos." },
    { who: "ops", t: "Pays out", d: "Supplier is paid their rate within 7 days. Deposit goes back to the producer." }
  ],
  production: [
    { who: "producer", t: "Plans the unit base", d: "Picks catering, tents, toilets, generators — with headcount and call time." },
    { who: "ops", t: "Bundles one quote", d: "Combines services from several suppliers into one quote for the producer." },
    { who: "supplier", t: "Confirms capacity", d: "Accepts the request and confirms staff, truck and setup time." },
    { who: "producer", t: "Confirms and shares call sheet", d: "Signs the quote. Location pin and access notes go to every supplier." },
    { who: "supplier", t: "Sets up before call time", d: "Arrives, sets up, checks in with the location manager." },
    { who: "supplier", t: "Strikes and cleans", d: "Leaves the location as found. Photos at check-out." },
    { who: "ops", t: "Pays out", d: "Final headcount is confirmed and the supplier is paid." }
  ],
  casting: [
    { who: "producer", t: "Sends the role brief", d: "Age, look, languages, dates and how the ad will be used (TV, social, outdoor)." },
    { who: "ops", t: "Shares the brief with agencies", d: "Brief goes to matching agencies; the producer sees profiles from the marketplace." },
    { who: "supplier", t: "Confirms availability", d: "Agency checks the talent is free and happy with the role and usage." },
    { who: "producer", t: "Picks talent", d: "Selects from the shortlist, books a self-tape or audition if needed." },
    { who: "supplier", t: "Contract and consent", d: "Talent signs the contract and usage rights. For under-18s, the guardian signs." },
    { who: "producer", t: "Shoot day", d: "Talent arrives with the agency coordinator. Children always with a guardian." },
    { who: "ops", t: "Pays out", d: "Agency is paid; usage period is recorded so renewals are tracked." }
  ],
  crew: [
    { who: "producer", t: "Finds crew", d: "Filters by role, experience, languages and day rate, and checks the reel." },
    { who: "ops", t: "Checks the request", d: "Confirms dates, call time and budget with the producer." },
    { who: "supplier", t: "Accepts the job", d: "One tap in the portal. The dates are blocked in your calendar." },
    { who: "producer", t: "Confirms the booking", d: "Call sheet, location pin and contact go to the crew member." },
    { who: "supplier", t: "Works the shoot", d: "Arrives on time, works the agreed hours. Overtime is logged on the day." },
    { who: "ops", t: "Pays out", d: "Paid your day rate within 7 days of the shoot." }
  ],
  vehicles: [
    { who: "producer", t: "Requests the vehicle", d: "Caravans, crew vans, 4×4s or picture cars — with dates, location and driver needs." },
    { who: "ops", t: "Checks the route", d: "Confirms access for large vehicles and any on-camera use." },
    { who: "supplier", t: "Assigns vehicle and driver", d: "Accepts and names the driver. Registration and insurance are on file." },
    { who: "producer", t: "Confirms call time", d: "Gets driver contact and arrival time on the call sheet." },
    { who: "supplier", t: "Delivers to set", d: "Arrives early, parks where the location manager says, hands over keys if self-drive." },
    { who: "supplier", t: "Collects and checks", d: "Fuel, kilometres and condition are recorded at wrap." },
    { who: "ops", t: "Pays out", d: "Extra km or hours are added, then the supplier is paid." }
  ]
};

/* Onboarding per category: documents to have ready, and starter listings. */
const MARKET_ONBOARD = {
  cameras: {
    pitch: "Rental houses get bookings from productions that already have a location — they need the kit next.",
    docs: [["Commercial registration (CR)", "Required"], ["VAT certificate", "If registered"], ["Equipment list with serial numbers", "Recommended"], ["Your rental terms (damage, late return)", "Recommended"], ["Equipment insurance", "Recommended"], ["Drone or filming permits", "If they apply to you"]],
    starters: [
      { title: "Cinema camera package", subtype: "Full camera package", unit: "day", f: { includes: "Body\nMedia + reader\nBatteries\nMonitor" } },
      { title: "Prime lens set", subtype: "Lens / lens set", unit: "day", f: {} },
      { title: "LED lighting kit", subtype: "Lighting", unit: "day", f: {} },
      { title: "Sound kit with operator", subtype: "Audio", unit: "day", f: { operator: true } },
      { title: "Drone with licensed pilot", subtype: "Drone", unit: "day", f: { operator: true } }
    ],
    tips: ["List full packages first — producers search for “Alexa package”, not single parts.", "Add a weekly rate: longer shoots pick suppliers with one.", "Photos of the actual kit, not brand photos, get twice the requests."]
  },
  production: {
    pitch: "Every location booking needs a unit base. We bundle your services into the producer's quote.",
    docs: [["Commercial registration (CR)", "Required"], ["Municipality / food safety licence", "For catering"], ["Generator and electrical safety certificate", "For power"], ["Staff ID list", "Recommended"], ["Public liability insurance", "Recommended"]],
    starters: [
      { title: "Catering — hot lunch", subtype: "Catering truck", unit: "person", f: { capacity: "Serves up to 80 people" } },
      { title: "Unit base tent", subtype: "Tents & shade", unit: "day", f: { capacity: "10 × 20 m" } },
      { title: "Tables & chairs set", subtype: "Tables & chairs", unit: "day", f: { capacity: "10 tables, 60 chairs" } },
      { title: "Silent generator", subtype: "Generator", unit: "day", f: { capacity: "100 kVA" } },
      { title: "Toilet trailer", subtype: "Portable toilets", unit: "day", f: { capacity: "4 cabins" } }
    ],
    tips: ["Price catering per person — producers know their headcount.", "Say how much notice you need; same-day jobs pay more.", "Bundle setup and strike crew into the price."]
  },
  casting: {
    pitch: "Productions book talent from the same place they book the location. You stay the talent's agency.",
    docs: [["Agency licence / CR", "Required"], ["Talent consent form", "Required for each profile"], ["Guardian consent form for under-18s", "Required for children"], ["Standard usage-rights rates", "Recommended"]],
    starters: [
      { title: "New woman talent", subtype: "Women", unit: "day", f: {} },
      { title: "New man talent", subtype: "Men", unit: "day", f: {} },
      { title: "Child talent (with guardian)", subtype: "Kids (0–7)", unit: "half day", f: {} },
      { title: "Crowd / extras group", subtype: "Extras / crowd group", unit: "person", f: { headcount: 20 } }
    ],
    tips: ["Clients see first name and initial only. Children: first name only.", "Headshot first, full-length second, plain background.", "Every profile is checked by our team before it goes live."]
  },
  crew: {
    pitch: "List yourself once. Productions find you by role, experience and languages, and book you through LOCATIONATY.",
    docs: [["National ID or Iqama", "Required"], ["CV or credits list", "Recommended"], ["Showreel or portfolio", "Recommended"]],
    starters: [],
    tips: ["Use a clear, friendly headshot.", "List your three best recent credits first.", "Profiles are checked by our team before they go live."]
  },
  vehicles: {
    pitch: "Caravans, crew vans and picture cars are booked with almost every shoot day.",
    docs: [["Vehicle registration (Istimara) for each vehicle", "Required"], ["Valid insurance", "Required"], ["Driver licences", "If you supply drivers"], ["Periodic inspection (Fahas)", "Recommended"]],
    starters: [
      { title: "Vanity caravan", subtype: "Vanity caravan", unit: "day", f: { driver: "With driver" } },
      { title: "Makeup & wardrobe caravan", subtype: "Makeup / wardrobe caravan", unit: "day", f: { driver: "With driver" } },
      { title: "Crew van (14 seats)", subtype: "Crew van / minibus", unit: "day", f: { seats: 14, driver: "With driver" } },
      { title: "4×4 with desert driver", subtype: "4×4 / desert vehicle", unit: "day", f: { driver: "With driver" } },
      { title: "Classic picture car", subtype: "Picture car (on camera)", unit: "day", f: { onCamera: true } }
    ],
    tips: ["Say clearly if a vehicle can appear on camera.", "Add a km limit per day so there are no surprises.", "Interior photos of caravans get the most requests."]
  }
};

/* Supplier setup guide: how a supplier uses the portal and what to upload. Supplier-only:
   producer and LOCATIONATY steps aren't shown to suppliers. */
const SUPPLIER_GUIDE = {
  portal: [
    ["Overview", "Your requests, jobs and views at a glance."],
    ["My items", "Everything you list. Use Add item to create one, or Import to bring your website catalogue. It shows in the list once you save."],
    ["Requests", "Productions ask for your items. Confirm you're available and send your price, or say you're not available."],
    ["Jobs and Calendar", "Confirmed bookings, with dates, call times and the location once confirmed."],
    ["Team & roles", "Invite the people who answer requests or manage your listings. Each person sees only your account. Up to 5 people; ask LOCATIONATY if you need more."],
    ["Earnings", "What you've been paid and what's coming, paid to your bank within 7 days of each job."]
  ],
  uploads: {
    cameras: ["Real photos of your own kit (not brand photos): front, side and the full package laid out", "Day rate, and a weekly rate if you have one", "What's in each package, one item per line", "Quantity you can rent out at the same time"],
    production: ["Photos of the service set up on a real job", "Price per day, per person or per job", "Capacity (people served, tent size, kVA) and setup time", "How much notice you need"],
    casting: ["Headshot and full-length photo on a plain background for each talent", "Day or half-day rate", "Signed consent for each profile; for under-18s the guardian's consent", "Showreel link if they have one"],
    crew: ["A clear headshot", "Day rate and overtime rate", "Your three best recent credits", "Showreel or portfolio link"],
    vehicles: ["Outside and inside photos of each vehicle", "Day rate and distance limit", "Registration and insurance for each vehicle", "Whether it comes with a driver and can appear on camera"]
  }
};

/* The setup wizard steps every supplier goes through. */
const ONBOARD_STEPS = [
  { k: "how", t: "How it works for you" },
  { k: "profile", t: "Company profile" },
  { k: "docs", t: "Documents" },
  { k: "listings", t: "First listings" },
  { k: "team", t: "Team & roles" },
  { k: "payout", t: "Payouts" },
  { k: "live", t: "Go live" }
];

/* Demo suppliers are already mostly set up; only payouts are left. */
SEED_VENDORS.forEach((v) => { v.onboard = { how: true, team: true, docs: Object.fromEntries(MARKET_ONBOARD[v.cat].docs.map((d, i) => [i, true])) }; });

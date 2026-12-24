/* LOCATIONATY MVP prototype — no frameworks.
   Hash router + small render functions. State lives in localStorage
   (shortlist, inquiries, ops edits) so the flows work end to end in a browser. */

(() => {
"use strict";

const TODAY = LOC_TODAY; // today in Riyadh; the sample data moves with it (js/data.js)
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $("#view");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const byId = (id) => LOCATIONS.find((l) => l.id === id);

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};

/* ---------- Language ---------- */
const AR = {
  "Prototype — all listings, companies and prices are fictional demo content.": "نموذج أولي — جميع المواقع والشركات والأسعار بيانات تجريبية.",
  "Riyadh": "الرياض", "Explore": "استكشف", "Collections": "المجموعات", "How it works": "كيف نعمل", "List your property": "أضف موقعك",
  "Shortlist": "المحفوظة", "Send your brief": "أرسل طلبك", "Production locations in Riyadh, checked in person.": "مواقع تصوير في الرياض، تمت معاينتها ميدانياً.",
  "Producers": "المنتجون", "Owners": "الملاك", "Company": "الشركة", "How we protect properties": "كيف نحمي العقارات", "How we verify": "كيف نتحقق",
  "Filming locations in Riyadh, checked in person.": "مواقع تصوير في الرياض، تمت معاينتها على أرض الواقع.",
  "Search by what your scene needs — crew size, budget, rules, room sizes. Then request a scout or a quote, and our team handles the owner.": "ابحث بما يحتاجه مشهدك — حجم الطاقم، الميزانية، الشروط، مقاسات الغرف. ثم اطلب معاينة أو عرض سعر، وفريقنا يتولى التنسيق مع المالك.",
  "Search": "بحث", "Try:": "جرّب:", "Explore locations": "استكشف المواقع",
  "e.g. retro house, 20 crew, parking, under SAR 8000": "مثال: بيت قديم، ٢٠ شخص، مواقف، أقل من 8000 ريال",
  "Checked in person": "معاينة ميدانية", "Room sizes, not guesses": "مقاسات حقيقية للغرف", "Rules up front": "الشروط واضحة مسبقاً", "One team, scout to wrap": "فريق واحد من المعاينة حتى نهاية التصوير",
  "Every listing is visited and measured by our field team. The date is on the page.": "كل موقع زاره فريقنا وقاسه. تاريخ المعاينة ظاهر في الصفحة.",
  "Length, width and ceiling height for each room, with door widths for kit.": "الطول والعرض وارتفاع السقف لكل غرفة، مع عرض الأبواب للمعدات.",
  "What's allowed, what needs approval, and what isn't — before you scout.": "المسموح، وما يحتاج موافقة، وغير المسموح — قبل المعاينة.",
  "We coordinate the owner, scout, quote and handover report.": "ننسق مع المالك والمعاينة وعرض السعر وتقرير التسليم.",
  "Newly verified": "تم التحقق حديثاً", "Riyadh night shoots": "تصوير ليلي في الرياض", "See all": "عرض الكل", "View collection": "عرض المجموعة",
  "Browse by type": "تصفح حسب النوع", "Discover": "اكتشف", "Request a scout or quote": "اطلب معاينة أو عرض سعر", "Confirm with our team": "أكّد مع فريقنا",
  "Can't find it? Send us the brief.": "لم تجد ما تبحث عنه؟ أرسل لنا طلبك.",
  "Paste the scene list or treatment. An account manager builds a shortlist from verified inventory and locations we can source.": "أرسل قائمة المشاهد أو المعالجة. مدير الحساب يجهز لك قائمة من المواقع المعتمدة ومواقع يمكننا توفيرها.",
  "All locations": "جميع المواقع", "Type": "النوع", "Area": "المنطقة", "Budget / day": "الميزانية / يوم", "Crew": "الطاقم", "Parking on site": "مواقف في الموقع", "Night shoots": "تصوير ليلي", "Never filmed": "لم يُصوَّر فيه",
  "Any type": "أي نوع", "Any area": "أي منطقة", "Any budget": "أي ميزانية", "Any size": "أي حجم", "Any crew size": "أي حجم طاقم", "Grid": "شبكة", "Map": "خريطة",
  "Recommended": "الأنسب", "Price: low to high": "السعر: من الأقل", "Crew capacity": "سعة الطاقم", "Recently verified": "الأحدث تحققاً",
  "Read as:": "فُهم كالتالي:", "Clear all": "مسح الكل", "locations": "موقع", "location": "موقع",
  "Request a scout": "اطلب معاينة", "Request a quote": "اطلب عرض سعر", "Check availability": "تحقق من التوفر", "Save": "حفظ", "Saved": "محفوظ", "Compare": "قارن", "Share": "مشاركة",
  "from": "يبدأ من", "/ day": "/ يوم", "Rate on request": "السعر عند الطلب", "Half day": "نصف يوم", "Overtime / hour": "الساعة الإضافية", "Minimum": "الحد الأدنى", "Refundable deposit": "تأمين مسترد", "VAT": "ضريبة القيمة المضافة",
  "Production facts": "معلومات الإنتاج", "Rooms and measurements": "الغرف والمقاسات", "What's allowed": "المسموح والممنوع", "Allowed": "مسموح", "On request": "بموافقة مسبقة", "Not allowed": "غير مسموح",
  "Verification": "التحقق", "Location and privacy": "الموقع والخصوصية", "Similar locations": "مواقع مشابهة", "Max crew": "أقصى طاقم", "Vehicles": "مركبات", "Largest space": "أكبر مساحة", "Power": "الكهرباء",
  "Your shortlist": "قائمتك المختصرة", "Request quote for all": "اطلب عرض سعر للجميع", "Copy share link": "نسخ رابط المشاركة", "Remove": "إزالة",
  "Send request": "إرسال الطلب", "What happens next": "ماذا يحدث بعد ذلك", "Request sent": "تم إرسال الطلب",
  // Navigation names (prototype review, Dec 2026): each says what the page holds.
  "Verified locations": "المواقع الموثّقة", "Full location list": "قائمة المواقع الكاملة", "The full location list": "قائمة المواقع الكاملة",
  "Find a location": "ابحث عن موقع", "Public site": "الموقع العام", "Switch to Arabic": "التبديل إلى العربية", "Switch to English": "التبديل إلى الإنجليزية",
  "Read how it works": "اقرأ كيف نعمل", "Where to look": "أين تبحث", "How it works pages": "صفحات كيف نعمل",
  "Visited, measured and checked by our field team. Full page with photos, room sizes and rules.": "زارها فريقنا الميداني وقاسها وتحقق منها. صفحة كاملة بالصور ومقاسات الغرف والشروط.",
  "Every location on file with a reference number (RN). Ask for any RN and we send photos, availability and a quote.": "كل موقع في سجلاتنا برقم مرجعي (RN). اطلب أي رقم مرجعي ونرسل لك الصور والتوفر وعرض السعر.",
  "What we record before a listing goes public, and what each label on a listing means.": "ما نسجّله قبل نشر أي موقع، ومعنى كل وسم يظهر عليه.",
  "What owners can expect before, during and after a shoot at their property.": "ما يمكن أن يتوقعه الملاك قبل التصوير في عقارهم وأثناءه وبعده.",
  "Before a listing goes public": "قبل نشر أي موقع",
  "Our team records these for every listing. A listing can't be published until they're in.": "يسجّل فريقنا هذه البنود لكل موقع، ولا يمكن نشره قبل اكتمالها.",
  "Owner identity and authority checked": "التحقق من هوية المالك وصلاحيته",
  "ID seen, and they own the property or have written authority to offer it.": "اطّلعنا على الهوية، والمالك يملك العقار أو لديه تفويض مكتوب بعرضه.",
  "Owner agreement signed": "توقيع اتفاقية المالك",
  "Filming permission, fees, deposit, rules, cancellation and publishing rights.": "إذن التصوير، والرسوم، والتأمين، والشروط، والإلغاء، وحقوق النشر.",
  "Media release signed": "توقيع إذن استخدام الوسائط",
  "Covers listing photos, 360 and video on LOCATIONATY channels.": "يشمل صور الموقع وتصوير 360 والفيديو على قنوات LOCATIONATY.",
  "Field visit recorded": "تسجيل الزيارة الميدانية",
  "The date our team visited and checked the facts. We re-check every 6 months.": "تاريخ زيارة فريقنا وتحققه من المعلومات. ونعيد التحقق كل 6 أشهر.",
  "Every label on a listing comes from what we recorded. On each listing, the Verification section shows what its labels are based on.": "كل وسم على الموقع مأخوذ مما سجّلناه. وفي كل موقع، يوضح قسم التحقق أساس أوسمته.",
  "Before the shoot": "قبل التصوير", "On the shoot day": "يوم التصوير", "After the shoot": "بعد التصوير",
  "Nothing goes live without you. We publish only after you sign the agreement and approve the photos.": "لا يُنشر شيء دون موافقتك. ننشر فقط بعد توقيعك الاتفاقية واعتمادك الصور.",
  "You set the rules. Hours, rooms, what can be moved and what's off limits are written into every booking.": "أنت تضع الشروط. الساعات والغرف وما يمكن نقله وما هو ممنوع تُكتب في كل حجز.",
  "Our location manager checks the production in and out.": "يتولى مدير الموقع لدينا تسجيل دخول فريق الإنتاج وخروجه.",
  "Where a location has a refundable deposit, it is settled after the handover report is shared.": "إذا كان للموقع تأمين مسترد، تتم تسويته بعد مشاركة تقرير التسليم.",
  "List your property": "أضف موقعك"
};
let lang = store.get("loc_lang", "en");
const t = (s) => (lang === "ar" && AR[s]) || s;
const fmtSAR = (n) => n == null ? "—" : lang === "ar" ? `${Number(n).toLocaleString("en-US")} ر.س` : `SAR ${Number(n).toLocaleString("en-US")}`;
const fmtDate = (iso) => iso ? new Date(iso + "T12:00").toLocaleDateString(lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  // The button names the other language, in that language, so it reads clearly from either side.
  const lb = $("#langBtn"), other = lang === "ar" ? "en" : "ar";
  lb.lang = other;
  $("#langLabel").textContent = other === "ar" ? "عربي" : "English";
  lb.setAttribute("aria-label", other === "ar" ? "التبديل إلى العربية · Switch to Arabic" : "Switch to English · التبديل إلى الإنجليزية");
  $$("[data-i18n]").forEach((el) => { el.dataset.en ??= el.textContent.trim(); el.textContent = t(el.dataset.en); });
}
// Switching language reloads the page so every part (header, forms, 3D labels) comes up in the new language.
$("#langBtn").addEventListener("click", () => { lang = lang === "ar" ? "en" : "ar"; store.set("loc_lang", lang); location.reload(); });

/* ---------- Shortlist ---------- */
const getSL = () => store.get("loc_shortlist", []);
function toggleSL(id) {
  const sl = getSL(); const i = sl.indexOf(id);
  if (i >= 0) sl.splice(i, 1); else sl.push(id);
  store.set("loc_shortlist", sl); updateSLCount();
  toast(i >= 0 ? "Removed from shortlist" : `Saved to shortlist (${sl.length})`);
  return i < 0;
}
function updateSLCount() { const n = getSL().length; const c = $("#slCount"); c.textContent = n; c.classList.toggle("has", n > 0); }

let toastTimer;
function toast(msg, ms = 2200) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("on"), ms); }
/* Two-step confirm on the button itself: the host page blocks confirm() dialogs. */
function armed(btn, label) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = "1"; btn.dataset.orig = btn.textContent; btn.textContent = label;
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = btn.dataset.orig; } }, 4000);
  return false;
}

/* ---------- Icons ---------- */
const ICON = {
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.2-6 4.2z"/></svg>',
  crew: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.3.3 4 2 4.5 4.9"/></svg>',
  car: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 16v-4l2-5h12l2 5v4z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/></svg>',
  size: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 4h16v16H4z"/><path d="M4 9h5V4"/></svg>'
};

/* ---------- Helpers on listings ---------- */
const imgs = (l, w) => l.images.map((id) => IMG(id, w));
const area = (r) => r.l * r.w;
const largest = (l) => l.rooms.reduce((a, r) => (area(r) > area(a) ? r : a), l.rooms[0]);
const allowsNight = (l) => l.rules.allowed.some((r) => /night/i.test(r)) ? "yes" : l.rules.onRequest.some((r) => /night/i.test(r)) ? "ask" : "no";
const badgeHTML = (codes, flat) => codes.map((b) => `<span class="badge ${flat ? "flat" : ""} b-${b.code}" title="${esc(b.evidence)}">${esc(t(BADGES[b.code]))}</span>`).join("");
const priceLine = (l) => l.pricing.mode === "request" ? `<span class="muted">${t("Rate on request")}</span>` : `<span class="muted">${t("from")}</span> ${fmtSAR(l.pricing.day)}`;
const zoneLabel = { North: "North Riyadh", Central: "Central Riyadh", South: "South Riyadh", East: "East Riyadh", West: "West Riyadh", "North-east": "North-east Riyadh" };

function card(l, crit) {
  const saved = getSL().includes(l.id);
  const showBadges = l.badges.filter((b) => ["NEVER_FILMED", "NEW", "360"].includes(b.code)).slice(0, 2);
  let match = "";
  if (crit && crit.active) {
    const m = fitNotes(l, crit);
    if (m.length) match = `<div class="match ${m.some((x) => x.partial) ? "partial" : ""}">${m.map((x) => esc(x.text)).join(" · ")}</div>`;
  }
  return `<a class="card" href="#/location/${l.id}">
    <div class="card-media">
      <img src="${IMG(l.images[0], 800)}" alt="${esc(l.captions[0])} — ${esc(l.name)}" loading="lazy" width="800" height="600">
      <div class="card-badges">${badgeHTML(showBadges)}</div>
    </div>
    <button class="save" type="button" data-save="${l.id}" aria-pressed="${saved}" aria-label="${saved ? "Remove from" : "Save to"} shortlist">${ICON.save}</button>
    <div class="card-body">
      <div class="card-top"><h3>${esc(l.name)}</h3><span class="price">${priceLine(l)}</span></div>
      <div class="area">${esc(l.area)} · ${esc(l.category)}</div>
      <div class="facts">
        <span>${ICON.crew} ${l.crewMax ?? "—"}</span>
        <span>${ICON.car} ${l.parking}</span>
        <span>${ICON.size} ${Math.round(area(largest(l))).toLocaleString("en-US")} m²</span>
        <span class="mono">${l.id}</span>
      </div>
      ${match}
    </div>
  </a>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-save]");
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const on = toggleSL(b.dataset.save);
  $$(`[data-save="${b.dataset.save}"]`).forEach((x) => {
    x.setAttribute("aria-pressed", on);
    if (x.dataset.label) x.textContent = on ? t("Saved") : t("Save");
  });
});

/* ---------- Search parsing (keyword + rules, no AI) ---------- */
const STOP = new Set("a an the with and or for in at of to under below less than max up sar riyal riyals day per a/day crew people pax persons person private space place location locations need needs looking want some very i we our".split(" "));
const SYN = {
  house: ["villa", "family home", "home"], home: ["villa", "family home"], villa: ["villa"],
  colorful: ["colourful walls"], colourful: ["colourful walls"], retro: ["retro", "80s", "period"], old: ["retro", "period", "old-style grocery", "heritage"], vintage: ["vintage", "retro"],
  grocery: ["old-style grocery", "baqala"], shop: ["shop", "retail"], store: ["shop", "retail"], supermarket: ["shop", "retail"],
  hospital: ["hospital corridor", "clinic"], clinic: ["clinic"], medical: ["medical props", "clinic"], corridor: ["corridor"],
  kitchen: ["commercial-ready kitchen", "modern kitchen"], food: ["food"], warehouse: ["warehouse"], industrial: ["industrial"],
  rooftop: ["rooftop"], roof: ["rooftop"], skyline: ["skyline"], cafe: ["cafe"], café: ["cafe"], coffee: ["coffee shop"],
  office: ["office"], corporate: ["corporate"], hotel: ["hotel"], lobby: ["lobby"], desert: ["desert road"], road: ["road"], car: ["car commercial", "truck access"],
  heritage: ["heritage"], traditional: ["traditional", "heritage"], period: ["period"], barber: ["barber"], salon: ["salon"], modern: ["modern kitchen", "modern family home"],
  "بيت": ["villa", "family home"], "فيلا": ["villa"], "قديم": ["retro", "period"], "ملون": ["colourful walls"], "بقالة": ["old-style grocery"], "مستشفى": ["hospital corridor", "clinic"],
  "عيادة": ["clinic"], "مطبخ": ["commercial-ready kitchen"], "مستودع": ["warehouse"], "سطح": ["rooftop"], "مقهى": ["cafe"], "كافيه": ["cafe"], "مكتب": ["office"], "فندق": ["hotel"],
  "صحراء": ["desert road"], "حلاق": ["barber"], "تراثي": ["heritage"]
};
const AREAS = { north: "North", "north riyadh": "North", central: "Central", south: "South", west: "West", malqa: "North", hittin: "North", olaya: "Central", "شمال": "North", "وسط": "Central", "جنوب": "South", "غرب": "West" };

function parseQuery(q) {
  const out = { keywords: [] };
  let s = " " + q.toLowerCase().replace(/(\d),(\d{3})/g, "$1$2").replace(/\s*(?:\/|per )\s*day\b/g, " ").replace(/[,،]/g, " ").replace(/\s+/g, " ") + " ";
  const num = (x) => { let n = parseFloat(x.replace(/[^\d.]/g, "")); if (/k\b/.test(x)) n *= 1000; return n; };
  let m = s.match(/(?:under|below|less than|max|up to|<|أقل من|تحت)\s*(?:sar|ريال)?\s*([\d.,]+\s*k?)/);
  if (!m) m = s.match(/(?:sar|ريال)\s*([\d.,]+\s*k?)/) || s.match(/([\d.,]+\s*k?)\s*(?:sar|ريال|ر\.س)/);
  if (m) { out.budget = num(m[1]); s = s.replace(m[0], " "); }
  m = s.match(/(\d+)\s*\+?\s*(?:crew|people|pax|persons?|شخص|أشخاص|فرد)/) || s.match(/(?:crew of|crew)\s*(\d+)/);
  if (m) { out.crew = parseInt(m[1], 10); s = s.replace(m[0], " "); }
  if (/\bparking\b|مواقف/.test(s)) { out.parking = true; s = s.replace(/\b(private )?parking\b|مواقف/g, " "); }
  if (/\bnight\b|ليلي/.test(s)) { out.night = true; s = s.replace(/\bnight( shoots?)?\b|ليلي/g, " "); }
  if (/never filmed|unfilmed|untouched|لم يصور/.test(s)) { out.unfilmed = true; s = s.replace(/never filmed|unfilmed|untouched|lم يصور/g, " "); }
  for (const k of Object.keys(AREAS).sort((a, b) => b.length - a.length)) {
    if (s.includes(" " + k + " ")) { out.zone = AREAS[k]; s = s.replace(" " + k + " ", " "); break; }
  }
  out.keywords = s.split(" ").map((w) => w.replace(/[^\p{L}\p{N}-]/gu, "")).filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w));
  return out;
}

function kwHits(l, kws) {
  const hay = (l.name + " " + l.category + " " + l.tags.join(" | ") + " " + l.blurb).toLowerCase();
  let hits = 0;
  for (const k of kws) {
    const terms = [k, ...(SYN[k] || [])];
    if (terms.some((x) => hay.includes(x.toLowerCase()))) hits++;
  }
  return hits;
}

function fitNotes(l, c) {
  const n = [];
  if (c.crew) n.push({ text: `Fits ${c.crew} crew (max ${l.crewMax})` });
  if (c.budget) n.push(l.pricing.mode === "request" ? { text: "Rate on request", partial: true } : { text: `Within ${fmtSAR(c.budget)}` });
  if (c.parking) n.push({ text: `${l.parking} vehicles on site` });
  if (c.night) n.push(allowsNight(l) === "ask" ? { text: "Night on request", partial: true } : { text: "Night allowed" });
  return n;
}

/* ---------- Router ---------- */
const routes = [
  [/^\/?$/, home],
  [/^\/explore$/, explore],
  [/^\/location\/(LOC-\d+)$/, (m) => detail(m)],
  [/^\/preview\/(LOC-\d+)$/, (m) => previewListing(m)],
  [/^\/ops\/listing\/([\w-]+)$/, (m, q) => ops([null, "inventory"], q, m[1])],
  [/^\/collections$/, collections],
  [/^\/collection\/([\w-]+)$/, collection],
  [/^\/shortlist$/, shortlist],
  [/^\/request$/, (p, q) => requestForm(q)],
  [/^\/brief$/, () => briefForm()],
  [/^\/owners$/, () => ownerPage()],
  [/^\/sent$/, (p, q) => sent(q)],
  [/^\/how(?:\/(verify|protect))?$/, (m) => how(m[1] || "")],
  [/^\/ops(?:\/(\w+))?(?:\/([\w-]+))?$/, ops],
  [/^\/crew\/field$/, (m, q) => { if (!(window.TALENT && TALENT.fieldGate())) crew(m, q); }]
];

// Before swapping the page, let go of the focused field: its blur/change handlers can redraw,
// and a redraw in the middle of another one crashes. A redraw asked for mid-redraw waits its turn.
let routing = false;
function route() {
  if (routing) { setTimeout(route); return; }
  const act = document.activeElement;
  if (act && act !== document.body && view.contains(act)) act.blur();
  routing = true;
  try { renderRoute(); } finally { routing = false; }
}
/* Supabase sends people back from an email link with tokens or an error in the address
   ("#access_token=…&type=recovery", "#error=…&error_description=…", sometimes after "#/account/reset").
   Read it, take it out of the address bar and open the right page instead of "not found". */
function authReturn(raw) {
  const at = raw.search(/(?:^|[#&?/])(access_token|error|error_description|error_code)=/);
  if (at < 0) return false;
  const p = new URLSearchParams(raw.slice(at).replace(/^[#&?/]/, ""));
  history.replaceState(null, "", location.pathname + location.search + "#/account/reset");
  if (p.get("error") || p.get("error_code") || p.get("error_description")) { location.hash = "#/account/reset?link=bad"; return true; }
  if (p.get("type") === "recovery" && p.get("access_token") && window.LIVE && LIVE.enabled && LIVE.useRecoveryTokens) {
    view.innerHTML = `<div class="wrap empty"><p class="muted">Checking your reset link…</p></div>`;
    LIVE.useRecoveryTokens(p.get("access_token"), p.get("refresh_token") || "").then((r) => { location.hash = r.error ? "#/account/reset?link=bad" : "#/account/reset"; route(); });
    return true;
  }
  if (p.get("type") !== "recovery") history.replaceState(null, "", location.pathname + location.search + "#/portal");
  route();
  return true;
}
/* Live mode: every Ops page is for One Click staff and admins. The database enforces this too;
   this keeps the screens (and their counts) away from everyone else. Demo mode stays open. */
const opsLocked = () => !!(window.LIVE && LIVE.enabled && !LIVE.isAdmin() && !(window.DB && DB.mode === "live" && DB.me()));
function opsGate() {
  setTitle("Ops — sign in");
  view.innerHTML = `<div class="ops"><div class="ops-main" id="opsMain" style="margin:0 auto"></div></div>`;
  MARKET.opsAdminGate($("#opsMain"), { title: "Ops", sub: "One Click team · staff and admins only", after: route });
}
/* Live mode: the database couldn't be read. Say so and offer a retry instead of a blank page. */
let liveDown = false;
function liveError() {
  setTitle("Couldn't load");
  view.innerHTML = `<div class="wrap empty" role="alert"><h2>We couldn't load the latest data.</h2><p class="muted">Check your connection, then try again.</p><button class="btn btn-ink" type="button" id="liveRetry">Try again</button></div>`;
  $("#liveRetry").addEventListener("click", (e) => { e.target.disabled = true; e.target.textContent = "Loading…"; startLive(); });
}
function renderRoute() {
  if (window.PUBLISH) PUBLISH.sync(fmtDate); // locations published from Ops → Sourcing
  const raw = location.hash.slice(1) || "/";
  if (authReturn(raw)) return;
  if (liveDown) return liveError();
  let [path, qs] = raw.split("?");
  if (path.length > 1) path = path.replace(/\/+$/, ""); // "#/portal/" works like "#/portal"
  const q = new URLSearchParams(qs || "");
  const surface = path.startsWith("/ops") ? "ops" : path.startsWith("/crew") ? "crew" : path.startsWith("/portal") ? "portal" : "discover";
  document.body.className = "surface-" + surface;
  $$(".demo-switch a").forEach((a) => a.classList.toggle("on", a.getAttribute("href").slice(1).split("/")[1] === (surface === "discover" ? "" : surface)));
  $$(".main-nav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + path || (a.getAttribute("href") === "#/market" && /^\/(market|item|supplier)/.test(path)) || (a.getAttribute("href") === "#/library" && path === "/library") || (a.getAttribute("href") === "#/how" && path.startsWith("/how/"))));
  view.onclick = view.onchange = view.onsubmit = null;
  if (surface === "ops" && opsLocked()) { opsGate(); applyLang(); window.scrollTo(0, 0); return; }
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) { fn(m, q); break; }
    if (re === routes[routes.length - 1][0]) notFound();
  }
  applyLang(); updateSLCount();
  if (!window.__keepScroll) window.scrollTo(0, 0);
  window.__keepScroll = false;
}
window.addEventListener("hashchange", route);
// The skip link jumps to the main content; it is not a page of its own.
document.querySelector(".skip")?.addEventListener("click", (e) => { e.preventDefault(); view.setAttribute("tabindex", "-1"); view.focus(); });

function setTitle(s) { document.title = s ? `${s} — LOCATIONATY` : "LOCATIONATY — Filming locations in Riyadh"; }
function notFound() { setTitle("Not found"); view.innerHTML = `<div class="wrap empty"><h2>That page doesn't exist.</h2><p class="muted">It may have moved, or the link was typed wrong.</p><a class="btn" href="#/explore">${t("Explore locations")}</a></div>`; }

/* ---------- Home ---------- */
function home() {
  setTitle("");
  const hero = byId("LOC-0190");
  const newest = [...LOCATIONS].sort((a, b) => b.verified.localeCompare(a.verified)).slice(0, 8);
  const night = COLLECTIONS[0].ids.map(byId);
  const types = [...new Set(LOCATIONS.map((l) => l.category))];
  view.innerHTML = `
  <section class="hero">
    <img class="hero-img" src="${IMG(hero.images[0], 2000)}" alt="Tiled courtyard with arches and an upper gallery" fetchpriority="high" decoding="async">
    <a class="hero-caption" href="#/location/${hero.id}">${hero.id} · ${esc(hero.name)}</a>
    <div class="wrap hero-inner">
      <h1>${t("Filming locations in Riyadh, checked in person.")}</h1>
      <p class="lede">${t("Search by what your scene needs — crew size, budget, rules, room sizes. Then request a scout or a quote, and our team handles the owner.")}</p>
      <form class="search" id="heroSearch" role="search">
        <label class="sr-only" for="hq">Search locations</label>
        <input id="hq" name="q" autocomplete="off" placeholder="${esc(t("e.g. retro house, 20 crew, parking, under SAR 8000"))}">
        <button class="btn btn-ink" type="submit">${t("Search")}</button>
      </form>
      <div class="hero-examples"><span>${t("Try:")}</span>
        ${["hospital corridor with medical props", "warehouse, 50 crew, truck access", "never filmed heritage house", "night rooftop"].map((x) => `<button type="button" data-try="${esc(x)}">${esc(x)}</button>`).join("")}
      </div>
      <div class="hero-actions">
        <a class="btn btn-light" href="#/explore">${t("Explore locations")}</a>
        <a class="btn btn-light" href="#/brief">${t("Send your brief")}</a>
      </div>
    </div>
  </section>

  <section class="wrap">
    <div class="facts-row">
      <div><strong>${t("Checked in person")}</strong><p>${t("Every listing is visited and measured by our field team. The date is on the page.")}</p></div>
      <div><strong>${t("Room sizes, not guesses")}</strong><p>${t("Length, width and ceiling height for each room, with door widths for kit.")}</p></div>
      <div><strong>${t("Rules up front")}</strong><p>${t("What's allowed, what needs approval, and what isn't — before you scout.")}</p></div>
      <div><strong>${t("One team, scout to wrap")}</strong><p>${t("We coordinate the owner, scout, quote and handover report.")}</p></div>
    </div>
  </section>

  <section class="section wrap">
    <div class="section-head"><div><h2>${t("Newly verified")}</h2><p>Sorted by last field visit.</p></div><a class="link arrow" href="#/explore?sort=verified">${t("See all")}</a></div>
    <div class="rail">${newest.map((l) => card(l)).join("")}</div>
  </section>

  <section class="section-tight wrap">
    <div class="section-head"><div><h2>${t("Collections")}</h2><p>Picked by our location team. Each label has a written definition.</p></div><a class="link arrow" href="#/collections">${t("See all")}</a></div>
    <div class="coll-grid">${COLLECTIONS.map(collCard).join("")}</div>
  </section>

  <section class="section wrap">
    <div class="section-head"><div><h2>${t("Riyadh night shoots")}</h2><p>${esc(COLLECTIONS[0].note)}</p></div><a class="link arrow" href="#/collection/night-shoots">${t("View collection")}</a></div>
    <div class="rail">${night.map((l) => card(l)).join("")}</div>
  </section>

  <section class="section-tight wrap rule-top">
    <div class="section-head"><h2>${t("Browse by type")}</h2></div>
    <div class="interpret">${types.map((c) => `<a class="chip" style="padding-inline-end:11px;text-decoration:none" href="#/explore?type=${encodeURIComponent(c)}">${esc(c)} <span class="muted mono">${LOCATIONS.filter((l) => l.category === c).length}</span></a>`).join("")}</div>
  </section>

  <section class="section wrap">
    <div class="section-head"><h2>${t("How it works")}</h2><a class="link arrow" href="#/how">${t("Read how it works")}</a></div>
    <div class="steps">
      <div class="step"><h3>${t("Find a location")}</h3><p>Search by brief or browse. Every listing shows room sizes, power, parking, rules and when it was last checked.</p></div>
      <div class="step"><h3>${t("Request a scout or quote")}</h3><p>Pick dates and crew size. No account needed. You get a reference number straight away.</p></div>
      <div class="step"><h3>${t("Confirm with our team")}</h3><p>We confirm with the owner, send an itemised quote, and run the location on the day — including the handover report.</p></div>
    </div>
  </section>

  ${window.LIB ? LIB.homeSection() : ""}

  <section class="band"><div class="wrap section split">
    <img src="${IMG("photo-1652047567284-66229598070d", 1200)}" alt="Warehouse roof structure" loading="lazy" decoding="async">
    <div>
      <h2 style="font-family:var(--serif);font-size:36px;line-height:1.15">${t("Can't find it? Send us the brief.")}</h2>
      <p class="muted" style="margin:16px 0 28px;font-size:17px">${t("Paste the scene list or treatment. An account manager builds a shortlist from verified inventory and locations we can source.")}</p>
      <div class="hero-actions"><a class="btn btn-light" href="#/brief">${t("Send your brief")}</a><a class="link" style="color:#fff;align-self:center" href="#/owners">${t("List your property")}</a></div>
    </div>
  </div></section>`;

  const go = (q) => { location.hash = "#/explore?" + paramsFromQuery(q).toString(); };
  $("#heroSearch").addEventListener("submit", (e) => { e.preventDefault(); go($("#hq").value.trim()); });
  $$("[data-try]").forEach((b) => b.addEventListener("click", () => go(b.dataset.try)));
}

function collCard(c) {
  const l = byId(c.ids[0]);
  return `<a class="coll" href="#/collection/${c.slug}"><img src="${IMG(l.images[0], 700)}" alt="" loading="lazy" decoding="async"><div><span class="label">${c.ids.length} ${t("locations")}</span><h3 style="margin-top:8px">${esc(t(c.title))}</h3><p>${esc(c.note)}</p><span class="link arrow">${t("View collection")}</span></div></a>`;
}

function paramsFromQuery(q) {
  const p = parseQuery(q); const u = new URLSearchParams();
  if (q) u.set("q", q);
  if (p.keywords.length) u.set("kw", p.keywords.join(" "));
  if (p.budget) u.set("budget", p.budget);
  if (p.crew) u.set("crew", p.crew);
  if (p.parking) u.set("parking", "1");
  if (p.night) u.set("night", "1");
  if (p.unfilmed) u.set("unfilmed", "1");
  if (p.zone) u.set("zone", p.zone);
  return u;
}

/* ---------- Explore ---------- */
function explore(m, q) {
  setTitle(t("Verified locations"));
  const cats = [...new Set(LOCATIONS.map((l) => l.category))];
  const opt = (v, label, cur) => `<option value="${esc(v)}" ${String(cur) === String(v) ? "selected" : ""}>${esc(label)}</option>`;
  view.innerHTML = `
  <div class="wrap explore-head">
    <h1>${t("Verified locations")}</h1>
    <form class="explore-search" id="exSearch" role="search">
      <div class="search"><label class="sr-only" for="eq">Search</label><input id="eq" autocomplete="off" value="${esc(q.get("q") || "")}" placeholder="${esc(t("e.g. retro house, 20 crew, parking, under SAR 8000"))}"><button class="btn btn-ink" type="submit">${t("Search")}</button></div>
    </form>
    <div class="interpret" id="interpret"></div>
    <div class="filters" id="filters">
      <label class="sr-only" for="f-type">${t("Type")}</label>
      <select id="f-type" data-k="type">${opt("", t("Any type"))}${cats.map((c) => opt(c, c, q.get("type"))).join("")}</select>
      <label class="sr-only" for="f-zone">${t("Area")}</label>
      <select id="f-zone" data-k="zone">${opt("", t("Any area"))}${Object.keys(zoneLabel).map((z) => opt(z, zoneLabel[z], q.get("zone"))).join("")}</select>
      <label class="sr-only" for="f-budget">${t("Budget / day")}</label>
      <select id="f-budget" data-k="budget">${opt("", t("Any budget"))}${[3000, 5000, 8000, 10000].map((b) => opt(b, "Up to " + fmtSAR(b), q.get("budget"))).join("")}${q.get("budget") && ![3000, 5000, 8000, 10000].includes(+q.get("budget")) ? opt(q.get("budget"), "Up to " + fmtSAR(q.get("budget")), q.get("budget")) : ""}</select>
      <label class="sr-only" for="f-crew">${t("Crew")}</label>
      <select id="f-crew" data-k="crew">${opt("", t("Any crew size"))}${[10, 20, 40, 60].map((c) => opt(c, c + "+ crew", q.get("crew"))).join("")}${q.get("crew") && ![10, 20, 40, 60].includes(+q.get("crew")) ? opt(q.get("crew"), q.get("crew") + "+ crew", q.get("crew")) : ""}</select>
      <label class="toggle"><input type="checkbox" data-k="parking" ${q.get("parking") ? "checked" : ""}> ${t("Parking on site")}</label>
      <label class="toggle"><input type="checkbox" data-k="night" ${q.get("night") ? "checked" : ""}> ${t("Night shoots")}</label>
      <label class="toggle"><input type="checkbox" data-k="unfilmed" ${q.get("unfilmed") ? "checked" : ""}> ${t("Never filmed")}</label>
      <div class="view-switch" role="group" aria-label="View"><button type="button" data-view="grid">${t("Grid")}</button><button type="button" data-view="map">${t("Map")}</button></div>
    </div>
  </div>
  <div class="wrap">
    <div class="results-meta"><span id="count" aria-live="polite"></span>
      <label>Sort <select id="sort">${opt("rec", t("Recommended"), q.get("sort"))}${opt("price", t("Price: low to high"), q.get("sort"))}${opt("crew", t("Crew capacity"), q.get("sort"))}${opt("verified", t("Recently verified"), q.get("sort"))}</select></label>
    </div>
    <div id="results"></div>
  </div>`;

  let state = Object.fromEntries(q.entries());
  const sync = () => {
    const u = new URLSearchParams(Object.entries(state).filter(([, v]) => v !== "" && v != null));
    history.replaceState(null, "", "#/explore" + (u.toString() ? "?" + u : ""));
    renderResults(state);
  };
  $$("#filters [data-k]").forEach((el) => el.addEventListener("change", () => {
    const k = el.dataset.k; state[k] = el.type === "checkbox" ? (el.checked ? "1" : "") : el.value;
    if (el.tagName === "SELECT") el.classList.toggle("set", !!el.value);
    sync();
  }));
  $$("#filters select").forEach((s) => s.classList.toggle("set", !!s.value));
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; sync(); });
  $$("[data-view]").forEach((b) => b.addEventListener("click", () => { state.view = b.dataset.view === "map" ? "map" : ""; sync(); }));
  $("#exSearch").addEventListener("submit", (e) => {
    e.preventDefault();
    const keep = { view: state.view, sort: state.sort, type: state.type };
    state = { ...Object.fromEntries(paramsFromQuery($("#eq").value.trim()).entries()), ...Object.fromEntries(Object.entries(keep).filter(([, v]) => v)) };
    $$("#filters [data-k]").forEach((el) => { const v = state[el.dataset.k] || ""; if (el.type === "checkbox") el.checked = !!v; else { if (v && !$(`option[value="${v}"]`, el)) el.insertAdjacentHTML("beforeend", `<option value="${esc(v)}">${el.dataset.k === "crew" ? v + "+ crew" : "Up to " + fmtSAR(v)}</option>`); el.value = v; el.classList.toggle("set", !!v); } });
    sync();
  });
  view.onclick = (e) => {
    const rm = e.target.closest("[data-rm]");
    if (rm) {
      const k = rm.dataset.rm;
      if (k === "*") state = { view: state.view, sort: state.sort };
      else if (k.startsWith("kw:")) { state.kw = (state.kw || "").split(" ").filter((w) => w !== k.slice(3)).join(" "); }
      else state[k] = "";
      if (k === "*" || !k.startsWith("kw:")) $("#eq").value = k === "*" ? "" : $("#eq").value;
      $$("#filters [data-k]").forEach((el) => { const v = state[el.dataset.k] || ""; if (el.type === "checkbox") el.checked = !!v; else { el.value = v; el.classList.toggle("set", !!v); } });
      sync();
    }
  };
  renderResults(state);
}

function filterLocations(s) {
  const kws = (s.kw || "").split(" ").filter(Boolean);
  let list = LOCATIONS.filter((l) =>
    (!s.type || l.category === s.type) &&
    (!s.zone || l.zone === s.zone) &&
    (!s.budget || l.pricing.mode === "request" || l.pricing.day <= +s.budget) &&
    (!s.crew || l.crewMax >= +s.crew) &&
    (!s.parking || l.parking >= 3) &&
    (!s.night || allowsNight(l) !== "no") &&
    (!s.unfilmed || l.badges.some((b) => b.code === "NEVER_FILMED")));
  let relaxed = false;
  if (kws.length) {
    const scored = list.map((l) => ({ l, h: kwHits(l, kws) }));
    const hit = scored.filter((x) => x.h > 0);
    if (hit.length) list = hit.sort((a, b) => b.h - a.h).map((x) => x.l); else relaxed = list.length > 0;
  }
  const sorters = { price: (a, b) => (a.pricing.day ?? 1e9) - (b.pricing.day ?? 1e9), crew: (a, b) => b.crewMax - a.crewMax, verified: (a, b) => b.verified.localeCompare(a.verified) };
  if (sorters[s.sort]) list = [...list].sort(sorters[s.sort]);
  return { list, relaxed, kws };
}

function renderResults(s) {
  const { list, relaxed, kws } = filterLocations(s);
  const crit = { active: !!(s.crew || s.budget || s.parking || s.night), crew: +s.crew || 0, budget: +s.budget || 0, parking: !!s.parking, night: !!s.night };
  const chips = [];
  if (s.budget) chips.push(["budget", `≤ ${fmtSAR(s.budget)} / day`]);
  if (s.crew) chips.push(["crew", `${s.crew}+ crew`]);
  if (s.parking) chips.push(["parking", t("Parking on site")]);
  if (s.night) chips.push(["night", t("Night shoots")]);
  if (s.unfilmed) chips.push(["unfilmed", t("Never filmed")]);
  if (s.zone) chips.push(["zone", zoneLabel[s.zone]]);
  if (s.type) chips.push(["type", s.type]);
  const kwChips = kws.map((k) => `<span class="chip kw">“${esc(k)}”<button type="button" data-rm="kw:${esc(k)}" aria-label="Remove ${esc(k)}">×</button></span>`).join("");
  $("#interpret").innerHTML = chips.length || kws.length ? `<span class="muted">${t("Read as:")}</span>${chips.map(([k, v]) => `<span class="chip">${esc(v)}<button type="button" data-rm="${k}" aria-label="Remove ${esc(v)}">×</button></span>`).join("")}${kwChips}<button class="link small" type="button" data-rm="*">${t("Clear all")}</button>` : "";
  $("#count").textContent = `${list.length} ${list.length === 1 ? t("location") : t("locations")}${relaxed ? ` — no exact match for “${kws.join(" ")}”, showing places that meet your other criteria` : ""}`;
  $$("[data-view]").forEach((b) => b.setAttribute("aria-pressed", (s.view === "map") === (b.dataset.view === "map")));

  const res = $("#results");
  if (!list.length) {
    res.innerHTML = `<div class="empty"><h2>Nothing matches all of that yet.</h2><p class="muted">Try removing a filter — crew size and budget usually narrow it most. Or send us the brief: we source locations that aren't listed yet.</p><div class="hero-actions"><button class="btn" type="button" data-rm="*">${t("Clear all")}</button><a class="btn btn-ink" href="#/brief?from=search&q=${encodeURIComponent(s.q || "")}">${t("Send your brief")}</a></div></div>`;
    return;
  }
  if (s.view === "map") {
    res.innerHTML = `<div class="map-layout"><div><div class="map-box">${mapSVG(list)}</div><p class="map-note">Schematic map. Homes are shown as an approximate area; exact addresses are shared after a booking is confirmed.</p></div><div class="map-list">${list.map((l) => `<a class="map-item" href="#/location/${l.id}" data-pin="${l.id}"><img src="${IMG(l.images[0], 300)}" alt="" loading="lazy" decoding="async"><div><h3>${esc(l.name)}</h3><div class="small muted">${esc(l.area)} · ${esc(l.category)}</div><div class="small" style="margin-top:6px">${priceLine(l)}</div><div class="small muted">${l.crewMax ?? "—"} crew · ${l.parking} vehicles</div></div></a>`).join("")}</div></div>`;
    const hl = (id, on) => { $$(`[data-pin="${id}"]`).forEach((x) => x.classList.toggle("hl", on)); };
    $$("[data-pin]", res).forEach((el) => { el.addEventListener("mouseenter", () => hl(el.dataset.pin, true)); el.addEventListener("mouseleave", () => hl(el.dataset.pin, false)); });
    $$(".pin", res).forEach((p) => p.addEventListener("click", () => { location.hash = "#/location/" + p.dataset.pin; }));
  } else {
    res.innerHTML = `<div class="grid">${list.map((l) => card(l, crit)).join("")}</div>
      <div class="empty" style="padding-top:64px"><h2 style="font-size:22px">Not quite right?</h2><p class="muted">We list a fraction of what we can source. Send the brief and an account manager will come back with options.</p><a class="btn" href="#/brief">${t("Send your brief")}</a></div>`;
  }
}

function mapSVG(list) {
  const districts = [["Al Narjis", 430, 70], ["Al Malqa", 395, 128], ["Hittin", 250, 145], ["Al Nakheel", 330, 205], ["Al Aqiq", 380, 262], ["Al Olaya", 470, 335], ["Al Wurud", 410, 290], ["Al Sulimaniyah", 560, 310], ["Al Murabba", 500, 440], ["Al Hamra", 650, 300], ["Al Sulay", 600, 600], ["Al Thumamah", 800, 80]];
  const pins = list.map((l) => {
    const { x, y } = l.map;
    return `<g class="pin" data-pin="${l.id}" tabindex="0" role="link" aria-label="${esc(l.name)}">
      ${l.privateAddress ? `<circle class="area" cx="${x + 6}" cy="${y - 4}" r="44"/>` : ""}
      <circle class="dot" cx="${x}" cy="${y}" r="10"/>
      <text x="${x + 16}" y="${y - 12}">${esc(l.name.split(",")[0])}</text></g>`;
  }).join("");
  return `<svg viewBox="0 0 1000 700" role="img" aria-label="Schematic map of Riyadh with ${list.length} locations">
    <rect width="1000" height="700" fill="#ebe7de"/>
    <path d="M120 0 C 170 120, 110 220, 165 330 S 150 560, 220 700" fill="none" stroke="#cbd8d4" stroke-width="16"/>
    <g fill="none" stroke="#fff" stroke-linecap="round">
      <path d="M465 20 L 470 680" stroke-width="7"/>
      <path d="M180 190 C 400 200, 600 195, 860 185" stroke-width="6"/>
      <path d="M720 120 C 705 300, 700 450, 690 640" stroke-width="6"/>
      <path d="M190 470 C 400 430, 560 410, 900 380" stroke-width="5"/>
      <path d="M250 560 C 450 540, 650 545, 860 520" stroke-width="5"/>
      <path d="M470 335 L 800 120" stroke-width="4"/>
    </g>
    <g font-family="IBM Plex Sans, sans-serif" font-size="15" fill="#8b928f" letter-spacing=".06em">
      <text x="478" y="640">KING FAHD RD</text><text x="760" y="176">NORTHERN RING RD</text><text x="708" y="470" transform="rotate(-88 708 470)">EASTERN RING RD</text><text x="120" y="660" fill="#9fb4ae">WADI HANIFAH</text>
      ${districts.map(([n, x, y]) => `<text x="${x}" y="${y}" font-size="15" fill="#a19e95">${n.toUpperCase()}</text>`).join("")}
    </g>
    ${pins}
    <g transform="translate(900 650)" font-family="IBM Plex Sans" font-size="11" fill="#52616b"><path d="M0 -26 L6 -10 L0 -14 L-6 -10Z" fill="#52616b"/><text x="-4" y="2">N</text></g>
  </svg>`;
}

/* ---------- Listing detail ---------- */
function detail(m, override) {
  const l = override || byId(m[1]);
  if (!l) return notFound();
  setTitle(l.name);
  const saved = getSL().includes(l.id);
  const big = largest(l);
  const p = l.pricing;
  const similar = LOCATIONS.filter((x) => x.id !== l.id).map((x) => ({ x, s: (x.category === l.category ? 3 : 0) + x.tags.filter((tg) => l.tags.includes(tg)).length + (x.zone === l.zone ? 1 : 0) })).sort((a, b) => b.s - a.s).slice(0, 3).map((o) => o.x);
  const g = l.images.slice(0, 5);

  view.innerHTML = `
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/explore">${t("Verified locations")}</a><span>/</span><a href="#/explore?type=${encodeURIComponent(l.category)}">${esc(l.category)}</a><span>/</span><span class="mono">${l.id}</span></nav>
    <div class="gallery">${g.slice(0, 3).map((id, i) => `<button type="button" data-lb="${i}" aria-label="Open photo: ${esc(l.captions[i])}"><img src="${IMG(id, i === 0 ? 1400 : 700)}" alt="${esc(l.captions[i])}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>${i === 2 ? `<span class="more">All ${l.images.length} photos${l.badges.some((b) => b.code === "360") ? " · 360" : ""}</span>` : ""}</button>`).join("")}</div>

    <div class="detail">
      <article>
        <div class="detail-badges">${badgeHTML(l.badges, true)}</div>
        <h1 style="margin-top:14px">${esc(l.name)}</h1>
        <div class="detail-sub"><span>${esc(l.area)}, ${zoneLabel[l.zone]}</span><span>·</span><span>${esc(l.category)}</span><span>·</span><span>${esc(l.setting)}</span><span class="mono">${l.id}</span></div>
        <div class="keyfacts">
          <div><b>${l.crewMax ?? "—"}</b><span>${t("Max crew")}</span></div>
          <div><b>${l.parking}</b><span>${t("Vehicles on site")}</span></div>
          <div><b>${Math.round(area(big)).toLocaleString("en-US")} m²</b><span>${t("Largest space")} · ${esc(big.name)}</span></div>
          <div><b style="font-size:16px;line-height:1.35;padding-top:4px">${esc(l.power.split(",")[0])}</b><span>${t("Power")}</span></div>
        </div>
        <p class="lead">${esc(l.blurb)}</p>

        <section class="block"><h2>${t("Production facts")}</h2><p class="note">Checked on site ${fmtDate(l.verified)}.</p>
          <dl class="dl">
            <dt>Power</dt><dd>${esc(l.power)}</dd>
            <dt>Access & loading</dt><dd>${esc(l.access)}</dd>
            <dt>Parking</dt><dd>${l.parking} vehicles on site</dd>
            <dt>Restrooms</dt><dd>${l.restrooms || "None — bring facilities"}</dd>
            <dt>Hair & make-up</dt><dd>${esc(l.makeup)}</dd>
            <dt>Holding</dt><dd>${esc(l.holding)}</dd>
            <dt>Noise</dt><dd>${esc(l.noise)}</dd>
            <dt>Daylight</dt><dd>${esc(l.daylight)}</dd>
            <dt>Air conditioning</dt><dd>${esc(l.ac)}</dd>
          </dl>
        </section>

        <section class="block"><h2>${t("Rooms and measurements")}</h2><p class="note">${l.sourced ? "Each size is labelled with how it was measured. Only \u201cMeasured on site\u201d sizes are shoot-critical; ask us for a measured floor plan." : `Measured by the LOCATIONATY field team, ${fmtDate(l.verified)}. Laser measure, ±2 cm.`}</p>
          <table class="table"><thead><tr><th>Space</th><th class="num">L × W (m)</th><th class="num">Area</th><th class="num">Ceiling</th><th>Doors / access</th></tr></thead>
          <tbody>${l.rooms.map((r, i) => `<tr data-room="${i}"><td>${esc(r.name)}</td><td class="num">${r.l > 999 ? (r.l / 1000) + " km" : r.l.toFixed(1)} × ${r.w.toFixed(1)}</td><td class="num">${r.l > 999 ? "—" : Math.round(area(r)).toLocaleString("en-US") + " m²"}</td><td class="num">${r.h ? r.h.toFixed(1) + " m" : "open"}</td><td>${esc(r.doors)}${r.basis && window.PUBLISH ? ` <span class="tag ${r.basis === "measured_on_site" ? "green" : "amber"}">${PUBLISH.BASIS_NOTE[r.basis]}</span>` : ""}</td></tr>`).join("")}</tbody></table>
          ${roomPlan(l)}
        </section>

        ${l.sourced ? `<section class="block"><h2>${t("What's allowed")}</h2><p class="note">Agreed with the owner. Anything not listed — ask us before the scout.</p>
          ${[["Access and rules", l.rulesText], ["Best for", l.suitability], ["Availability", l.availability]].filter(([, v]) => v).map(([h, v]) => `<h3 class="small" style="margin-top:12px">${esc(h)}</h3><p>${esc(v)}</p>`).join("") || `<p class="muted">Ask us.</p>`}
        </section>` : `<section class="block"><h2>${t("What's allowed")}</h2><p class="note">Agreed with the owner. Anything not listed — ask us before the scout.</p>
          <div class="rules">
            <div class="ok"><h3>${t("Allowed")}</h3><ul>${l.rules.allowed.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>
            <div class="ask"><h3>${t("On request")}</h3><ul>${l.rules.onRequest.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>
            <div class="no"><h3>${t("Not allowed")}</h3><ul>${l.rules.notAllowed.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>
          </div>
        </section>`}

        <section class="block"><h2>${t("Verification")}</h2><p class="note">What each label on this page is based on.</p>
          <div class="evidence">${l.badges.map((b) => `<div><span>${badgeHTML([b], true)}</span><span>${esc(b.evidence)}</span></div>`).join("")}
            <div><span class="small muted">Filmed through us</span><span>${l.filmedCount ? l.filmedCount + " production" + (l.filmedCount > 1 ? "s" : "") : "None yet"}</span></div>
          </div>
        </section>

        <section class="block"><h2>${t("Location and privacy")}</h2>
          <p>${l.privateAddress ? `This is a private home. We show the neighbourhood only — <b>${esc(l.area)}, ${zoneLabel[l.zone]}</b>. The exact address and owner contact are shared with the confirmed production after booking.` : `${esc(l.area)}, ${zoneLabel[l.zone]}. The full address is shared when your scout is confirmed.`}</p>
          <p class="muted small">Cancellation: ${esc(l.cancellation)}</p>
        </section>
      </article>

      <aside>
        <div class="panel">
          ${p.mode === "request" ? `<div class="amount">${t("Rate on request")}</div><p class="from" style="margin-top:6px">Rate depends on date and hours. We'll quote within the itemised format below.</p>` : `<div class="from">${t("from")}</div><div class="amount">${fmtSAR(p.day)} <small>${t("/ day")}</small></div>`}
          <div class="rows">
            ${p.half ? `<div><span>${t("Half day")}</span><span>${fmtSAR(p.half)}</span></div>` : ""}
            ${p.overtimeHr ? `<div><span>${t("Overtime / hour")}</span><span>${fmtSAR(p.overtimeHr)}</span></div>` : ""}
            ${p.minHours ? `<div><span>${t("Minimum")}</span><span>${p.minHours} hours</span></div>` : ""}
            ${p.deposit ? `<div><span>${t("Refundable deposit")}</span><span>${fmtSAR(p.deposit)}</span></div>` : ""}
            <div><span>${t("VAT")}</span><span>15%, added on quote</span></div>
          </div>
          <div class="actions">
            <a class="btn btn-teal btn-block" href="#/request?type=scout&ids=${l.id}">${t("Request a scout")}</a>
            <a class="btn btn-block" href="#/request?type=quote&ids=${l.id}">${t("Request a quote")}</a>
          </div>
          <div class="secondary">
            <button class="link" type="button" data-save="${l.id}" data-label="1">${saved ? t("Saved") : t("Save")}</button>
            <a class="link" href="#/shortlist">${t("Compare")}</a>
            <button class="link" type="button" id="shareBtn">${t("Share")}</button>
            <a class="link" href="#/request?type=availability&ids=${l.id}">${t("Check availability")}</a>
          </div>
          <p class="fine">Prices are indicative until the owner confirms your dates. Quotes list the location fee, LOCATIONATY service fee, crew and VAT separately.</p>
        </div>
      </aside>
    </div>

    <section class="section-tight rule-top" style="padding-bottom:96px">
      <div class="section-head"><h2>${t("Similar locations")}</h2></div>
      <div class="grid">${similar.map((x) => card(x)).join("")}</div>
    </section>
  </div>

  <div class="mobile-cta">
    <div class="p">${p.mode === "request" ? `<b>${t("Rate on request")}</b>` : `${t("from")} <b>${fmtSAR(p.day)}</b>`}</div>
    <a class="btn btn-teal" href="#/request?type=scout&ids=${l.id}">${t("Request a scout")}</a>
  </div>

  <div class="lightbox" id="lb" hidden role="dialog" aria-modal="true" aria-label="Photos">
    <div class="lb-top"><span id="lbCount"></span><button class="icon-btn" type="button" id="lbClose" aria-label="Close">×</button></div>
    <div class="lb-stage"><button class="lb-nav lb-prev" type="button" aria-label="Previous">‹</button><img id="lbImg" alt=""><button class="lb-nav lb-next" type="button" aria-label="Next">›</button></div>
    <div class="lb-cap" id="lbCap"></div>
  </div>`;

  $("#shareBtn").addEventListener("click", () => copy(location.href.split("#")[0] + "#/location/" + l.id, "Link copied — it shows public details only"));
  lightbox(l);
}

/* Space visualiser: rooms in 3D (true length, width and ceiling height) or as a floor plan,
   with a 1.75 m person and a 4.5 m car for scale. Hover or tap a room for what fits. */
function roomPlan(l) {
  const rooms = l.rooms.map((r, i) => ({ ...r, i })).filter((r) => r.l < 100);
  if (!rooms.length) return "";
  wireSpace();
  const C = Math.cos(Math.PI / 6), S = .5, GAP = 2.2, f2 = (v) => v.toFixed(2);
  const big = rooms.reduce((a, r) => (r.l * r.w > a.l * a.w ? r : a), rooms[0]);
  const fs = Math.max(.42, Math.min(1.1, Math.max(...rooms.map((r) => r.l + r.w)) / 34));   // same label size in every tile
  // One tile per room, all drawn at the same metres-to-pixels scale (sized in the browser).
  const tiles = rooms.map((r, k) => {
    const { l: L, w: W } = r, H = r.h || 0;
    const iso = (x, y, z) => [(x - z) * C, (x + z) * S - y];
    const P = (arr) => arr.map((q) => iso(...q).map(f2).join(",")).join(" ");
    const ln = (p1, p2, cls) => { const [a1, b1] = iso(...p1), [a2, b2] = iso(...p2); return `<line class="${cls}" x1="${f2(a1)}" y1="${f2(b1)}" x2="${f2(a2)}" y2="${f2(b2)}"/>`; };
    const tx = (p, txt, dx, dy) => { const [x, y] = iso(...p); return `<text class="sp-dim" x="${f2(x + dx)}" y="${f2(y + dy)}">${txt}</text>`; };
    let grid = ""; for (let i = 1; i < L; i++) grid += ln([i, 0, 0], [i, 0, W], ""); for (let i = 1; i < W; i++) grid += ln([0, 0, i], [L, 0, i], "");
    const walls = H ? `<polygon class="sp-wall-b" points="${P([[0, 0, 0], [L, 0, 0], [L, H, 0], [0, H, 0]])}"/><polygon class="sp-wall-l" points="${P([[0, 0, 0], [0, 0, W], [0, H, W], [0, H, 0]])}"/>` : "";
    const ceil = H ? `<polyline class="sp-ceil" points="${P([[0, H, W], [L, H, W], [L, H, 0]])}"/>${ln([L, 0, W], [L, H, W], "sp-ceil")}${ln([0, 0, W], [0, H, W], "sp-ceil")}${ln([L, 0, 0], [L, H, 0], "sp-ceil")}${tx([L, H / 2, W], `${H} m`, fs * 1.6, 0)}` : "";
    let person = "";
    if (k === 0) { const px = Math.min(1.3, L / 2), pz = Math.max(.7, W - .9), [bx, by] = iso(px, 0, pz), [, ty] = iso(px, 1.75, pz), u = (by - ty) / 10;
      person = `<g class="sp-person" transform="translate(${f2(bx)},${f2(ty)})"><circle cx="0" cy="${f2(u * .9)}" r="${f2(u * .85)}"/><path d="M${f2(-u * 1.5)} ${f2(u * 2.2)}h${f2(u * 3)}l${f2(u * .7)} ${f2(u * 3.4)}h${f2(-u * .9)}l${f2(-u * .4)} ${f2(-u * 2)}v${f2(u * 6.2)}h${f2(-u * 1.1)}v${f2(-u * 3.6)}h${f2(-u * .2)}v${f2(u * 3.6)}h${f2(-u * 1.1)}v${f2(-u * 6.2)}l${f2(-u * .4)} ${f2(u * 2)}h${f2(-u * .9)}z"/></g>`; }
    const ext = [[0, 0, 0], [L, 0, 0], [0, 0, W], [L, 0, W], [0, H, 0], [L, H, 0], [0, H, W]].map((q) => iso(...q));
    const xs = ext.map((q) => q[0]), ys = ext.map((q) => q[1]), pad = fs * 1.2;
    const vx = Math.min(...xs) - pad, vy = Math.min(...ys) - pad, vw = Math.max(...xs) - vx + pad + (H ? fs * 3.2 : 0), vh = Math.max(...ys) - vy + pad + fs * 1.6;
    return `<figure class="sp-cell" data-bw="${f2(vw)}"><svg viewBox="${f2(vx)} ${f2(vy)} ${f2(vw)} ${f2(vh)}" style="font-size:${fs}px" role="group" aria-label="${esc(r.name)} in 3D">
      <g class="sp-room" data-room="${r.i}" tabindex="0" role="button" aria-label="${esc(r.name)}">${walls}<polygon class="sp-floor" points="${P([[0, 0, 0], [L, 0, 0], [L, 0, W], [0, 0, W]])}"/><g class="sp-grid">${grid}</g>${ceil}${person}
      ${tx([L / 2, 0, W], `${L} m`, 0, fs * 1.5)}${tx([L, 0, W / 2], `${W} m`, fs * 1.4, fs * 1.0)}</g></svg>
      <figcaption data-room="${r.i}"><b>${esc(r.name)}</b><span>${L}×${W} m · ${Math.round(area(r))} m²${H ? "" : " · open air"}</span></figcaption></figure>`;
  }).join("");
  const isoSVG = `<div class="sp-iso">${tiles}</div>`;

  // Floor plan: top-down on a 1 m grid, with a car for scale.
  let px = 0; const plan = rooms.map((r) => { const o = px; px += r.l + GAP; return { ...r, ox: o }; });
  const maxW = Math.max(...rooms.map((r) => r.w)), pw = Math.max(px - GAP, 6);
  const pfs = Math.max(.45, Math.min(1.3, pw / 46)), fits = (r) => r.name.length * pfs * .56 < r.l * .92;
  const below = plan.filter((r) => !fits(r)).length, carY = maxW + pfs * (below ? 4.2 : 1.6) + .6, ph = carY + 3.2;
  let pgrid = ""; for (let x = 0; x <= Math.ceil(pw); x++) pgrid += `<line class="${x % 5 ? "" : "maj"}" x1="${x}" y1="-1" x2="${x}" y2="${ph}"/>`; for (let y = -1; y <= Math.ceil(ph); y++) pgrid += `<line class="${y % 5 ? "" : "maj"}" x1="-1" y1="${y}" x2="${pw + 1}" y2="${y}"/>`;
  let alt = 0;
  const planRooms = plan.map((r) => {
    const cx = r.ox + r.l / 2, inside = fits(r), row = inside ? 0 : alt++ % 2;
    const label = inside ? `<text class="sp-name" x="${cx}" y="${r.w / 2 - pfs * .15}">${esc(r.name)}</text><text class="sp-sub" x="${cx}" y="${r.w / 2 + pfs * 1.05}">${r.l}×${r.w} m · ${Math.round(area(r))} m²</text>`
      : `<text class="sp-sub" x="${cx}" y="${r.w / 2 + pfs * .35}">${Math.round(area(r))} m²</text><line class="sp-lead" x1="${cx}" y1="${r.w}" x2="${cx}" y2="${maxW + pfs * (1 + row * 1.3)}"/><text class="sp-name" x="${cx}" y="${maxW + pfs * (1.9 + row * 1.3)}">${esc(r.name)}</text>`;
    return `<g class="sp-room" data-room="${r.i}" tabindex="0" role="button" aria-label="${esc(r.name)}"><rect class="sp-floor" x="${r.ox}" y="0" width="${r.l}" height="${r.w}" rx=".15"/>${label}<text class="sp-dim" x="${cx}" y="${-pfs * .5}">${r.l} m</text></g>`;
  }).join("");
  const car = `<g class="sp-car" transform="translate(0,${carY})"><rect width="4.5" height="1.8" rx=".45"/><rect class="w" x="2.9" y=".22" width=".75" height="1.36" rx=".18"/><rect class="w" x=".55" y=".3" width=".55" height="1.2" rx=".15"/><text class="sp-dim" x="5.1" y="1.15" style="text-anchor:start">Car, 4.5 m</text></g>`;
  const planSVG = `<svg class="sp-plan" viewBox="${-1.2} ${-pfs * 2.2} ${pw + 6} ${ph + pfs * 2.6}" role="group" aria-label="Floor plan drawn to scale" style="font-size:${pfs}px"><g class="sp-pgrid">${pgrid}</g>${planRooms}${car}</svg>`;

  const info = rooms.map((r) => { const a = area(r); return { i: r.i, name: r.name, area: Math.round(a), crew: Math.max(2, Math.floor(a / 2.5)), h: r.h, doors: r.doors || "" }; });
  return `<div class="sp" data-view="iso" data-rooms="${esc(JSON.stringify(info))}" data-active="${big.i}">
    <div class="sp-head"><div><span class="label">Space to scale</span><p class="muted small" style="margin:4px 0 0">Every room at true size. Hover or tap a room to see what fits.</p></div>
      <div class="sp-tabs" role="tablist"><button type="button" class="on" data-sp-view="iso" role="tab" aria-selected="true">3D view</button><button type="button" data-sp-view="plan" role="tab" aria-selected="false">Floor plan</button></div></div>
    <div class="sp-stage">${isoSVG}${planSVG}</div>
    <div class="sp-info" aria-live="polite"></div>
  </div>`;
}
let spWired = false;
function wireSpace() {
  if (spWired) return; spWired = true;
  const activate = (sp, i) => {
    const info = JSON.parse(sp.dataset.rooms || "[]").find((r) => String(r.i) === String(i)); if (!info) return;
    sp.dataset.active = i;
    const page = sp.closest(".block") || document;
    page.querySelectorAll("[data-room]").forEach((el) => el.classList.toggle("on", el.dataset.room === String(i)));
    const clear = info.h ? `${info.h} m ceiling · ${Math.max(0, info.h - .8).toFixed(1)} m clear above a 2 m crew` : "Open air · no height limit for cranes or drones";
    sp.querySelector(".sp-info").innerHTML = `<b>${esc(info.name)}</b><span><i>${info.area.toLocaleString("en-US")} m²</i>floor area</span><span><i>≈ ${info.crew}</i>crew with kit</span><span><i>${esc(clear.split(" · ")[0])}</i>${esc(clear.split(" · ")[1] || "")}</span>${info.doors ? `<span><i>${esc(info.doors)}</i>door / access</span>` : ""}`;
  };
  const pick = (e) => {
    const el = e.target.closest?.("[data-room]"); if (!el) return;
    const sp = el.closest(".sp") || el.closest(".block")?.querySelector(".sp"); if (sp) activate(sp, el.dataset.room);
  };
  document.addEventListener("pointerover", pick); document.addEventListener("focusin", pick); document.addEventListener("click", (e) => {
    pick(e);
    const b = e.target.closest?.("[data-sp-view]"); if (!b) return;
    const sp = b.closest(".sp"); sp.dataset.view = b.dataset.spView;
    sp.querySelectorAll("[data-sp-view]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
  });
  // Same scale for every tile: rows of up to 3 rooms, the widest row fills the box.
  const fit = (sp) => {
    const box = sp.querySelector(".sp-iso"); if (!box) return;
    const cells = [...box.querySelectorAll(".sp-cell")], W = box.clientWidth - 2, gap = 14, per = cells.length > 4 ? 3 : cells.length;
    let k = Infinity;
    for (let i = 0; i < cells.length; i += per) { const row = cells.slice(i, i + per), sum = row.reduce((a, c) => a + +c.dataset.bw, 0); k = Math.min(k, (W - gap * (row.length - 1)) / sum); }
    k = Math.min(k, 26);                                    // don't blow tiny rooms up past ~26 px per metre
    cells.forEach((c) => { c.style.width = `${Math.max(60, +c.dataset.bw * k)}px`; });
  };
  const ro = new ResizeObserver((es) => es.forEach((e) => fit(e.target.closest(".sp"))));
  new MutationObserver(() => document.querySelectorAll(".sp:not([data-init])").forEach((sp) => { sp.dataset.init = "1"; fit(sp); ro.observe(sp.querySelector(".sp-stage")); activate(sp, sp.dataset.active); })).observe(document.body, { childList: true, subtree: true });
}

function lightbox(l) {
  const lb = $("#lb"); let i = 0; let last;
  const show = () => { $("#lbImg").src = IMG(l.images[i], 2000); $("#lbImg").alt = l.captions[i]; $("#lbCap").textContent = l.captions[i]; $("#lbCount").textContent = `${i + 1} / ${l.images.length}`; };
  const open = (n) => { last = document.activeElement; i = n; show(); lb.hidden = false; $("#lbClose").focus(); document.body.style.overflow = "hidden"; };
  const close = () => { lb.hidden = true; document.body.style.overflow = ""; last && last.focus(); };
  $$("[data-lb]").forEach((b) => b.addEventListener("click", () => open(+b.dataset.lb)));
  $("#lbClose").addEventListener("click", close);
  $(".lb-prev").addEventListener("click", () => { i = (i - 1 + l.images.length) % l.images.length; show(); });
  $(".lb-next").addEventListener("click", () => { i = (i + 1) % l.images.length; show(); });
  lb.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") $(document.documentElement.dir === "rtl" ? ".lb-prev" : ".lb-next").click();
    if (e.key === "ArrowLeft") $(document.documentElement.dir === "rtl" ? ".lb-next" : ".lb-prev").click();
  });
}

function copy(text, msg) {
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(msg), () => toast("Copy this link: " + text, 8000));
}

/* ---------- Collections ---------- */
function collections() {
  setTitle("Collections");
  view.innerHTML = `<div class="wrap"><div class="page-head"><h1>${t("Collections")}</h1><p>Hand-picked by our location team. A label like “Never filmed” means no known commercial booking through LOCATIONATY, as declared by the owner.</p></div>
    <div class="coll-grid" style="padding-block:32px 96px">${COLLECTIONS.map(collCard).join("")}</div></div>`;
}
function collection(m) {
  const c = COLLECTIONS.find((x) => x.slug === m[1]);
  if (!c) return notFound();
  setTitle(c.title);
  view.innerHTML = `<div class="wrap"><div class="page-head"><span class="label">${t("Collections")}</span><h1 style="margin-top:8px">${esc(t(c.title))}</h1><p>${esc(c.note)}</p></div>
    <div class="grid" style="padding-block:32px 96px">${c.ids.map(byId).map((l) => card(l)).join("")}</div></div>`;
}

/* ---------- Shortlist & compare ---------- */
function shortlist(m, q) {
  setTitle("Shortlist");
  const shared = q.get("ids");
  const ids = shared ? shared.split(",").filter(byId) : getSL();
  const list = ids.map(byId).filter(Boolean);
  if (!list.length) {
    view.innerHTML = `<div class="wrap"><div class="page-head"><h1>${t("Your shortlist")}</h1></div><div class="empty"><h2>Nothing saved yet.</h2><p class="muted">Use the bookmark on any location to save it here. You can compare up to four side by side and send one request for all of them. No account needed — it's kept in this browser.</p><a class="btn btn-ink" href="#/explore">${t("Explore locations")}</a></div></div>`;
    return;
  }
  const cmp = list.slice(0, 4);
  const best = (fn, hi = true) => { const v = cmp.map(fn).filter((x) => x != null); return hi ? Math.max(...v) : Math.min(...v); };
  const maxCrew = best((l) => l.crewMax), maxPark = best((l) => l.parking), minPrice = best((l) => l.pricing.day, false), maxArea = best((l) => area(largest(l)));
  const row = (label, fn) => `<tr><th scope="row">${label}</th>${cmp.map((l) => `<td>${fn(l)}</td>`).join("")}</tr>`;
  view.innerHTML = `<div class="wrap" style="padding-bottom:96px">
    <div class="page-head"><h1>${shared ? "Shared shortlist" : t("Your shortlist")}</h1><p>${shared ? "Someone shared these locations with you. Public details only." : `${list.length} saved${list.length > 4 ? " — comparing the first four" : ""}. Saved in this browser.`}</p>
      <div class="toolbar">
        <a class="btn btn-teal" href="#/request?type=quote&ids=${ids.join(",")}">${t("Request quote for all")}</a>
        <a class="btn" href="#/request?type=scout&ids=${ids.join(",")}">${t("Request a scout")}</a>
        <button class="link" type="button" id="shareSL">${t("Copy share link")}</button>
      </div>
    </div>
    <div class="compare-wrap"><table class="compare">
      <thead><tr><td></td>${cmp.map((l) => `<td><a href="#/location/${l.id}"><img src="${IMG(l.images[0], 500)}" alt="" loading="lazy" decoding="async">${esc(l.name)}</a><div class="small muted">${esc(l.area)} · <span class="mono">${l.id}</span></div>${shared ? "" : `<button class="link small" type="button" data-save="${l.id}" style="margin-top:6px">${t("Remove")}</button>`}</td>`).join("")}</tr></thead>
      <tbody>
        ${row("Day rate", (l) => l.pricing.mode === "request" ? `<span class="muted">${t("Rate on request")}</span>` : `<span class="${l.pricing.day === minPrice ? "best" : ""}">${fmtSAR(l.pricing.day)}</span>`)}
        ${row("Deposit", (l) => fmtSAR(l.pricing.deposit))}
        ${row(t("Max crew"), (l) => `<span class="${l.crewMax === maxCrew ? "best" : ""}">${l.crewMax ?? "—"}</span>`)}
        ${row("Parking", (l) => `<span class="${l.parking === maxPark ? "best" : ""}">${l.parking} vehicles</span>`)}
        ${row(t("Largest space"), (l) => { const r = largest(l); return `<span class="${area(r) === maxArea ? "best" : ""}">${r.l > 999 ? "Road, " + r.l / 1000 + " km" : Math.round(area(r)) + " m²"}</span><div class="small muted">${esc(r.name)}${r.h ? ", " + r.h + " m ceiling" : ""}</div>`; })}
        ${row("Power", (l) => esc(l.power))}
        ${row("Access", (l) => esc(l.access))}
        ${row("Night shoots", (l) => ({ yes: "Allowed", ask: "On request", no: "Not allowed" })[allowsNight(l)])}
        ${row("Not allowed", (l) => l.rules.notAllowed.map(esc).join("<br>"))}
        ${row("Last verified", (l) => fmtDate(l.verified))}
      </tbody>
    </table></div>
    ${list.length > 4 ? `<h2 style="font-family:var(--serif);font-size:22px;margin:48px 0 20px">Also saved</h2><div class="grid">${list.slice(4).map((l) => card(l)).join("")}</div>` : ""}
  </div>`;
  const sb = $("#shareSL"); if (sb) sb.addEventListener("click", () => copy(location.href.split("#")[0] + "#/shortlist?ids=" + ids.join(","), "Share link copied — no prices from your quote, no addresses"));
  if (!shared) view.onclick = (e) => { if (e.target.closest("[data-save]")) setTimeout(() => shortlist(m, q), 0); };
}

/* ---------- Forms ---------- */
const PRODUCTION_TYPES = ["Commercial", "Series", "Film", "Music video", "Brand campaign", "Photo shoot", "Other"];
const getLeads = () => store.get("loc_leads_v1", null) || SEED_LEADS.map((x) => ({ ...x }));
const saveLeads = (l) => store.set("loc_leads_v1", l);
const newRef = () => { const d = new Date(); return `LCN-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`; };

function requestForm(q) {
  const type = ["scout", "quote", "availability"].includes(q.get("type")) ? q.get("type") : "quote";
  const ids = (q.get("ids") || getSL().join(",")).split(",").filter(byId);
  const draft = store.get("loc_draft_request", {});
  const titles = { scout: t("Request a scout"), quote: t("Request a quote"), availability: t("Check availability") };
  setTitle(titles[type]);
  view.innerHTML = `<div class="wrap">
    <div class="page-head"><h1>${titles[type]}</h1><p>Takes about a minute. No account needed.</p></div>
    <div class="form-layout">
      <form class="form" id="reqForm" novalidate>
        <fieldset><legend>Request type</legend>
          <div class="seg" role="radiogroup">${[["scout", "Scout visit"], ["quote", "Quote"], ["availability", "Availability only"]].map(([v, lb]) => `<label><input type="radio" name="type" value="${v}" ${v === type ? "checked" : ""}> ${lb}</label>`).join("")}</div>
        </fieldset>
        <fieldset><legend>Locations</legend>
          ${ids.length ? `<div class="picked">${ids.map(byId).map((l) => `<label><input type="checkbox" name="loc" value="${l.id}" checked><img src="${IMG(l.images[0], 200)}" alt="" loading="lazy" decoding="async"><span><b style="font-weight:500">${esc(l.name)}</b><br><span class="small muted">${esc(l.area)} · ${l.id}</span></span></label>`).join("")}</div>` : `<p class="muted">No location selected — that's fine. Tell us what you need in the notes and we'll suggest options. <a href="#/explore">Browse locations</a></p>`}
        </fieldset>
        <fieldset><legend>Your shoot</legend>
          <div class="row2">
            <div class="field"><label for="d1">${type === "scout" ? "Preferred scout date" : "Shoot date"}</label><input type="date" id="d1" name="d1" min="${TODAY}" value="${esc(draft.d1 || "")}" required><span class="err">Pick a date.</span></div>
            <div class="field"><label for="d2">${type === "scout" ? "Shoot date" : "Last day"} <span class="opt">(optional)</span></label><input type="date" id="d2" name="d2" min="${TODAY}" value="${esc(draft.d2 || "")}"></div>
          </div>
          <div class="row2">
            <div class="field"><label for="crew">Crew on site</label><input type="number" id="crew" name="crew" min="1" max="500" inputmode="numeric" value="${esc(draft.crew || "")}" required><span class="hint">Including cast.</span><span class="err">Roughly how many people?</span></div>
            <div class="field"><label for="prod">Production type</label><select id="prod" name="prod" required><option value="">Choose…</option>${PRODUCTION_TYPES.map((p) => `<option ${draft.prod === p ? "selected" : ""}>${p}</option>`).join("")}</select><span class="err">Choose one.</span></div>
          </div>
          <div class="field"><label for="notes">Anything we should know <span class="opt">(optional)</span></label><textarea id="notes" name="notes" placeholder="Hours, night work, vehicles, special effects, what the scene needs…">${esc(draft.notes || "")}</textarea></div>
        </fieldset>
        <fieldset><legend>Contact</legend>
          <div class="row2">
            <div class="field"><label for="name">Name</label><input id="name" name="name" autocomplete="name" required><span class="err">Your name, please.</span></div>
            <div class="field"><label for="company">Company <span class="opt">(optional)</span></label><input id="company" name="company" autocomplete="organization"></div>
          </div>
          <div class="row2">
            <div class="field"><label for="email">Work email</label><input type="email" id="email" name="email" autocomplete="email"><span class="err">Add an email or a phone number.</span></div>
            <div class="field"><label for="phone">Phone / WhatsApp</label><input type="tel" id="phone" name="phone" autocomplete="tel" placeholder="+966"></div>
          </div>
          <label class="check"><input type="checkbox" name="updates"> Send me new locations that match this brief (you can unsubscribe any time)</label>
        </fieldset>
        <div><button class="btn btn-teal" type="submit" id="submitBtn">${t("Send request")}</button> <span class="draft-note" id="draftNote"></span></div>
        <p class="small muted">We only use your details to answer this request. Your shoot details are saved in this browser until you send.</p>
      </form>
      <aside>
        <h3>${t("What happens next")}</h3>
        <ol>
          <li>You get a reference number straight away.</li>
          <li>An account manager checks dates with the owner.</li>
          <li>${type === "scout" ? "We confirm a scout time and send the address." : "You receive an itemised quote: location fee, our service fee, crew, deposit and VAT."}</li>
          <li>Nothing is booked until you confirm in writing.</li>
        </ol>
        <h3>Prefer to talk?</h3>
        <p class="muted">Sun–Thu, 9:00–18:00<br>hello@locationaty.example</p>
      </aside>
    </div></div>`;
  wireForm($("#reqForm"), "loc_draft_request", ["d1", "d2", "crew", "prod", "notes"], (f) => ({
    type: { scout: "Scout", quote: "Quote", availability: "Availability" }[f.get("type")],
    production: f.get("prod"), crew: +f.get("crew"),
    dates: f.get("type") === "scout" ? `Scout ${f.get("d1")}${f.get("d2") ? " · shoot " + f.get("d2") : ""}` : f.get("d2") ? `${f.get("d1")} → ${f.get("d2")}` : f.get("d1"),
    locations: f.getAll("loc"), notes: f.get("notes")
  }));
}

function briefForm() {
  setTitle("Send your brief");
  const draft = store.get("loc_draft_brief", {});
  const sq = new URLSearchParams(location.hash.split("?")[1] || "").get("q");
  view.innerHTML = `<div class="wrap">
    <div class="page-head"><h1>${t("Send your brief")}</h1><p>For anything the search can't answer: several locations, unusual spaces, tight dates. An account manager reads every brief.</p></div>
    <div class="form-layout">
      <form class="form" id="briefForm" novalidate>
        <fieldset><legend>The brief</legend>
          <div class="field"><label for="brief">What are you looking for?</label><textarea id="brief" name="brief" style="min-height:180px" required placeholder="Scene list, mood, references, must-haves and deal-breakers.">${esc(draft.brief || sq || "")}</textarea><span class="err">Tell us a little about the shoot.</span></div>
          <div class="field"><label for="refs">References <span class="opt">(optional)</span></label><input type="file" id="refs" name="refs" multiple accept="image/*,.pdf" style="padding:10px;height:auto"><span class="hint">Mood board, treatment or script pages. PDF or images. (Not uploaded in this prototype.)</span></div>
          <div class="row2">
            <div class="field"><label for="d1">Shoot dates</label><input id="d1" name="d1" placeholder="e.g. 3 days, mid-December" value="${esc(draft.d1 || "")}" required><span class="err">Rough dates are fine.</span></div>
            <div class="field"><label for="budget">Location budget <span class="opt">(optional)</span></label><select id="budget" name="budget"><option value="">Prefer not to say</option>${["Under SAR 5,000 / day", "SAR 5,000–10,000 / day", "SAR 10,000–20,000 / day", "Over SAR 20,000 / day"].map((b) => `<option ${draft.budget === b ? "selected" : ""}>${b}</option>`).join("")}</select></div>
          </div>
          <div class="row2">
            <div class="field"><label for="crew">Crew on site</label><input type="number" id="crew" name="crew" min="1" value="${esc(draft.crew || "")}" required><span class="err">Roughly how many people?</span></div>
            <div class="field"><label for="prod">Production type</label><select id="prod" name="prod" required><option value="">Choose…</option>${PRODUCTION_TYPES.map((p) => `<option ${draft.prod === p ? "selected" : ""}>${p}</option>`).join("")}</select><span class="err">Choose one.</span></div>
          </div>
        </fieldset>
        <fieldset><legend>Contact</legend>
          <div class="row2">
            <div class="field"><label for="name">Name</label><input id="name" name="name" autocomplete="name" required><span class="err">Your name, please.</span></div>
            <div class="field"><label for="company">Company <span class="opt">(optional)</span></label><input id="company" name="company" autocomplete="organization"></div>
          </div>
          <div class="row2">
            <div class="field"><label for="email">Work email</label><input type="email" id="email" name="email" autocomplete="email"><span class="err">Add an email or a phone number.</span></div>
            <div class="field"><label for="phone">Phone / WhatsApp</label><input type="tel" id="phone" name="phone" autocomplete="tel" placeholder="+966"></div>
          </div>
        </fieldset>
        <div><button class="btn btn-teal" type="submit">Send brief</button> <span class="draft-note" id="draftNote"></span></div>
      </form>
      <aside>
        <h3>${t("What happens next")}</h3>
        <ol><li>An account manager reads your brief and may call with questions.</li><li>We send a shortlist — listed locations plus places we can source for you.</li><li>You pick what to scout. We arrange access and a route.</li></ol>
      </aside>
    </div></div>`;
  wireForm($("#briefForm"), "loc_draft_brief", ["brief", "d1", "budget", "crew", "prod"], (f) => ({
    type: "Brief", production: f.get("prod"), dates: f.get("d1"), crew: +f.get("crew"), locations: [], notes: f.get("brief") + (f.get("budget") ? ` [Budget: ${f.get("budget")}]` : "")
  }));
}

function wireForm(form, draftKey, draftFields, build) {
  let saving;
  form.addEventListener("input", () => {
    clearTimeout(saving);
    saving = setTimeout(() => {
      const f = new FormData(form); store.set(draftKey, Object.fromEntries(draftFields.map((k) => [k, f.get(k)])));
      const note = $("#draftNote"); if (note) note.textContent = "Draft saved";   // the visitor may have left the page
    }, 400);
    $$(".field.invalid, .check.invalid", form).forEach((fl) => { const i = $("input,select,textarea", fl); if (i && (i.type === "checkbox" ? i.checked : i.value.trim())) fl.classList.remove("invalid"); });
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const btn = $("[type=submit]", form);
    if (btn.disabled) return;
    let firstBad = null;
    $$("[required]", form).forEach((i) => { const bad = i.type === "checkbox" ? !i.checked : !i.value.trim(); (i.closest(".field") || i.closest(".check"))?.classList.toggle("invalid", bad); if (bad && !firstBad) firstBad = i; });
    const em = $("#email", form), ph = $("#phone", form);
    const contactBad = !em.value.trim() && !ph.value.trim() || (em.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value));
    em.closest(".field").classList.toggle("invalid", contactBad);
    if (contactBad && em.value) $(".err", em.closest(".field")).textContent = "That email doesn't look right.";
    if (contactBad && !firstBad) firstBad = em;
    if (firstBad) { firstBad.focus(); return; }
    btn.disabled = true; btn.textContent = "Sending…";
    const f = new FormData(form);
    const lead = { ref: newRef(), created: new Date().toISOString().slice(0, 16), stage: "New", name: f.get("name"), company: f.get("company") || "Independent", email: f.get("email"), phone: f.get("phone"), owner: null, next: "Assign and reply", due: TODAY, fresh: true, ...build(f) };
    setTimeout(() => {
      const leads = getLeads(); leads.unshift(lead); saveLeads(leads);
      try { localStorage.removeItem(draftKey); } catch {}
      location.hash = `#/sent?ref=${lead.ref}&type=${encodeURIComponent(lead.type)}`;
    }, 500);
  });
}

function sent(q) {
  setTitle(t("Request sent"));
  const type = q.get("type");
  view.innerHTML = `<div class="wrap confirm">
    <span class="label">${t("Request sent")}</span>
    <h1 style="margin-top:10px">Thanks — we have your ${type === "Brief" ? "brief" : "request"}.</h1>
    <div class="ref">Reference ${esc(q.get("ref"))}</div>
    <h2 style="font-family:var(--serif);font-size:22px;margin-bottom:12px">${t("What happens next")}</h2>
    <ol>
      <li>An account manager is assigned to your request.</li>
      <li>They check the dates with the owner${type === "Brief" ? " and look for options beyond our listings" : ""}.</li>
      <li>You hear back by email or phone during working hours (Sun–Thu, 9:00–18:00).</li>
    </ol>
    <p class="muted">Nothing is booked or charged until you confirm a quote in writing. Keep the reference handy if you call us.</p>
    <div class="hero-actions"><a class="btn" href="#/explore">Keep browsing</a><a class="link" style="align-self:center" href="#/ops/leads">See it arrive in Ops (prototype) →</a></div>
  </div>`;
}

function ownerPage() {
  setTitle("List your property");
  view.innerHTML = `
  <section class="band"><div class="wrap section split">
    <div>
      <span class="label" style="color:#a9b3ba">For property owners</span>
      <h1 style="font-family:var(--serif);font-size:44px;line-height:1.1;color:#fff;margin-top:12px">Earn from your space without losing control of it.</h1>
      <p class="muted" style="font-size:17px;margin:18px 0 0">Homes, shops, clinics, workshops, offices — productions in Riyadh need ordinary places as much as unusual ones.</p>
    </div>
    <img src="${IMG("photo-1618221381711-42ca8ab6e908", 1200)}" alt="Living room with orange sofa" loading="lazy" decoding="async">
  </div></section>
  <div class="wrap">
    <div class="facts-row">
      <div><strong>Nothing goes live without you</strong><p>We publish only after you sign the agreement and approve the photos.</p></div>
      <div><strong>Your address stays private</strong><p>Homes show the neighbourhood only. The address goes to confirmed productions.</p></div>
      <div><strong>Before-and-after records</strong><p>Our location manager photographs every room at check-in and check-out.</p></div>
      <div><strong>You set the rules</strong><p>Hours, rooms, what can be moved, what's off limits — written into every booking.</p></div>
    </div>
    <div class="form-layout">
      <form class="form" id="ownerForm" novalidate>
        <fieldset><legend>Tell us about the property</legend>
          <div class="row2">
            <div class="field"><label for="ptype">Property type</label><select id="ptype" name="ptype" required><option value="">Choose…</option>${["Villa / house", "Apartment", "Shop / grocery", "Restaurant / café", "Clinic / hospital", "Office", "Warehouse / workshop", "Hotel / event hall", "Outdoor / land", "Other"].map((x) => `<option>${x}</option>`).join("")}</select><span class="err">Choose one.</span></div>
            <div class="field"><label for="district">District</label><input id="district" name="district" placeholder="e.g. Al Malqa" required><span class="err">Which district?</span></div>
          </div>
          <div class="field"><label for="desc">What makes it interesting? <span class="opt">(optional)</span></label><textarea id="desc" name="desc" placeholder="Style, size, anything unusual. Photos come later — we'll send our own photographer."></textarea></div>
        </fieldset>
        <fieldset><legend>Contact</legend>
          <div class="row2">
            <div class="field"><label for="name">Name</label><input id="name" name="name" autocomplete="name" required><span class="err">Your name, please.</span></div>
            <div class="field"><label for="phone">Phone / WhatsApp</label><input type="tel" id="phone" name="phone" autocomplete="tel" placeholder="+966"></div>
          </div>
          <div class="field"><label for="email">Email <span class="opt">(or phone)</span></label><input type="email" id="email" name="email" autocomplete="email"><span class="err">Add an email or a phone number.</span></div>
          <label class="check"><input type="checkbox" name="authority" required> I own this property or am authorised to offer it for filming.</label>
        </fieldset>
        <div><button class="btn btn-teal" type="submit">Send details</button> <span class="draft-note" id="draftNote"></span></div>
      </form>
      <aside>
        <h3>How it works</h3>
        <ol><li>We call to understand the property and your rules.</li><li>We visit, check ownership, and agree terms with you.</li><li>Our team photographs and measures the space.</li><li>You approve the listing before it goes live.</li></ol>
        <p class="muted small">Sending this form doesn't create a listing.</p>
      </aside>
    </div>
  </div>`;
  const form = $("#ownerForm");
  form.addEventListener("submit", (e) => {
    const auth = $("[name=authority]", form);
    if (!auth.checked) { e.preventDefault(); e.stopImmediatePropagation(); auth.focus(); toast("Please confirm you're authorised to offer the property"); }
  });
  wireForm(form, "loc_draft_owner", ["ptype", "district", "desc"], (f) => ({ type: "Owner lead", production: "—", dates: "—", crew: 0, locations: [], notes: `${f.get("ptype")} in ${f.get("district")}. ${f.get("desc") || ""}` }));
}

/* "How it works", "How we verify" and "How we protect properties" each have their own page
   (#/how, #/how/verify, #/how/protect), with tabs between them. Text comes from what the product
   does: the request stages, the Rights & evidence step in Ops, and the check-in/check-out records. */
function how(tab) {
  const TABS = [["", "How it works"], ["verify", "How we verify"], ["protect", "How we protect properties"]];
  const cur = TABS.find(([k]) => k === tab) || TABS[0];
  setTitle(t(cur[1]));
  const tabs = `<nav class="how-tabs" aria-label="${esc(t("How it works pages"))}">${TABS.map(([k, lb]) => `<a href="#/how${k ? "/" + k : ""}"${k === cur[0] ? ' aria-current="page"' : ""}>${t(lb)}</a>`).join("")}</nav>`;
  const head = (lede) => `<div class="page-head"><h1>${t(cur[1])}</h1><p>${t(lede)}</p>${tabs}</div>`;
  let body;
  if (tab === "verify") {
    body = `${head("What we record before a listing goes public, and what each label on a listing means.")}
    <div class="prose">
      <h2>${t("Before a listing goes public")}</h2>
      <p>${t("Our team records these for every listing. A listing can't be published until they're in.")}</p>
      <table class="table"><tbody>
        ${[["Owner identity and authority checked", "ID seen, and they own the property or have written authority to offer it."], ["Owner agreement signed", "Filming permission, fees, deposit, rules, cancellation and publishing rights."], ["Media release signed", "Covers listing photos, 360 and video on LOCATIONATY channels."], ["Field visit recorded", "The date our team visited and checked the facts. We re-check every 6 months."]].map(([a, b], i) => `<tr><td class="mono" style="width:40px">0${i + 1}</td><td style="width:240px"><b style="font-weight:500">${t(a)}</b></td><td class="muted">${t(b)}</td></tr>`).join("")}
      </tbody></table>
      <h2>${t("What our labels mean")}</h2>
      <p>${t("Every label on a listing comes from what we recorded. On each listing, the Verification section shows what its labels are based on.")}</p>
      <table class="table"><tbody>
        <tr><td style="width:160px"><span class="badge flat b-VERIFIED">Verified</span></td><td>Our field team visited, measured the rooms and checked the facts on the page. The date is shown; we re-check every 6 months.</td></tr>
        <tr><td><span class="badge flat b-NEVER_FILMED">Never filmed</span></td><td>No known commercial booking through LOCATIONATY, and the owner says it hasn't been used for commercial filming.</td></tr>
        <tr><td><span class="badge flat">360 ready</span></td><td>We have a 360 capture from the field visit.</td></tr>
        <tr><td><span class="badge flat">New</span></td><td>Published in the last 30 days.</td></tr>
        <tr><td><span class="badge flat">Fast approval</span></td><td>The owner has pre-approved our standard terms, so we can usually confirm quickly.</td></tr>
      </tbody></table>
    </div>`;
  } else if (tab === "protect") {
    body = `${head("What owners can expect before, during and after a shoot at their property.")}
    <div class="prose">
      <h2>${t("Before the shoot")}</h2>
      <ul>
        <li>${t("Nothing goes live without you. We publish only after you sign the agreement and approve the photos.")}</li>
        <li>Private homes show the neighbourhood only. The address goes to the confirmed production.</li>
        <li>${t("You set the rules. Hours, rooms, what can be moved and what's off limits are written into every booking.")}</li>
      </ul>
      <h2>${t("On the shoot day")}</h2>
      <ul>
        <li>${t("Our location manager checks the production in and out.")}</li>
        <li>Our location manager photographs every room at check-in, and again at check-out from the same angles.</li>
        <li>Furniture that is moved is logged and put back to its original position.</li>
      </ul>
      <h2>${t("After the shoot")}</h2>
      <ul>
        <li>Any difference found at check-out is reviewed by a person with the owner and the production — never decided automatically.</li>
        <li>${t("Where a location has a refundable deposit, it is settled after the handover report is shared.")}</li>
      </ul>
      <p style="margin-top:28px"><a class="btn btn-ink" href="#/owners">${t("List your property")}</a></p>
    </div>`;
  } else {
    body = `${head("What we check, what our labels mean, and what happens between your request and wrap.")}
    <div class="prose">
      <h2>From request to wrap</h2>
      <p>These are the stages you'll see on your request. Internally we track more detail, but you only need these.</p>
      <table class="table"><tbody>
        ${[["Request sent", "You have a reference number."], ["Checking availability", "We're confirming your dates with the owner."], ["Quote ready", "Itemised quote with a validity date."], ["Confirmed", "Signed terms and deposit received."], ["Shoot day", "Our location manager checks you in and out."], ["Wrapped", "Handover report shared; deposit settled."]].map(([a, b], i) => `<tr><td class="mono" style="width:40px">0${i + 1}</td><td style="width:200px"><b style="font-weight:500">${a}</b></td><td class="muted">${b}</td></tr>`).join("")}
      </tbody></table>
      <h2>${t("Where to look")}</h2>
      <div class="how-links">
        <a href="#/explore"><b>${t("Verified locations")}</b><span>${t("Visited, measured and checked by our field team. Full page with photos, room sizes and rules.")}</span></a>
        <a href="#/library"><b>${t("Full location list")}</b><span>${t("Every location on file with a reference number (RN). Ask for any RN and we send photos, availability and a quote.")}</span></a>
        <a href="#/how/verify"><b>${t("How we verify")}</b><span>${t("What we record before a listing goes public, and what each label on a listing means.")}</span></a>
        <a href="#/how/protect"><b>${t("How we protect properties")}</b><span>${t("What owners can expect before, during and after a shoot at their property.")}</span></a>
      </div>
    </div>`;
  }
  view.innerHTML = `<div class="wrap how-page" style="padding-bottom:96px">${body}</div>`;
}

/* ================= OPS ================= */
/* Ops tabs added by separate modules (sourcing, outreach…): { key, label, count(), render(main, q, sub) }. */
const OPS_TABS = [];
const STAGES = ["New", "Qualified", "Shortlist sent", "Scout scheduled", "Quote sent", "Won", "Lost"];
function ops(m, q, listingId) {
  const tab = m[1] || "today";
  setTitle("Ops");
  const leads = getLeads();
  const inv = invRows();
  const unassigned = leads.filter((l) => !l.owner && l.stage !== "Lost").length;
  const due = leads.filter((l) => l.due && l.due <= TODAY && !["Won", "Lost"].includes(l.stage));
  const nav = [["today", "Today", due.length], ["leads", "Leads", unassigned], ["inventory", "Inventory", inv.filter((r) => r.status !== "Published" && r.status !== "Archived").length], ["calendar", "Calendar", null], ["market", "Marketplace", window.MARKET ? MARKET.pendingCount() : null],
    ...OPS_TABS.map((x) => [x.key, x.label, x.count ? x.count() : null])];
  view.innerHTML = `<div class="ops">
    <nav class="ops-side" aria-label="Ops">
      <a class="brand-logo" href="#/ops"><img src="img/brand/logo-white.svg" alt="LOCATIONATY" width="93" height="20"><small>OPS</small></a>
      ${nav.map(([k, lb, n]) => `<a href="#/ops/${k}" class="${tab === k ? "on" : ""}">${lb}${n ? `<span class="n">${n}</span>` : ""}</a>`).join("")}
      <div class="sep"></div>
      <a href="#/crew/field">Scout app</a>${window.INSPECT ? `<a href="#/crew/site">Location manager</a>` : ""}<a href="#/crew">Crew &amp; talent</a><a href="#/portal">Supplier portal</a><a href="#/">Public site</a>
      <div class="me">${window.LIVE && LIVE.enabled ? `Signed in as ${esc((DB.me() || {}).name || (LIVE.user() || {}).email || "")} · ${LIVE.isAdmin() ? "Admin" : "Staff"}` : "Signed in as Abdullah · Admin (demo)"}</div>
    </nav>
    <div class="ops-main" id="opsMain"></div>
  </div>
  <div class="modal" id="qModal" hidden></div>`;
  const main = $("#opsMain");
  if (window.DB && DB.failed().length) {
    main.insertAdjacentHTML("beforebegin", `<div class="banner" role="alert" style="margin:12px 16px 0">Some operations data couldn't be loaded, so lists may be incomplete. <button class="btn btn-sm" type="button" id="dbRetry">Try again</button></div>`);
    $("#dbRetry").addEventListener("click", (e) => { e.target.disabled = true; DB.reload(DB.failed()).then(route); });
  }
  const ext = OPS_TABS.find((x) => x.key === tab);
  if (listingId) opsWizard(main, listingId, q && q.get("step"));
  else if (ext) ext.render(main, q, m[2]);
  else if (tab === "leads") opsLeads(main);
  else if (tab === "inventory") opsInventory(main, inv);
  else if (tab === "calendar") opsCalendar(main);
  else if (tab === "market" && window.MARKET) MARKET.opsMarket(main);
  else opsToday(main, leads, due, unassigned, inv);
}

function invRows() {
  const drafts = getDrafts();
  const draftRows = drafts.map((d) => ({ id: d.id, name: d.name || "Untitled listing", area: d.area || "—", category: d.category || "—", status: displayStatus(d), completeness: completeness(d), verified: d.rights.verifiedOn || null, missing: missingOf(d).map((x) => x.label), draft: true, live: !!d.live }));
  const pub = LOCATIONS.filter((l) => !drafts.some((d) => d.id === l.id)).map((l) => ({ id: l.id, name: l.name, area: l.area, category: l.category, status: "Published", completeness: 100, verified: l.verified, missing: l.badges.some((b) => b.code === "360") ? [] : ["No 360 (optional)"] }));
  return [...draftRows, ...ARCHIVED_INVENTORY, ...pub];
}

const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

function opsToday(main, leads, due, unassigned, inv) {
  const quotesPending = leads.filter((l) => l.approval === "pending").length + 1;
  const scouts = SCHEDULE.filter((s) => /Scout/.test(s.what)).length;
  const review = inv.filter((r) => r.status === "In review");
  main.innerHTML = `
    <div class="ops-top"><div><h1>Today</h1><div class="muted">Tuesday 3 November 2026</div></div><a class="btn btn-sm btn-ink" href="#/ops/leads">Open leads</a></div>
    <div class="stats">
      <a class="stat ${unassigned ? "warn" : ""}" href="#/ops/leads"><b>${unassigned}</b><span>Unassigned inquiries</span></a>
      <a class="stat ${due.some((d) => d.due < TODAY) ? "warn" : ""}" href="#today-q"><b>${due.length}</b><span>Follow-ups due</span></a>
      <a class="stat" href="#/ops/calendar"><b>${scouts}</b><span>Scouts this week</span></a>
      <a class="stat" href="#approvals"><b>${quotesPending + review.length}</b><span>Waiting for approval</span></a>
      <a class="stat" href="#/ops/inventory"><b>${inv.filter((r) => r.status === "Needs evidence" || r.status === "Draft").length}</b><span>Listings missing evidence</span></a>
    </div>
    <div class="ops-cols">
      <div style="display:grid;gap:16px">
        <section class="box" id="today-q"><div class="box-h"><h2>My follow-ups</h2><span class="muted small">Due today or overdue</span></div>
          ${due.length ? due.sort((a, b) => (a.owner ? 1 : 0) - (b.owner ? 1 : 0) || a.due.localeCompare(b.due)).map((l) => {
            const late = daysBetween(l.due, TODAY);
            return `<div class="qrow"><span class="pri ${!l.owner || late > 0 ? "high" : "med"}"></span><div style="min-width:0"><div class="t">${esc(l.company)} <span class="mono muted">${l.ref}</span></div><div class="s">${esc(l.next)} · ${esc(l.type)} · ${esc(l.production)} · ${l.crew || "—"} crew</div></div><div style="display:flex;gap:6px;align-items:center">${!l.owner ? `<span class="tag red">Unassigned</span>` : late > 0 ? `<span class="tag red">${late}d overdue</span>` : `<span class="tag amber">Today</span>`}<span class="tag">${esc(l.owner || "—")}</span></div></div>`;
          }).join("") : `<div class="qrow"><span></span><div class="s">Nothing due. Good.</div></div>`}
        </section>
        <section class="box" id="approvals"><div class="box-h"><h2>Waiting for approval</h2><span class="muted small">Only admins can approve</span></div>
          <div class="qrow"><span class="pri high"></span><div><div class="t">Quote LCN-2610-4817 · Sadu Productions</div><div class="s">Discount takes gross margin to 14% (minimum 20%). Requested by Noura.</div></div><div style="display:flex;gap:6px"><button class="btn btn-sm" type="button" data-toast="Quote sent back to Noura with a note">Decline</button><button class="btn btn-sm btn-ink" type="button" data-toast="Approved — Noura can send the quote">Approve</button></div></div>
          ${review.map((r) => `<div class="qrow"><span class="pri med"></span><div><div class="t">Publish ${esc(r.name)} <span class="mono muted">${r.id}</span></div><div class="s">Completeness ${r.completeness}% · owner agreement signed · media rights recorded</div></div><div style="display:flex;gap:6px"><a class="btn btn-sm" href="#/ops/listing/${r.id}?step=preview">Review</a><button class="btn btn-sm btn-ink" type="button" data-publish="${r.id}">Publish</button></div></div>`).join("")}
          ${leads.filter((l) => l.approval === "pending").map((l) => `<div class="qrow"><span class="pri high"></span><div><div class="t">Quote ${l.ref} · ${esc(l.company)}</div><div class="s">Below margin floor — submitted from Leads.</div></div><div><button class="btn btn-sm btn-ink" type="button" data-approve="${l.ref}">Approve</button></div></div>`).join("")}
        </section>
      </div>
      <div style="display:grid;gap:16px">
        <section class="box"><div class="box-h"><h2>Next 7 days</h2><a class="small" href="#/ops/calendar">Calendar</a></div>
          <table class="sched"><tbody>${SCHEDULE.map((s) => `<tr><td class="when">${s.day}<br>${s.time}</td><td><b style="font-weight:500">${s.what}</b> · ${esc(s.where)}<div class="muted small">${esc(s.who)}</div></td></tr>`).join("")}</tbody></table>
        </section>
        <section class="box"><div class="box-h"><h2>Holds & money</h2></div>
          <div class="qrow"><span class="pri med"></span><div><div class="t">Hold expires Thu 5 Nov</div><div class="s">LOC-0163 · 12–13 Nov · Sadu Productions</div></div><span class="tag amber">2 days</span></div>
          <div class="qrow"><span class="pri"></span><div><div class="t">Deposit to refund</div><div class="s">LOC-0171 · Studio Najd · handover report clean</div></div><span class="mono">SAR 8,000</span></div>
          <div class="qrow"><span class="pri"></span><div><div class="t">Owner payout due</div><div class="s">LOC-0171 · Warehouse 4 · 24 Oct shoot</div></div><span class="mono">SAR 6,800</span></div>
        </section>
      </div>
    </div>`;
  main.onclick = (e) => {
    const b = e.target.closest("[data-toast],[data-publish],[data-approve]");
    if (!b) return;
    if (b.dataset.publish) { if (!publishDraft(b.dataset.publish)) return; toast("Published — now live on the site"); }
    if (b.dataset.approve) { const L = getLeads(); const x = L.find((l) => l.ref === b.dataset.approve); x.approval = "approved"; x.stage = "Quote sent"; saveLeads(L); toast("Quote approved and marked sent"); }
    if (b.dataset.toast) toast(b.dataset.toast);
    b.closest(".qrow").style.opacity = .4; b.closest("div").querySelectorAll("button, a").forEach((x) => { x.disabled = true; x.style.pointerEvents = "none"; });
  };
}

function opsLeads(main) {
  const leads = getLeads();
  main.innerHTML = `
    <div class="ops-top"><div><h1>Leads</h1><div class="muted">${leads.filter((l) => !["Won", "Lost"].includes(l.stage)).length} open · new inquiries from the website land in New</div></div>
      <button class="btn btn-sm" type="button" id="csv">Copy as CSV</button></div>
    <div class="kanban">${STAGES.map((s) => {
      const col = leads.filter((l) => l.stage === s);
      return `<section class="kcol" aria-label="${s}"><h3>${s}<span class="mono muted">${col.length}</span></h3>${col.map(leadCard).join("")}</section>`;
    }).join("")}</div>`;
  main.onchange = (e) => {
    const sel = e.target.closest("select[data-ref]"); if (!sel) return;
    const L = getLeads(); const x = L.find((l) => l.ref === sel.dataset.ref);
    if (sel.dataset.f === "stage") { x.stage = sel.value; x.fresh = false; if (sel.value === "Lost") x.next = "Lost — add reason"; toast(`${x.ref} moved to ${sel.value}`); }
    if (sel.dataset.f === "owner") { x.owner = sel.value || null; if (x.next === "Assign and reply") x.next = "First reply"; toast(`Assigned to ${sel.value}`); }
    saveLeads(L); opsLeads(main);
  };
  main.onclick = (e) => {
    const q = e.target.closest("[data-quote]"); if (q) quoteModal(q.dataset.quote, () => opsLeads(main));
    if (e.target.id === "csv") {
      const rows = [["ref", "created", "stage", "type", "company", "name", "production", "dates", "crew", "locations", "owner", "next"], ...getLeads().map((l) => [l.ref, l.created, l.stage, l.type, l.company, l.name, l.production, l.dates, l.crew, l.locations.join(" "), l.owner || "", l.next])];
      const csv = rows.map((r) => r.map((c) => { let t = String(c ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; }).join(",")).join("\n");
      (navigator.clipboard ? navigator.clipboard.writeText(csv) : Promise.reject()).then(() => toast("Leads copied as CSV — paste into Excel or Google Sheets", 4000), () => toast("This browser blocked copying. Try again from a desktop browser.", 4000));
    }
  };
}

function leadCard(l) {
  const late = l.due && l.due < TODAY && !["Won", "Lost"].includes(l.stage);
  return `<article class="kcard ${l.fresh ? "fresh" : ""}">
    <div style="display:flex;justify-content:space-between"><span class="ref">${l.ref}</span><span class="tag ${l.type === "Brief" ? "teal" : l.type === "Owner lead" ? "amber" : ""}">${esc(l.type)}</span></div>
    <div class="co">${esc(l.company)}</div>
    <div class="muted">${esc(l.name)} · ${esc(l.production)}${l.crew ? " · " + l.crew + " crew" : ""}</div>
    <div class="muted">${esc(l.dates)}</div>
    ${l.locations.length ? `<div class="mono" style="margin-top:4px">${l.locations.join(", ")}</div>` : ""}
    ${l.notes ? `<div style="margin-top:6px">${esc(l.notes.slice(0, 110))}${l.notes.length > 110 ? "…" : ""}</div>` : ""}
    <div class="nx"><b style="font-weight:500">Next:</b> ${esc(l.next)} ${late ? `<span class="tag red">overdue</span>` : ""}${l.approval === "pending" ? ` <span class="tag amber">awaiting approval</span>` : ""}</div>
    <div class="row">
      <select data-ref="${l.ref}" data-f="owner" aria-label="Owner"><option value="">Unassigned</option>${STAFF.map((s) => `<option ${l.owner === s ? "selected" : ""}>${s}</option>`).join("")}</select>
      <select data-ref="${l.ref}" data-f="stage" aria-label="Stage">${STAGES.map((s) => `<option ${l.stage === s ? "selected" : ""}>${s}</option>`).join("")}</select>
    </div>
    ${l.locations.length && !["Won", "Lost"].includes(l.stage) ? `<button class="link small" style="margin-top:8px" type="button" data-quote="${l.ref}">Draft quote</button>` : ""}
  </article>`;
}

function quoteModal(ref, done) {
  const L = getLeads(); const lead = L.find((l) => l.ref === ref);
  const loc = byId(lead.locations[0]);
  const days = lead.dates.includes("→") ? Math.max(1, daysBetween(...lead.dates.split(" → ")) + 1) : 1;
  const ownerCost = (OWNER_COST[loc.id] || 0) * days;
  const dayRate = loc.pricing.day || Math.round((OWNER_COST[loc.id] * 1.35) / 100) * 100;
  const lines = [["Location fee", `${days} day${days > 1 ? "s" : ""} × ${fmtSAR(dayRate)}`, dayRate * days], ["LOCATIONATY service fee", "12% of location fee", Math.round(dayRate * days * 0.12)], ["Location manager", `${days} day${days > 1 ? "s" : ""}`, 1200 * days], ["Prep / strike", "", 0], ["Security", "", 600 * days], ["Cleaning", "", 500]];
  const md = $("#qModal");
  const validTo = new Date(new Date(TODAY).getTime() + 7 * 864e5).toISOString().slice(0, 10);
  md.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="qt">
    <header><h2 id="qt">Quote for ${esc(lead.company)} · <span class="mono">${ref}</span></h2><button class="btn btn-sm" type="button" data-close>Close</button></header>
    <div class="mb">
      <p class="muted" style="margin-bottom:12px">${esc(loc.name)} (${loc.id}) · ${esc(lead.dates)} · ${lead.crew} crew</p>
      <table class="qtable"><thead><tr><th>Item</th><th>Detail</th><th class="num">Amount (SAR)</th></tr></thead>
        <tbody>${lines.map(([a, b, v], i) => `<tr><td>${a}</td><td class="muted">${b}</td><td class="num"><input type="number" min="0" step="50" value="${v}" data-line="${i}" aria-label="${a}"></td></tr>`).join("")}
        <tr><td>Discount</td><td class="muted">Needs approval below 20% margin</td><td class="num"><input type="number" min="0" step="50" value="0" id="disc" aria-label="Discount"></td></tr></tbody>
        <tfoot>
          <tr><td colspan="2">Subtotal</td><td class="num" id="qSub"></td></tr>
          <tr><td colspan="2">VAT 15%</td><td class="num" id="qVat"></td></tr>
          <tr><td colspan="2">Total payable</td><td class="num" id="qTot"></td></tr>
          <tr><td colspan="2" class="muted" style="font-weight:400">Refundable security deposit (held separately, not revenue)</td><td class="num muted" style="font-weight:400">${fmtSAR(loc.pricing.deposit)}</td></tr>
        </tfoot></table>
      <div class="field" style="margin-top:14px;max-width:220px"><label for="validTo">Valid until</label><input type="date" id="validTo" value="${validTo}"></div>
      <div class="internal"><span class="label">Internal only — never shown to the client</span>
        <div class="internal-grid"><div><span class="small muted">Owner cost</span><b>${fmtSAR(ownerCost)}</b></div><div><span class="small muted">Gross margin on location</span><b id="qMargin"></b></div><div><span class="small muted">Status</span><b id="qStatus" style="font-family:var(--sans);font-size:14px"></b></div></div>
      </div>
    </div>
    <footer><span class="small muted">Sending is logged with your name and the amounts.</span><button class="btn btn-sm btn-ink" type="button" id="qSend">Mark quote sent</button></footer>
  </div>`;
  md.hidden = false;
  const calc = () => {
    const v = $$("[data-line]", md).map((i) => +i.value || 0); const disc = +$("#disc").value || 0;
    const sub = v.reduce((a, b) => a + b, 0) - disc; const vat = Math.round(sub * 0.15);
    const locRevenue = v[0] + v[1] - disc; const margin = locRevenue ? (locRevenue - ownerCost) / locRevenue : 0;
    $("#qSub").textContent = sub.toLocaleString("en-US"); $("#qVat").textContent = vat.toLocaleString("en-US"); $("#qTot").textContent = (sub + vat).toLocaleString("en-US");
    $("#qMargin").textContent = Math.round(margin * 100) + "%"; $("#qMargin").style.color = margin < 0.2 ? "var(--red)" : "var(--green)";
    const low = margin < 0.2;
    $("#qStatus").textContent = low ? "Needs manager approval" : "Within guardrails";
    $("#qSend").textContent = low ? "Submit for approval" : "Mark quote sent"; $("#qSend").dataset.low = low ? "1" : "";
  };
  md.oninput = calc; calc();
  const close = () => { md.hidden = true; md.innerHTML = ""; };
  md.querySelector("[data-close]").addEventListener("click", close);
  md.onclick = (e) => { if (e.target === md) close(); };
  $("#qSend").addEventListener("click", () => {
    const x = getLeads(); const ld = x.find((l) => l.ref === ref);
    if ($("#qSend").dataset.low) { ld.approval = "pending"; ld.next = "Waiting for quote approval"; toast("Sent to admin for approval"); }
    else { ld.stage = "Quote sent"; ld.next = `Follow up — quote valid until ${fmtDate($("#validTo").value)}`; ld.due = $("#validTo").value; toast("Quote marked sent"); }
    ld.fresh = false; saveLeads(x); close(); done();
  });
}

function opsInventory(main, inv) {
  let filter = "All";
  const statuses = ["All", "Published", "In review", "Changes pending", "Needs evidence", "Draft", "Archived"];
  const tagCls = { Published: "green", "In review": "teal", "Needs evidence": "amber", "Changes pending": "amber", Draft: "", Archived: "red" };
  const render = () => {
    const rows = inv.filter((r) => filter === "All" || r.status === filter);
    main.innerHTML = `
      <div class="ops-top"><div><h1>Inventory</h1><div class="muted">${inv.length} locations · listings publish only after rights, agreement and field verification are recorded</div></div><a class="btn btn-sm btn-ink" href="#/ops/listing/new">New listing</a></div>
      <div class="ops-filters">${statuses.map((s) => `<button type="button" aria-pressed="${s === filter}" data-f="${s}">${s} <span class="mono muted">${s === "All" ? inv.length : inv.filter((r) => r.status === s).length}</span></button>`).join("")}</div>
      <div class="box" style="overflow-x:auto"><table class="dtable"><thead><tr><th>ID</th><th>Location</th><th>Category</th><th>Status</th><th>Completeness</th><th>Last verified</th><th>Missing</th><th></th></tr></thead><tbody>
        ${rows.map((r) => {
          const age = r.verified ? daysBetween(r.verified, TODAY) : null;
          return `<tr><td class="mono">${r.id}</td><td><b style="font-weight:500">${esc(r.name)}</b><div class="small muted">${esc(r.area)}</div></td><td>${esc(r.category)}</td><td><span class="tag ${tagCls[r.status]}">${r.status}</span></td>
          <td><span class="bar"><i class="${r.completeness < 80 ? "lo" : ""}" style="width:${r.completeness}%"></i></span><span class="mono">${r.completeness}%</span></td>
          <td>${r.verified ? fmtDate(r.verified) + (age > 180 ? ` <span class="tag red">expired</span>` : "") : `<span class="muted">—</span>`}</td>
          <td class="small" style="white-space:normal;min-width:180px">${r.missing.length ? r.missing.slice(0, 3).map(esc).join(", ") + (r.missing.length > 3 ? ` +${r.missing.length - 3} more` : "") : `<span class="muted">—</span>`}</td>
          <td>${[r.status === "Published" || r.live ? `<a class="small" href="#/location/${r.id}">View live</a>` : "", r.draft ? `<a class="small" href="#/ops/listing/${r.id}">${r.status === "In review" ? "Review" : "Edit"}</a>` : "", r.status === "Needs evidence" ? `<a class="small" href="#/crew/field">Field task</a>` : ""].filter(Boolean).join(" · ")}</td></tr>`;
        }).join("")}
      </tbody></table></div>`;
  };
  main.onclick = (e) => {
    const f = e.target.closest("[data-f]"); if (f) { filter = f.dataset.f; render(); }
    const tb = e.target.closest("[data-toast]"); if (tb) toast(tb.dataset.toast);
  };
  render();
}

function opsCalendar(main) {
  const days = ["Sun 1", "Mon 2", "Tue 3", "Wed 4", "Thu 5", "Fri 6", "Sat 7"];
  const ev = { "Tue 3": SCHEDULE.filter((s) => s.day.includes("3 Nov")), "Wed 4": SCHEDULE.filter((s) => s.day.includes("4 Nov")), "Thu 5": SCHEDULE.filter((s) => s.day.includes("5 Nov")), "Sat 7": SCHEDULE.filter((s) => s.day.includes("7 Nov")) };
  const color = { Scout: "teal", "Scout route": "teal", "Field capture": "amber", "Owner meeting": "", "Shoot day": "green" };
  main.innerHTML = `<div class="ops-top"><div><h1>Calendar</h1><div class="muted">Week of 1 November 2026 · scouts, shoots, captures and holds</div></div></div>
    <div class="kanban" style="grid-auto-columns:minmax(160px,1fr)">${days.map((d) => `<section class="kcol" style="${d === "Tue 3" ? "background:#d9e6e5" : ""}"><h3>${d} Nov</h3>
      ${(ev[d] || []).map((s) => `<div class="kcard"><span class="tag ${color[s.what]}">${s.what}</span><div class="mono" style="margin-top:6px">${s.time}</div><div style="font-weight:500;margin-top:2px">${esc(s.where)}</div><div class="muted small">${esc(s.who)}</div></div>`).join("")}
      ${d === "Thu 5" ? `<div class="kcard" style="border-style:dashed"><span class="tag amber">Hold expires</span><div style="margin-top:6px">LOC-0163 for 12–13 Nov</div></div>` : ""}
      ${d === "Fri 6" ? `<div class="muted small" style="padding:6px">No bookings</div>` : ""}
    </section>`).join("")}</div>`;
}

/* ================= CREW ================= */
function crew() {
  setTitle("Crew — field capture");
  const ROOMS = [["Majlis", 5], ["Living room", 5], ["Kitchen", 4], ["Master bedroom", 4], ["Pool deck", 4], ["Exterior & parking", 4]];
  const st = store.get("loc_crew", { rooms: {}, checks: {}, online: true });
  const photos = window.__crewPhotos || (window.__crewPhotos = {}); // in-memory previews
  const queue = window.__crewQueue || (window.__crewQueue = []);
  let tab = "rooms", open = 0;

  const roomDone = (n, req) => { const r = st.rooms[n] || {}; return (r.shots || 0) >= req && r.l && r.w && r.h; };
  const save = () => store.set("loc_crew", st);

  const render = () => {
    const done = ROOMS.filter(([n, req]) => roomDone(n, req)).length;
    const pct = Math.round((done / ROOMS.length) * 100);
    view.innerHTML = `<div class="crew-shell">
      <div class="crew-top">
        <div class="row"><span class="mono">TASK FT-0918</span><button class="net ${st.online ? "" : "off"}" type="button" id="net"><i></i>${st.online ? "Online" : "Offline — saving on phone"}</button></div>
        <h1>Capture: Al Narjis Villa</h1>
        <div class="sub">LOC-0231 · Wed 4 Nov, 09:00 · with Turki (360)</div>
        <div class="progress" aria-label="${done} of ${ROOMS.length} rooms done"><i style="width:${pct}%"></i></div>
        <div class="row" style="margin-top:6px;color:#aab5bd"><span>${done} of ${ROOMS.length} rooms</span><span>${queue.length ? queue.length + " waiting to upload" : "All uploaded"}</span></div>
      </div>
      <div class="crew-tabs" role="group">${[["rooms", "Rooms"], ["check", "Checklist"], ["issue", "Report issue"]].map(([k, lb]) => `<button type="button" data-tab="${k}" aria-pressed="${tab === k}">${lb}</button>`).join("")}</div>
      <div class="crew-body">${tab === "rooms" ? roomsHTML() : tab === "check" ? checkHTML() : issueHTML()}</div>
      <div class="crew-foot"><button class="btn" type="button" data-toast="Saved on this phone">Save</button><button class="btn btn-ink" type="button" id="submitQA" ${pct < 100 ? 'title="Finish all rooms first"' : ""}>Submit for QA</button></div>
    </div>`;
  };

  const roomsHTML = () => `<p class="small muted" style="margin:0 0 12px">Shoot each room from every corner at 1.5 m, doors open, lights on. Then measure L × W × ceiling.</p>` + ROOMS.map(([n, req], i) => {
    const r = st.rooms[n] || {}; const ok = roomDone(n, req); const p = photos[n] || [];
    return `<div class="room"><button class="room-h" type="button" data-room="${i}" aria-expanded="${open === i}"><span><b>${n}</b>${ok ? `<span class="tag green">Done</span>` : `<span class="tag">${r.shots || 0}/${req} photos</span>`}</span><span aria-hidden="true">${open === i ? "−" : "+"}</span></button>
      <div class="room-b" ${open === i ? "" : "hidden"}>
        <div class="shots">${Array.from({ length: req }, (_, k) => p[k] ? `<div><img src="${p[k]}" alt="${n} photo ${k + 1}"></div>` : (r.shots || 0) > k ? `<div>Photo ${k + 1}<br>saved</div>` : `<div>${["Corner A", "Corner B", "Corner C", "Corner D", "Detail"][k] || "Extra"}</div>`).join("")}</div>
        <label class="cap-btn"><input type="file" accept="image/*" capture="environment" multiple data-cap="${n}"> Take photos</label>
        <div class="meas">${["l", "w", "h"].map((k) => `<label>${{ l: "Length (m)", w: "Width (m)", h: "Ceiling (m)" }[k]}<input type="number" step="0.01" min="0" inputmode="decimal" value="${r[k] || ""}" data-m="${n}" data-k="${k}"></label>`).join("")}</div>
      </div></div>`;
  }).join("");

  const CHECKS = ["Owner present and ID checked", "Filming consent form signed", "Media release signed", "Power board photographed (rating visible)", "Parking spaces counted", "Access route photographed (gate → main room)", "Existing damage recorded", "Keys returned to owner"];
  const checkHTML = () => CHECKS.map((c, i) => `<label class="crew-check"><input type="checkbox" data-chk="${i}" ${st.checks[i] ? "checked" : ""}> ${c}</label>`).join("");
  const issueHTML = () => `<form id="issueForm" class="form" style="gap:16px">
    <div class="field"><label for="sev">Severity</label><select id="sev" required><option value="">Choose…</option><option>Low — cosmetic</option><option>Medium — needs repair</option><option>High — safety or major damage</option></select></div>
    <div class="field"><label for="where">Where</label><select id="where">${ROOMS.map(([n]) => `<option>${n}</option>`).join("")}</select></div>
    <div class="field"><label for="what">What happened</label><textarea id="what" required placeholder="e.g. Scratch on the dining table, ~10 cm, existed before check-in?"></textarea></div>
    <label class="cap-btn" style="background:var(--charcoal)"><input type="file" accept="image/*" capture="environment"> Add photo</label>
    <button class="btn btn-block" type="submit">Send report</button>
    <p class="small muted">Reports are reviewed by a manager. Nothing is charged to anyone automatically.</p></form>`;

  view.onclick = (e) => {
    const tb = e.target.closest("[data-tab]"); if (tb) { tab = tb.dataset.tab; render(); return; }
    const rm = e.target.closest("[data-room]"); if (rm) { open = open === +rm.dataset.room ? -1 : +rm.dataset.room; render(); return; }
    if (e.target.closest("#net")) { st.online = !st.online; if (st.online && queue.length) { toast(`Uploaded ${queue.length} item${queue.length > 1 ? "s" : ""}`); queue.length = 0; } save(); render(); return; }
    if (e.target.closest("#submitQA")) {
      const done = ROOMS.filter(([n, req]) => roomDone(n, req)).length;
      toast(done < ROOMS.length ? `${ROOMS.length - done} room${ROOMS.length - done > 1 ? "s" : ""} still missing photos or measurements` : st.online ? "Sent to QA — the listing draft updates automatically" : "Queued — sends when you're back online");
      return;
    }
    const t2 = e.target.closest("[data-toast]"); if (t2) toast(t2.dataset.toast);
  };
  view.onchange = (e) => {
    const cap = e.target.closest("[data-cap]");
    if (cap && cap.files.length) {
      const n = cap.dataset.cap; st.rooms[n] = st.rooms[n] || {};
      photos[n] = photos[n] || [];
      [...cap.files].forEach((f) => { photos[n].push(URL.createObjectURL(f)); if (!st.online) queue.push(f.name); });
      st.rooms[n].shots = (st.rooms[n].shots || 0) + cap.files.length; save(); render();
      toast(st.online ? `${cap.files.length} photo${cap.files.length > 1 ? "s" : ""} uploaded` : "Saved on phone — will upload when online");
    }
    const ms = e.target.closest("[data-m]");
    if (ms) { const n = ms.dataset.m; st.rooms[n] = st.rooms[n] || {}; st.rooms[n][ms.dataset.k] = ms.value; save(); render(); }
    const ck = e.target.closest("[data-chk]"); if (ck) { st.checks[ck.dataset.chk] = ck.checked; save(); }
  };
  view.onsubmit = (e) => {
    if (e.target.id !== "issueForm") return;
    e.preventDefault();
    const sev = $("#sev").value; if (!sev || !$("#what").value.trim()) { toast("Add severity and a description"); return; }
    toast(sev.startsWith("High") ? "Report sent — manager alerted now" : "Report sent to manager");
    tab = "rooms"; render();
  };
  render();
}


/* ================= LISTING EDITOR (Ops) =================
   Drafts live apart from the public inventory. A draft goes live only when an
   admin approves it, and the live copy stays frozen until the next approval. */
const ME = "Abdullah";
const RULE_PRESETS = ["Night shoots", "Smoke / haze", "Drones", "Food on set", "Children on set", "Animals", "Repainting", "Moving furniture", "Vehicles inside", "Wet work"];
const CATEGORIES = ["Villa", "Apartment", "Heritage-style house", "Grocery", "Café", "Restaurant", "Hospital / clinic", "Salon / barber", "Office", "Warehouse", "Workshop", "School", "Hotel", "Event hall", "Rooftop", "Outdoor", "Other"];
const ZONE_XY = { North: { x: 400, y: 120 }, Central: { x: 480, y: 380 }, South: { x: 560, y: 600 }, East: { x: 650, y: 330 }, West: { x: 200, y: 330 }, "North-east": { x: 760, y: 120 } };
const WIZ_STEPS = [
  ["basics", "Basics"], ["photos", "Photos"], ["rooms", "Rooms"], ["logistics", "Logistics"],
  ["rules", "Rules"], ["pricing", "Pricing"], ["rights", "Rights & evidence"], ["preview", "Preview & submit"]
];

const clone = (o) => JSON.parse(JSON.stringify(o));
const getDrafts = () => store.get("loc_drafts_v1", null) || clone(SEED_DRAFTS);
const saveDrafts = (list) => { if (!store.set("loc_drafts_v1", list)) toast("This browser's demo storage is full — remove a photo"); };
const findDraft = (id) => getDrafts().find((d) => d.id === id);
function putDraft(d) { const list = getDrafts(); const i = list.findIndex((x) => x.id === d.id); if (i >= 0) list[i] = d; else list.unshift(d); saveDrafts(list); }
const nowStamp = () => { const n = new Date(); return `${TODAY}T${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`; };
const logHistory = (d, what) => { d.history = d.history || []; d.history.push({ at: nowStamp(), who: ME, what }); };

function blankDraft(id) {
  return {
    id, status: "Draft", name: "", area: "", zone: "", category: "", privateAddress: false, blurb: "", tags: [],
    photos: [], rooms: [], measuredOn: "",
    logistics: { setting: "", crewMax: "", parking: "", power: "", access: "", restrooms: "", makeup: "", holding: "", noise: "", daylight: "", ac: "" },
    rules: {}, extraRules: { allowed: "", onRequest: "", notAllowed: "" },
    pricing: { mode: "from", day: "", half: "", overtimeHr: "", deposit: "", minHours: "", ownerCost: "", cancellation: "" },
    rights: { agreement: false, agreementDate: "", agreementFile: "", authority: false, mediaRelease: false, verifiedOn: "", neverFilmedDeclared: false, has360: false },
    history: [{ at: nowStamp(), who: ME, what: "Created draft" }]
  };
}

/* What a listing needs before it can be submitted. Grouped by wizard step. */
const filled = (v) => v !== "" && v != null && !(typeof v === "number" && isNaN(v));
function checks(d) {
  const L = d.logistics, P = d.pricing, R = d.rights;
  const decided = Object.values(d.rules || {}).filter(Boolean).length;
  return [
    ["basics", "Name", d.name.trim().length >= 3],
    ["basics", "District", !!d.area.trim()],
    ["basics", "Area of Riyadh", !!d.zone],
    ["basics", "Category", !!d.category],
    ["basics", "Description (60+ characters)", d.blurb.trim().length >= 60],
    ["basics", "At least 3 search tags", d.tags.length >= 3],
    ["photos", "At least 5 photos", d.photos.length >= 5],
    ["photos", "Caption on every photo", d.photos.length > 0 && d.photos.every((p) => p.caption.trim())],
    ["photos", "Rights confirmed on every photo", d.photos.length > 0 && d.photos.every((p) => p.rights)],
    ["rooms", "At least 2 measured spaces", d.rooms.filter((r) => +r.l > 0 && +r.w > 0).length >= 2],
    ["rooms", "Measurement date", !!d.measuredOn],
    ["logistics", "Max crew", +L.crewMax > 0],
    ["logistics", "Parking (0 is fine)", filled(L.parking)],
    ["logistics", "Power", !!String(L.power).trim()],
    ["logistics", "Access & loading", !!String(L.access).trim()],
    ["logistics", "Restrooms", filled(L.restrooms)],
    ["rules", "At least 5 common rules decided", decided >= 5],
    ["pricing", P.mode === "request" ? "Pricing mode" : "Day rate", P.mode === "request" || +P.day > 0],
    ["pricing", "Refundable deposit", +P.deposit > 0],
    ["pricing", "Minimum hours", +P.minHours > 0],
    ["pricing", "Owner cost (internal)", +P.ownerCost > 0],
    ["pricing", "Cancellation terms", !!P.cancellation],
    ["rights", "Signed owner agreement on file", R.agreement && !!R.agreementFile],
    ["rights", "Owner authority checked", R.authority],
    ["rights", "Media release signed", R.mediaRelease],
    ["rights", "Field verification date", !!R.verifiedOn]
  ].map(([step, label, ok]) => ({ step, label, ok }));
}
const completeness = (d) => { const c = checks(d); return Math.round((c.filter((x) => x.ok).length / c.length) * 100); };
const missingOf = (d) => checks(d).filter((x) => !x.ok);

function displayStatus(d) {
  if (d.status === "Published") return "Published";
  if (d.status === "In review") return "In review";
  if (d.live) return "Changes pending";
  const evidence = missingOf(d).filter((x) => ["photos", "rooms", "rights"].includes(x.step));
  const basicsOk = !missingOf(d).some((x) => x.step === "basics");
  return basicsOk && evidence.length ? "Needs evidence" : "Draft";
}

function ruleLists(d) {
  const out = { allowed: [], onRequest: [], notAllowed: [] };
  for (const [k, v] of Object.entries(d.rules || {})) if (out[v]) out[v].push(k);
  for (const k of Object.keys(out)) (d.extraRules?.[k] || "").split("\n").map((s) => s.trim()).filter(Boolean).forEach((s) => out[k].push(s));
  return out;
}

/* Draft → the public listing shape the site renders. */
function toListing(d) {
  const L = d.logistics, P = d.pricing, R = d.rights;
  const n = parseInt(d.id.slice(4), 10) || 0;
  const xy = ZONE_XY[d.zone] || ZONE_XY.Central;
  const badges = [];
  if (R.verifiedOn) badges.push({ code: "VERIFIED", evidence: `Field visit and measurements, ${fmtDate(R.verifiedOn)}` });
  if (R.neverFilmedDeclared) badges.push({ code: "NEVER_FILMED", evidence: "No known commercial booking through LOCATIONATY; owner-declared" });
  if (R.has360) badges.push({ code: "360", evidence: `360 capture, ${fmtDate(R.verifiedOn || TODAY)}` });
  if (d.publishedOn && daysBetween(d.publishedOn, TODAY) <= 30) badges.push({ code: "NEW", evidence: `Published ${fmtDate(d.publishedOn)}` });
  const photos = d.photos.length ? d.photos : [{ src: "photo-1604134967494-8a9ed3adea0d", caption: "No photos yet" }];
  return {
    id: d.id, name: d.name || "Untitled listing", area: d.area || "—", zone: d.zone || "Central", category: d.category || "Other",
    kind: d.privateAddress ? "residential" : "commercial", privateAddress: !!d.privateAddress,
    blurb: d.blurb, tags: d.tags,
    images: photos.map((p) => p.src), captions: photos.map((p) => p.caption || ""),
    pricing: { mode: P.mode, day: P.mode === "request" ? null : +P.day || null, half: +P.half || null, overtimeHr: +P.overtimeHr || null, deposit: +P.deposit || 0, minHours: +P.minHours || 0 },
    crewMax: +L.crewMax || 0, parking: +L.parking || 0, setting: L.setting || "—", power: L.power || "—", noise: L.noise || "—",
    restrooms: +L.restrooms || 0, makeup: L.makeup || "—", holding: L.holding || "—", access: L.access || "—", daylight: L.daylight || "—", ac: L.ac || "—",
    rooms: d.rooms.length ? d.rooms.map((r) => ({ name: r.name || "Space", l: +r.l || 0, w: +r.w || 0, h: +r.h || null, doors: r.doors || "—" })) : [{ name: "Not measured yet", l: 0, w: 0, h: null, doors: "—" }],
    rules: ruleLists(d), badges, verified: R.verifiedOn || TODAY,
    map: { x: xy.x + ((n * 37) % 60) - 30, y: xy.y + ((n * 53) % 50) - 25 },
    filmedCount: 0, cancellation: P.cancellation || "Shared on quote."
  };
}

/* Approved drafts join the public inventory on load. */
function syncPublished() {
  for (const d of getDrafts()) {
    if (!d.live) continue;
    const l = toListing(d.live); const i = LOCATIONS.findIndex((x) => x.id === d.id);
    if (i >= 0) LOCATIONS[i] = l; else LOCATIONS.push(l);
  }
}

function publishDraft(id) {
  const d = findDraft(id);
  if (!d) return false;
  if (completeness(d) < 100) { toast("Can't publish — this listing still has missing items"); return false; }
  d.publishedOn = d.publishedOn || TODAY;
  d.status = "Published";
  const snap = clone(d); delete snap.live; delete snap.history;
  d.live = snap;
  logHistory(d, d.history.some((h) => /published/i.test(h.what)) ? "Approved changes — live listing updated" : "Approved and published");
  putDraft(d); syncPublished();
  return true;
}

function nextListingId() {
  const nums = [...LOCATIONS.map((l) => l.id), ...getDrafts().map((d) => d.id), ...ARCHIVED_INVENTORY.map((r) => r.id)].map((x) => parseInt(x.slice(4), 10));
  return "LOC-" + String(Math.max(...nums) + 1).padStart(4, "0");
}

/* Downscale an uploaded photo in a canvas so it fits browser storage. */
function shrinkImage(file, max = 1200) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable")); };
    img.src = url;
  });
}

function opsWizard(main, id, stepKey) {
  if (id === "new") {
    const d = blankDraft(nextListingId()); putDraft(d);
    history.replaceState(null, "", `#/ops/listing/${d.id}`); id = d.id;
  }
  let d = findDraft(id);
  if (!d) { main.innerHTML = `<div class="box" style="padding:20px">No draft called ${esc(id)}. <a href="#/ops/inventory">Back to inventory</a></div>`; return; }
  let step = WIZ_STEPS.some(([k]) => k === stepKey) ? stepKey : "basics";
  let saveTimer, lastSaved = "";
  const editedSteps = new Set();

  const stepIdx = () => WIZ_STEPS.findIndex(([k]) => k === step);
  const val = (v) => esc(v ?? "");
  const F = (path, label, opts = {}) => {
    const v = path.split(".").reduce((o, k) => o?.[k], d);
    const req = opts.req ? "" : ` <span class="opt">(optional)</span>`;
    const control = opts.type === "textarea"
      ? `<textarea id="f-${path}" data-f="${path}" rows="${opts.rows || 4}" placeholder="${esc(opts.ph || "")}">${val(v)}</textarea>`
      : opts.options
        ? `<select id="f-${path}" data-f="${path}"><option value="">Choose…</option>${opts.options.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(v) === String(ov) ? "selected" : ""}>${esc(ol)}</option>`; }).join("")}</select>`
        : `<input id="f-${path}" data-f="${path}" type="${opts.type || "text"}" value="${val(v)}" placeholder="${esc(opts.ph || "")}" ${opts.type === "number" ? 'min="0" inputmode="decimal"' : ""}>`;
    return `<div class="field"><label for="f-${path}">${label}${req}</label>${control}${opts.hint ? `<span class="hint">${opts.hint}</span>` : ""}</div>`;
  };
  const chk = (path, label, hint) => { const v = path.split(".").reduce((o, k) => o?.[k], d); return `<label class="check"><input type="checkbox" data-f="${path}" ${v ? "checked" : ""}> <span>${label}${hint ? `<br><span class="small muted">${hint}</span>` : ""}</span></label>`; };

  const STEP_VIEWS = {
    basics: () => `
      <h2>Basics</h2><p class="help">What producers see first. Write it like a location manager would describe it on the phone.</p>
      ${F("name", "Listing name", { req: true, ph: "e.g. Corner Grocery, Al Olaya", hint: "Place type + district. Don't use the owner's name or the street address." })}
      <div class="row2">${F("area", "District", { req: true, ph: "e.g. Al Olaya" })}${F("zone", "Area of Riyadh", { req: true, options: Object.keys(ZONE_XY).map((z) => [z, zoneLabel[z] || z]) })}</div>
      <div class="row2">${F("category", "Category", { req: true, options: CATEGORIES })}${F("logistics.setting", "Setting", { options: ["Indoor", "Outdoor", "Indoor + garden", "Indoor + courtyard", "Indoor + yard", "Indoor + street"] })}</div>
      ${F("blurb", "Description", { req: true, type: "textarea", rows: 5, ph: "What it looks like, what it works for, when it's available.", hint: `<span id="blurbCount">${d.blurb.trim().length}</span> characters · 60 minimum` })}
      <div class="field"><label for="tagIn">Search tags</label>
        <div class="interpret" id="tagList">${d.tags.map((t2, i) => `<span class="chip">${esc(t2)}<button type="button" data-rmtag="${i}" aria-label="Remove tag ${esc(t2)}">×</button></span>`).join("")}</div>
        <div style="display:flex;gap:8px"><input id="tagIn" placeholder="e.g. retro, colourful walls, corridor" style="flex:1"><button class="btn btn-sm" type="button" id="addTag" style="height:46px">Add</button></div>
        <span class="hint">Words producers would type. Press Enter to add. Commas add several at once.</span></div>
      ${chk("privateAddress", "This is a private home", "The public page shows the district only. Exact address and owner contact go to the confirmed production.")}`,

    photos: () => `
      <h2>Photos</h2><p class="help">Wide, level shots from the corners at 1.5 m, lights on. The first photo is the cover. Only upload photos we're allowed to publish.</p>
      <div class="ph-grid">${d.photos.map((p, i) => `
        <div class="ph ${p.rights ? "" : "warn"}">
          <div class="ph-img"><img src="${IMG(p.src, 500)}" alt="${esc(p.caption)}" loading="lazy" decoding="async">${i === 0 ? `<span class="badge" style="position:absolute;top:8px;inset-inline-start:8px">Cover</span>` : ""}</div>
          <div class="pb">
            <input data-ph="${i}" data-pk="caption" value="${val(p.caption)}" placeholder="Caption, e.g. Kitchen, island view" aria-label="Caption for photo ${i + 1}">
            <select data-ph="${i}" data-pk="room" aria-label="Room for photo ${i + 1}"><option value="">Room…</option>${[...new Set([...d.rooms.map((r) => r.name), ...d.photos.map((x) => x.room), "Exterior", "Parking", "Other"].filter(Boolean))].map((r) => `<option ${p.room === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select>
            <label class="check small"><input type="checkbox" data-ph="${i}" data-pk="rights" ${p.rights ? "checked" : ""}> Shot by LOCATIONATY or licensed for publishing</label>
            <div class="ph-act"><button type="button" class="link small" data-mv="${i}:-1" ${i === 0 ? "disabled" : ""}>Move earlier</button><button type="button" class="link small" data-mv="${i}:1" ${i === d.photos.length - 1 ? "disabled" : ""}>Later</button><button type="button" class="link small" data-cover="${i}" ${i === 0 ? "disabled" : ""}>Make cover</button><button type="button" class="link small" data-rmph="${i}" style="color:var(--red)">Remove</button></div>
          </div>
        </div>`).join("")}
        <label class="ph-add"><input type="file" accept="image/*" multiple id="phUp"><span><b>Add photos</b><br><span class="small muted">JPG or PNG · resized in the browser</span></span></label>
      </div>
      <p class="small muted" style="margin-top:12px">${d.photos.length} photo${d.photos.length === 1 ? "" : "s"} · 5 minimum to publish. Photos sent by the owner usually can't be published — book a field capture instead.</p>`,

    rooms: () => `
      <h2>Rooms and measurements</h2><p class="help">Laser-measured on site. Producers plan kit and crew from these numbers, so leave a space out rather than guess.</p>
      ${store.get("loc_crew", null) && d.id === "LOC-0231" ? `<div class="banner teal">Field capture FT-0918 has measurements for this villa. <button class="link" type="button" id="importCrew">Import them</button></div>` : ""}
      <div style="overflow-x:auto"><table class="qtable rooms-ed"><thead><tr><th>Space</th><th class="num">Length (m)</th><th class="num">Width (m)</th><th class="num">Ceiling (m)</th><th>Doors / access</th><th class="num">Area</th><th></th></tr></thead><tbody>
        ${d.rooms.map((r, i) => `<tr>
          <td><input data-rm="${i}" data-rk="name" value="${val(r.name)}" placeholder="e.g. Majlis" aria-label="Space name" style="width:100%;text-align:start;font-family:var(--sans)"></td>
          ${["l", "w", "h"].map((k) => `<td class="num"><input type="number" step="0.01" min="0" data-rm="${i}" data-rk="${k}" value="${val(r[k])}" aria-label="${{ l: "Length", w: "Width", h: "Ceiling" }[k]}" style="width:84px"></td>`).join("")}
          <td><input data-rm="${i}" data-rk="doors" value="${val(r.doors)}" placeholder="e.g. Double door 1.6 m" aria-label="Doors" style="width:100%;text-align:start;font-family:var(--sans)"></td>
          <td class="num" data-area="${i}">${+r.l && +r.w ? Math.round(r.l * r.w) + " m²" : "—"}</td>
          <td><button class="link small" type="button" data-rmroom="${i}" style="color:var(--red)">Remove</button></td></tr>`).join("") || `<tr><td colspan="7" class="muted" style="padding:16px 8px">No spaces yet.</td></tr>`}
      </tbody></table></div>
      <button class="btn btn-sm" type="button" id="addRoom" style="margin-top:12px">Add space</button>
      <div class="row2" style="margin-top:20px">${F("measuredOn", "Measured on", { req: true, type: "date", hint: "Shown on the public page next to the measurements." })}</div>`,

    logistics: () => `
      <h2>Logistics</h2><p class="help">The production facts a coordinator checks before booking a scout.</p>
      <div class="row2">${F("logistics.crewMax", "Max crew on site", { req: true, type: "number", hint: "Including cast. Ask the owner, then sanity-check against floor area." })}${F("logistics.parking", "Vehicles that fit on site", { req: true, type: "number" })}</div>
      ${F("logistics.power", "Power", { req: true, ph: "e.g. 3-phase, 6 circuits, 60A main", hint: "Write “generator required” if the supply can't take lighting." })}
      ${F("logistics.access", "Access & loading", { req: true, ph: "e.g. Goods lift 1.4 × 2.2 m; 2 steps at entrance" })}
      <div class="row2">${F("logistics.restrooms", "Restrooms", { req: true, type: "number" })}${F("logistics.makeup", "Hair & make-up space", { ph: "e.g. Guest suite, 5×4 m" })}</div>
      <div class="row2">${F("logistics.holding", "Holding area", { ph: "e.g. Majlis, ~45 m²" })}${F("logistics.ac", "Air conditioning", { ph: "e.g. Central, can be switched off" })}</div>
      <div class="row2">${F("logistics.noise", "Noise", { ph: "e.g. School 400 m away (7:00–13:30)" })}${F("logistics.daylight", "Daylight", { ph: "e.g. Living room faces south" })}</div>`,

    rules: () => `
      <h2>Rules</h2><p class="help">Agreed with the owner. Producers see three lists: allowed, on request, not allowed. Decide at least five of the common ones.</p>
      <div style="overflow-x:auto"><table class="qtable rules-ed"><thead><tr><th>Activity</th><th>Allowed</th><th>On request</th><th>Not allowed</th><th>Not decided</th></tr></thead><tbody>
        ${RULE_PRESETS.map((r) => `<tr><td>${r}</td>${["allowed", "onRequest", "notAllowed", ""].map((v) => `<td><input type="radio" name="rule-${r}" data-rule="${esc(r)}" value="${v}" ${(d.rules[r] || "") === v ? "checked" : ""} aria-label="${r}: ${v || "not decided"}"></td>`).join("")}</tr>`).join("")}
      </tbody></table></div>
      <h3 style="font-size:14px;font-weight:600;margin:20px 0 8px">Anything else — one per line</h3>
      <div class="rules-extra">${F("extraRules.allowed", "Allowed", { type: "textarea", rows: 3 })}${F("extraRules.onRequest", "On request", { type: "textarea", rows: 3 })}${F("extraRules.notAllowed", "Not allowed", { type: "textarea", rows: 3 })}</div>`,

    pricing: () => {
      const P = d.pricing;
      return `
      <h2>Pricing</h2><p class="help">Producer-facing rates. The owner cost is internal and never leaves Ops.</p>
      <div class="field"><span class="flabel">How the price shows</span><div class="seg">${[["from", "“From” day rate"], ["request", "Rate on request"]].map(([v, l]) => `<label><input type="radio" name="pmode" data-f="pricing.mode" value="${v}" ${P.mode === v ? "checked" : ""}> ${l}</label>`).join("")}</div></div>
      <div class="row2">${P.mode === "from" ? F("pricing.day", "Day rate (SAR, excl. VAT)", { req: true, type: "number" }) : `<div class="field"><span class="flabel">Day rate</span><p class="small muted" style="margin:10px 0 0">Shown as “Rate on request”. Use for places where the rate depends on date or hours.</p></div>`}${F("pricing.half", "Half day (SAR)", { type: "number" })}</div>
      <div class="row2">${F("pricing.overtimeHr", "Overtime per hour (SAR)", { type: "number" })}${F("pricing.minHours", "Minimum hours", { req: true, type: "number" })}</div>
      <div class="row2">${F("pricing.deposit", "Refundable deposit (SAR)", { req: true, type: "number", hint: "Held separately. Not revenue." })}${F("pricing.cancellation", "Cancellation", { req: true, options: ["Free cancellation up to 48 h before.", "Free cancellation up to 72 h before.", "Free cancellation up to 5 days before.", "Free cancellation up to 7 days before.", "Venue terms apply; shared on quote."] })}</div>
      <div class="internal"><span class="label">Internal only</span>
        <div class="row2" style="margin-top:10px">${F("pricing.ownerCost", "Owner cost per day (SAR)", { req: true, type: "number", hint: "What we pay the owner." })}
          <div class="field"><span class="flabel">Gross margin at day rate</span><b id="marginOut" style="font-family:var(--mono);font-size:22px;font-weight:500;margin-top:6px"></b><span class="hint" id="marginNote"></span></div></div>
      </div>`;
    },

    rights: () => {
      const R = d.rights;
      return `
      <h2>Rights & evidence</h2><p class="help">Nothing goes public without these. Every badge on the public page is generated from what's recorded here.</p>
      <div class="ev-list">
        ${chk("rights.authority", "Owner identity and authority checked", "ID seen, and they own the property or have written authority to offer it.")}
        ${chk("rights.agreement", "Owner agreement signed", "Filming permission, fees, deposit, rules, cancellation and publishing rights.")}
        <div class="row2" style="padding-inline-start:28px">${F("rights.agreementDate", "Signed on", { type: "date" })}
          <div class="field"><label for="agFile">Agreement file</label><input type="file" id="agFile" accept=".pdf,image/*" style="padding:10px;height:auto">${R.agreementFile ? `<span class="hint mono">${esc(R.agreementFile)}</span>` : `<span class="hint">Only the file name is stored in this prototype.</span>`}</div></div>
        ${chk("rights.mediaRelease", "Media release signed", "Covers listing photos, 360 and video on LOCATIONATY channels.")}
        <div class="row2">${F("rights.verifiedOn", "Field verification date", { req: true, type: "date", hint: "Date our team visited and checked the facts. Re-check every 6 months." })}</div>
      </div>
      <h3 style="font-size:14px;font-weight:600;margin:24px 0 10px">Badges</h3>
      <table class="qtable"><tbody>
        <tr><td style="width:150px"><span class="badge flat b-VERIFIED">Verified</span></td><td>${R.verifiedOn ? `Shown — “Field visit and measurements, ${fmtDate(R.verifiedOn)}”` : `<span class="muted">Appears once a field verification date is recorded.</span>`}</td></tr>
        <tr><td><span class="badge flat b-NEVER_FILMED">Never filmed</span></td><td>${chk("rights.neverFilmedDeclared", "Owner declares no commercial filming here, and we have no booking on record")}</td></tr>
        <tr><td><span class="badge flat">360 ready</span></td><td>${chk("rights.has360", "360 capture uploaded from the field visit")}</td></tr>
      </tbody></table>`;
    },

    preview: () => {
      const miss = missingOf(d); const pct = completeness(d); const st = displayStatus(d);
      const l = toListing(d);
      return `
      <h2>Preview & submit</h2><p class="help">Check it the way a producer will see it.</p>
      <div class="pv">
        <div class="pv-card">${card(l)}</div>
        <div>
          <div class="pv-stat"><span class="bar" style="width:140px"><i class="${pct < 80 ? "lo" : ""}" style="width:${pct}%"></i></span><b class="mono">${pct}%</b> complete</div>
          ${miss.length ? `<h3 class="small" style="font-weight:600;margin:14px 0 6px">Still missing</h3><ul class="miss">${miss.map((m) => `<li><button class="link" type="button" data-go="${m.step}">${esc(m.label)}</button> <span class="muted small">· ${WIZ_STEPS.find(([k]) => k === m.step)[1]}</span></li>`).join("")}</ul>` : `<p style="margin:14px 0 0">Everything required is in place.</p>`}
          <div class="toolbar">
            <a class="btn btn-sm" href="#/preview/${d.id}" target="_self">Open full page preview</a>
            ${st === "In review" ? `<button class="btn btn-sm btn-ink" type="button" id="approve">Approve and publish</button><button class="btn btn-sm" type="button" id="sendBack">Send back</button>`
              : st === "Published" ? `<a class="btn btn-sm btn-ink" href="#/location/${d.id}">View live</a>`
              : `<button class="btn btn-sm btn-ink" type="button" id="submitRev" ${pct < 100 ? "disabled" : ""}>Submit for approval</button>`}
            ${d.live && st !== "Published" ? `<button class="btn btn-sm" type="button" id="discard">Discard changes</button>` : ""}
          </div>
          <p class="small muted" style="margin-top:10px">${st === "In review" ? "You're an admin, so you can approve. Editors can only submit." : "Submitting sends this to an admin. It isn't public until approved."}</p>
        </div>
      </div>
      <h3 style="font-size:14px;font-weight:600;margin:28px 0 8px">History</h3>
      <ol class="hist">${[...(d.history || [])].reverse().map((h) => `<li><span class="mono muted">${h.at.replace("T", " ")}</span> <b style="font-weight:500">${esc(h.who)}</b> — ${esc(h.what)}</li>`).join("")}</ol>`;
    }
  };

  const tagCls = { Published: "green", "In review": "teal", "Needs evidence": "amber", Draft: "", "Changes pending": "amber" };
  const sideHTML = () => {
    const c = checks(d);
    return WIZ_STEPS.map(([k, label], i) => {
      const own = c.filter((x) => x.step === k); const left = own.filter((x) => !x.ok).length;
      const mark = k === "preview" ? "" : left ? `<span class="tag amber">${left}</span>` : `<span class="tag green" aria-label="complete">✓</span>`;
      return `<button type="button" data-step="${k}" class="${k === step ? "on" : ""}" aria-current="${k === step ? "step" : "false"}"><span><span class="mono muted">${i + 1}</span> ${label}</span>${mark}</button>`;
    }).join("");
  };
  const headHTML = () => {
    const st = displayStatus(d);
    return `<div><div class="small muted"><a href="#/ops/inventory">Inventory</a> / <span class="mono">${d.id}</span></div>
      <h1>${esc(d.name || "Untitled listing")} <span class="tag ${tagCls[st] || ""}" style="vertical-align:middle">${st}</span></h1></div>
      <div class="wiz-meta"><span class="bar"><i class="${completeness(d) < 80 ? "lo" : ""}" style="width:${completeness(d)}%"></i></span><span class="mono">${completeness(d)}%</span><span class="small muted" id="savedNote">${lastSaved}</span></div>`;
  };
  const bannerHTML = () => {
    const st = displayStatus(d);
    if (st === "In review") return `<div class="banner teal">Submitted for approval. Editing now will take it out of review.</div>`;
    if (st === "Published") return `<div class="banner green">Live on the site. Edits are saved as a new version — the live page doesn't change until an admin approves them.</div>`;
    if (st === "Changes pending") return `<div class="banner">You have unapproved changes. The live page still shows the last approved version.</div>`;
    return "";
  };

  const render = () => {
    const i = stepIdx();
    main.innerHTML = `
      <div class="ops-top wiz-head" id="wizHead">${headHTML()}</div>
      <div id="wizBanner">${bannerHTML()}</div>
      <div class="wiz">
        <nav class="wiz-steps" id="wizSide" aria-label="Listing steps">${sideHTML()}</nav>
        <form class="wiz-card form" id="wizForm" novalidate onsubmit="return false">
          ${STEP_VIEWS[step]()}
          <div class="wiz-foot">
            <button class="btn btn-sm" type="button" data-nav="-1" ${i === 0 ? "disabled" : ""}>Back</button>
            ${i < WIZ_STEPS.length - 1 ? `<button class="btn btn-sm btn-ink" type="button" data-nav="1">Next: ${WIZ_STEPS[i + 1][1]}</button>` : ""}
          </div>
        </form>
      </div>`;
    afterRender();
  };
  const refreshChrome = () => { $("#wizSide").innerHTML = sideHTML(); $("#wizHead").innerHTML = headHTML(); $("#wizBanner").innerHTML = bannerHTML(); };
  const afterRender = () => {
    if (step === "pricing") updateMargin();
    if (step === "basics") $("#tagIn").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addTags(); } });
  };
  const updateMargin = () => {
    const day = +d.pricing.day, cost = +d.pricing.ownerCost, out = $("#marginOut"), note = $("#marginNote");
    if (!out) return;
    if (d.pricing.mode === "request" || !day || !cost) { out.textContent = "—"; out.style.color = ""; note.textContent = d.pricing.mode === "request" ? "Set per quote." : "Enter day rate and owner cost."; return; }
    const m = (day - cost) / day; out.textContent = Math.round(m * 100) + "%"; out.style.color = m < 0.2 ? "var(--red)" : "var(--green)";
    note.textContent = m < 0.2 ? "Below the 20% floor — every quote at this rate will need manager approval." : "Within guardrails.";
  };

  /* Every change: mark edited, maybe leave review, autosave. */
  const touched = () => {
    if (d.status === "In review") { d.status = "Draft"; logHistory(d, "Withdrawn from review by edit"); toast("Taken out of review — submit again when ready"); }
    if (d.status === "Published") { d.status = "Draft"; }
    if (!editedSteps.has(step)) { editedSteps.add(step); logHistory(d, `Edited ${WIZ_STEPS[stepIdx()][1].toLowerCase()}`); }
    clearTimeout(saveTimer);
    $("#savedNote") && ($("#savedNote").textContent = "Saving…");
    saveTimer = setTimeout(() => { putDraft(d); lastSaved = "Saved " + nowStamp().slice(11); refreshChrome(); }, 350);
  };
  const setPath = (path, v) => { const ks = path.split("."); let o = d; ks.slice(0, -1).forEach((k) => (o = o[k])); o[ks.at(-1)] = v; };
  const addTags = () => {
    const inp = $("#tagIn"); const vals = inp.value.split(/[,،]/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (!vals.length) return;
    vals.forEach((v) => { if (!d.tags.includes(v)) d.tags.push(v); }); inp.value = ""; touched(); render(); $("#tagIn").focus();
  };

  main.oninput = (e) => {
    const el = e.target;
    if (el.dataset.f && el.type !== "checkbox" && el.type !== "radio") {
      setPath(el.dataset.f, el.value);
      if (el.dataset.f === "blurb") $("#blurbCount").textContent = el.value.trim().length;
      if (el.dataset.f.startsWith("pricing.")) updateMargin();
      if (el.dataset.f === "name") { /* header updates on save */ }
      touched();
    }
    if (el.dataset.ph != null && el.type !== "checkbox" && el.tagName !== "SELECT") { d.photos[+el.dataset.ph][el.dataset.pk] = el.value; touched(); }
    if (el.dataset.rm != null) {
      const r = d.rooms[+el.dataset.rm]; r[el.dataset.rk] = el.value;
      const a = $(`[data-area="${el.dataset.rm}"]`); if (a) a.textContent = +r.l && +r.w ? Math.round(r.l * r.w) + " m²" : "—";
      touched();
    }
  };
  main.onchange = async (e) => {
    const el = e.target;
    if (el.dataset.f && el.type === "checkbox") { setPath(el.dataset.f, el.checked); touched(); if (step === "rights") render(); }
    else if (el.dataset.f && el.type === "radio") { setPath(el.dataset.f, el.value); touched(); render(); }
    else if (el.dataset.f && el.tagName === "SELECT") { setPath(el.dataset.f, el.value); touched(); }
    if (el.dataset.rule) { d.rules[el.dataset.rule] = el.value; touched(); }
    if (el.dataset.ph != null && (el.type === "checkbox" || el.tagName === "SELECT")) { d.photos[+el.dataset.ph][el.dataset.pk] = el.type === "checkbox" ? el.checked : el.value; touched(); render(); }
    if (el.id === "agFile" && el.files[0]) { d.rights.agreementFile = el.files[0].name; touched(); render(); }
    if (el.id === "phUp" && el.files.length) {
      const files = [...el.files]; toast(`Processing ${files.length} photo${files.length > 1 ? "s" : ""}…`);
      for (const f of files) { try { d.photos.push({ src: await shrinkImage(f), caption: "", room: "", rights: false }); } catch { toast(`Couldn't read ${f.name}`); } }
      touched(); render();
    }
  };
  main.onclick = (e) => {
    const b = e.target.closest("button, a"); if (!b) return;
    if (b.dataset.step || b.dataset.go) { step = b.dataset.step || b.dataset.go; history.replaceState(null, "", `#/ops/listing/${d.id}?step=${step}`); render(); main.scrollIntoView({ block: "start" }); return; }
    if (b.dataset.nav) { step = WIZ_STEPS[stepIdx() + +b.dataset.nav][0]; history.replaceState(null, "", `#/ops/listing/${d.id}?step=${step}`); render(); window.scrollTo(0, 0); return; }
    if (b.id === "addTag") return addTags();
    if (b.dataset.rmtag != null) { d.tags.splice(+b.dataset.rmtag, 1); touched(); render(); return; }
    if (b.id === "addRoom") { d.rooms.push({ name: "", l: "", w: "", h: "", doors: "" }); touched(); render(); $$("[data-rk=name]").at(-1).focus(); return; }
    if (b.dataset.rmroom != null) { d.rooms.splice(+b.dataset.rmroom, 1); touched(); render(); return; }
    if (b.dataset.rmph != null) { if (armed(b, "Click again to remove")) { d.photos.splice(+b.dataset.rmph, 1); touched(); render(); } return; }
    if (b.dataset.mv) { const [i, dir] = b.dataset.mv.split(":").map(Number); const j = i + dir; [d.photos[i], d.photos[j]] = [d.photos[j], d.photos[i]]; touched(); render(); return; }
    if (b.dataset.cover != null) { const [p] = d.photos.splice(+b.dataset.cover, 1); d.photos.unshift(p); touched(); render(); return; }
    if (b.id === "importCrew") {
      const crewRooms = store.get("loc_crew", { rooms: {} }).rooms; let n = 0;
      for (const [name, r] of Object.entries(crewRooms)) {
        if (!(+r.l && +r.w)) continue;
        const ex = d.rooms.find((x) => x.name === name);
        if (ex) Object.assign(ex, { l: r.l, w: r.w, h: r.h || ex.h }); else d.rooms.push({ name, l: r.l, w: r.w, h: r.h || "", doors: "" });
        n++;
      }
      if (n) { d.measuredOn = d.measuredOn || TODAY; logHistory(d, `Imported ${n} measured space${n > 1 ? "s" : ""} from field capture FT-0918`); touched(); render(); toast(`Imported ${n} space${n > 1 ? "s" : ""}`); }
      else toast("No measurements in the field capture yet — fill some in the Crew app first");
      return;
    }
    if (b.id === "submitRev") { clearTimeout(saveTimer); d.status = "In review"; logHistory(d, "Submitted for approval"); putDraft(d); toast("Submitted — it's in the admin's approval queue"); render(); return; }
    if (b.id === "approve") { clearTimeout(saveTimer); putDraft(d); if (publishDraft(d.id)) { d = findDraft(d.id); toast("Published — now live on the site"); render(); } return; }
    if (b.id === "sendBack") {
      if (!$("#sendBackNote")) {
        b.closest(".toolbar").insertAdjacentHTML("afterend", `<div class="field" style="margin-top:12px"><label for="sendBackNote">What needs fixing?</label><textarea id="sendBackNote" rows="3" placeholder="The editor sees this note in the listing history"></textarea><div><button class="btn btn-sm btn-ink" type="button" id="sendBackGo">Send back to editor</button></div></div>`);
      }
      $("#sendBackNote").focus(); return;
    }
    if (b.id === "sendBackGo") { const note = $("#sendBackNote").value.trim(); d.status = "Draft"; logHistory(d, `Sent back: ${note || "no note"}`); putDraft(d); render(); return; }
    if (b.id === "discard") { if (!armed(b, "Click again to discard")) return; const keep = { history: d.history, live: d.live }; d = { ...clone(d.live), ...keep, status: "Published" }; logHistory(d, "Discarded unapproved changes (restored live version)"); putDraft(d); toast("Restored the live version"); render(); return; }
  };
  render();
}

function previewListing(m) {
  const d = findDraft(m[1]);
  if (!d) return notFound();
  detail(m, toListing(d));
  setTitle("Preview — " + (d.name || d.id));
  view.insertAdjacentHTML("afterbegin", `<div class="preview-bar"><div class="wrap"><b>Preview</b> — this is how the listing will look. ${d.status === "Published" ? "" : "It isn't public yet."} <a href="#/ops/listing/${d.id}?step=preview">Back to editor</a></div></div>`);
  $$(".panel .actions a, .mobile-cta a").forEach((a) => { a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); a.style.opacity = .5; a.style.pointerEvents = "none"; });
}

syncPublished();

/* Marketplace + supplier portal (js/market.js) plugs in here. */
if (window.MARKET) MARKET.init({ $, $$, esc, store, toast, t, fmtSAR, fmtDate, view, setTitle, getLeads, saveLeads, shrinkImage, armed, TODAY, IMG, routes,
  go: (h) => { if (location.hash === h) route(); else location.hash = h; },
  goQuiet: (h) => { window.__keepScroll = true; if (location.hash === h) route(); else location.hash = h; } });
// Mark the staging site so it is never mistaken for production.
if (/staging|localhost|127\.0\.0\.1/.test(location.hostname)) {
  const bar = document.querySelector(".demo-bar");
  if (bar) bar.insertAdjacentHTML("afterbegin", `<span class="env-tag">${/staging/.test(location.hostname) ? "STAGING" : "LOCAL"}</span>`);
}
/* One Click operations modules (each in its own file). */
const OPS_API = { $, $$, esc, toast, t, fmtSAR, fmtDate, view, setTitle, shrinkImage, armed, TODAY, IMG, routes, opsTabs: OPS_TABS,
  go: (h) => { if (location.hash === h) route(); else location.hash = h; },
  goQuiet: (h) => { window.__keepScroll = true; if (location.hash === h) route(); else location.hash = h; } };
if (window.OPS) OPS.init(OPS_API);
if (window.SOURCING) SOURCING.init(OPS_API);
if (window.OUTREACH) OUTREACH.init(OPS_API);
if (window.CALENDAR) CALENDAR.init(OPS_API);
if (window.PROJECTS) PROJECTS.init(OPS_API);
if (window.QUOTES) QUOTES.init(OPS_API);
if (window.NOTIFY) NOTIFY.init(OPS_API);
if (window.ADDONS) ADDONS.init(OPS_API);
if (window.MESSAGES) MESSAGES.init(OPS_API);
if (window.RELIABILITY) RELIABILITY.init(OPS_API);
if (window.EVIDENCE) EVIDENCE.init(OPS_API);
if (window.CHECKINS) CHECKINS.init(OPS_API);
if (window.FIELD) FIELD.init(OPS_API);
if (window.INSPECT) INSPECT.init(OPS_API);
if (window.AGREEMENTS) AGREEMENTS.init(OPS_API);
if (window.INVOICES) INVOICES.init(OPS_API);
if (window.PAYOUTS) PAYOUTS.init(OPS_API);
if (window.CLOSEOUT) CLOSEOUT.init(OPS_API);
if (window.VERIFICATION) VERIFICATION.init(OPS_API);
if (window.JOBOPS) JOBOPS.init(OPS_API);
if (window.TALENT) TALENT.init({ $, $$, view, setTitle, toast, TODAY, routes, go: (h) => { if (location.hash === h) route(); else location.hash = h; } });
if (window.ACCESS) ACCESS.init({ $, $$, view, setTitle, toast, store, routes });
if (window.LIB) LIB.init({ $, $$, t, view, setTitle, getLeads, saveLeads, TODAY, routes, goQuiet: (h) => { window.__keepScroll = true; if (location.hash === h) route(); else location.hash = h; } });
/* Live backend: load from Supabase first. If it can't be reached, show an error with a retry
   (never demo data: a visitor would think their changes were saved). */
const loadDB = () => (window.DB ? DB.ready({ toast }).catch((e) => { console.error(e); toast("Couldn't load operations data", 5000); }) : Promise.resolve());
const PRIVATE = /^#\/(portal|ops)(?![\w-])/;
function startLive() {
  // The marketplace and the operations tables load side by side, not one after the other.
  return Promise.all([LIVE.init({
    toast,
    onAuth: loadDB,                                   // after sign-in / sign-out: read the tables this login may see
    onReload: route,                                  // after a save conflict reloaded the data
    onRecovery: () => { if (!/^#\/account\/reset/.test(location.hash)) location.hash = "#/account/reset"; else route(); },
    onSignedOut: () => {                              // signed out in another tab, or the session expired
      loadDB().then(() => {
        const h = location.hash;
        if (!PRIVATE.test(h)) { route(); return; }
        toast("You've been signed out", 4000);
        if (h.startsWith("#/portal")) { const next = h.split("?")[0]; const to = "#/portal/login" + (/^#\/portal\/(login|signup|logout)/.test(next) ? "" : "?next=" + encodeURIComponent(next)); if (location.hash === to) route(); else location.hash = to; }
        else route();                                 // Ops shows its sign-in screen
      });
    }
  }), loadDB()]).then(() => {
    liveDown = false;
    // A reset link supabase-js read before the app was listening: open the new-password page.
    if (LIVE.inRecovery() && !/^#\/account\/reset/.test(location.hash)) location.hash = "#/account/reset"; else route();
  }, (e) => { console.error(e); liveDown = true; route(); });
}
if (window.LIVE && LIVE.enabled) {
  view.innerHTML = `<div class="wrap empty"><p class="muted">Loading…</p></div>`;
  startLive();
} else loadDB().then(route);
})();

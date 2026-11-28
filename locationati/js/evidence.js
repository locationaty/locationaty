/* Field evidence photos and videos (arrival proof, inspections), shared by the field modules.
   Live: files go to the private "field-evidence" bucket (supabase/checkins.sql) under the job's
   id, and are shown through signed links that last an hour. Links are asked for in one batch
   per screen and only for photos about to scroll into view, so a long report stays quick.
   Photos are resized on the phone before upload (1600 px JPEG), so they go up fast on 4G.
   Demo: photos are kept in this browser as small JPEGs; videos only until the page reloads. */

window.EVIDENCE = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const BUCKET = "field-evidence";
const MAX_VIDEO = 25 * 1024 * 1024, MAX_PDF = 10 * 1024 * 1024;
const signed = new Map();           // path -> { url, until }
const isPdf = (p) => /\.pdf$/i.test(String(p)) || /#pdf$/.test(String(p));
const isVideo = (p) => /\.(mp4|mov|webm)$/i.test(String(p)) || /#video$/.test(String(p)) || /^data:video/.test(String(p));
// Shown as they are: photos kept in the browser (demo) and the demo's sample photos.
const inline = (p) => /^(data:|blob:)/.test(String(p)) || DB.mode !== "live";

/* Save a photo or video for a job; returns the path to store. what: "arrival", "before", "after", "invoice"… PDFs too (supplier invoices). */
async function upload(file, lineId, what) {
  if (!file) throw new Error("No file");
  const video = /^video\//.test(file.type), pdf = file.type === "application/pdf";
  if (video && file.size > MAX_VIDEO) throw new Error("Videos can be up to 25 MB — record a shorter clip");
  if (pdf && file.size > MAX_PDF) throw new Error("PDFs can be up to 10 MB");
  if (DB.mode !== "live") {
    if (video) return URL.createObjectURL(file) + "#video";
    if (pdf) return URL.createObjectURL(file) + "#pdf";
    return A.shrinkImage(file, 900);
  }
  const ext = pdf ? "pdf" : video ? ((file.name.match(/\.(mp4|mov|webm)$/i) || [, "mp4"])[1].toLowerCase()) : "jpg";
  const body = video || pdf ? file : await (await fetch(await A.shrinkImage(file, 1600))).blob();
  const path = `${lineId}/${what}/${Date.now()}-${Math.floor(Math.random() * 1e6)}.${ext}`;
  const { error } = await LIVE.client.storage.from(BUCKET).upload(path, body, { contentType: pdf ? "application/pdf" : video ? file.type || "video/mp4" : "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

/* A thumbnail placeholder; hydrate() fills in the link when it nears the screen. */
function media(path, alt = "", cls = "ev") {
  if (!path) return `<span class="${cls} ev-none">No photo</span>`;
  const video = isVideo(path);
  if (isPdf(path)) return inline(path) ? `<a class="${cls}" href="${esc(path.replace(/#pdf$/, ""))}" target="_blank" rel="noopener">${esc(alt || "Open PDF")} ↗</a>` : `<a class="${cls}" data-ev="${esc(path)}" target="_blank" rel="noopener">${esc(alt || "Open PDF")} ↗</a>`;
  if (inline(path)) return video ? `<video class="${cls}" src="${esc(path.replace(/#video$/, ""))}" controls preload="metadata" playsinline></video>` : `<img class="${cls}" src="${esc(path)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  return video ? `<video class="${cls}" data-ev="${esc(path)}" controls preload="none" playsinline></video>` : `<img class="${cls}" data-ev="${esc(path)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
}

async function sign(paths) {
  const now = Date.now();
  const want = [...new Set(paths)].filter((p) => !(signed.get(p) && signed.get(p).until > now));
  for (let i = 0; i < want.length; i += 100) {
    const part = want.slice(i, i + 100);
    const { data, error } = await LIVE.client.storage.from(BUCKET).createSignedUrls(part, 3600);
    if (error) { console.warn(error.message); continue; }
    (data || []).forEach((d) => { if (d.signedUrl) signed.set(d.path, { url: d.signedUrl, until: now + 55 * 60e3 }); });
  }
}
let io = null;
const waiting = new Set();
let timer = null;
function flush() {
  timer = null;
  const els = [...waiting]; waiting.clear();
  sign(els.map((e) => e.dataset.ev)).then(() => els.forEach((e) => { const s = signed.get(e.dataset.ev); if (s) { if (e.tagName === "A") e.href = s.url; else e.src = s.url; } }));
}
/* Fill in every placeholder under root, a batch at a time as they scroll near. */
function hydrate(root) {
  const els = [...(root || document).querySelectorAll("[data-ev]:not([src]):not([href])")];
  if (!els.length || DB.mode !== "live") return;
  if (!("IntersectionObserver" in window)) { els.forEach((e) => waiting.add(e)); return flush(); }
  io = io || new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); waiting.add(en.target); } });
    if (waiting.size && !timer) timer = setTimeout(flush, 30);
  }, { rootMargin: "400px" });
  els.forEach((e) => io.observe(e));
}

/* A file input that opens the camera on phones. */
const picker = (name, opts = {}) => `<label class="ev-pick"><input type="file" name="${name}" accept="${opts.accept || (opts.video ? "image/*,video/*" : "image/*")}" ${opts.capture === false ? "" : 'capture="environment"'} ${opts.multiple ? "multiple" : ""}><span>${esc(opts.label || "Take photo")}</span></label>`;

function init(api) { A = api; }
return { init, upload, media, hydrate, picker, isVideo, isPdf };
})();

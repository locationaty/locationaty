/* Realistic 3D digital human for talent profiles (three.js, loaded on first use).

   Data (all CC0 MakeHuman assets, baked by tools/bake_mh.py into models/):
   - human-<gender>.bin  base mesh + skin UVs, arm weights, body / measurement / face targets
   - skins.json + tex/skin-*.jpg  textured skin (light / medium / dark), tinted to the chosen tone
   - <kind>-<name>.bin  hair, brows, lashes, eyes, clothes: each vertex fitted to the body (mhclo)

   The body is morphed to the person (gender, height, weight / build, tape-measured bust, waist and
   hips, shoulders, arms, inseam, neck, face shape), posed with relaxed arms, dressed and lit in a
   grey studio. Everything is real geometry; nothing is a flat image.

   MANNEQUIN.mount(el, body, { interactive, controls, rings, angle }) → Promise<{ update(body), view(name), exportGLB(), destroy() }>
   MANNEQUIN.snapshot(body, w, h) → Promise<dataURL>   (card thumbnails, rendered only when visible)
   MANNEQUIN.normalize(body)       → body with defaults filled in
   MANNEQUIN.measure(body)         → Promise<{ chest, waist, hips, height }> as built (cm) */

window.MANNEQUIN = (() => {
"use strict";
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const EXPORTER_URL = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js";
const script = (src) => new Promise((ok, fail) => { const s = document.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = () => fail(new Error("Couldn't load " + src)); document.head.appendChild(s); });
let loading = null;
const load = () => loading || (loading = window.THREE ? Promise.resolve() : script(THREE_URL).catch((e) => { loading = null; throw e; }));

const SKIN = [["Porcelain", "#f3d9c6"], ["Fair", "#e8c3a6"], ["Light", "#d9a882"], ["Wheat", "#c68f63"], ["Tan", "#a8714a"], ["Brown", "#8a5636"], ["Deep", "#5f3a24"], ["Ebony", "#3f2618"]];
const HAIR = [["Black", "#1b1714"], ["Dark brown", "#3b2618"], ["Brown", "#6b4428"], ["Blonde", "#c9a35e"], ["Red", "#8e3b1f"], ["Grey", "#9a9a98"], ["White", "#ecebe6"]];
const HAIR_STYLES = ["Short", "Bob", "Long", "Ponytail", "Bald", "Hijab", "Ghutra"];
const EYES = [["Dark brown", "#2b1a10", "brown"], ["Brown", "#5a3518", "brownlight"], ["Hazel", "#7a5a2a", "brownlight"], ["Green", "#3f6b3a", "green"], ["Blue", "#3b6ea5", "blue"], ["Grey", "#6b7680", "grey"]];
const BUILDS = ["Slim", "Average", "Athletic", "Heavy-set"];
const FACE_KEYS = ["faceW", "headH", "jawW", "chinH", "noseW", "noseL", "mouthW", "lipsH", "foreheadH", "eyeSize", "eyeGap"];

/* Typical adult measurements (cm), scaled by height when a field is empty. */
const BASE = { Feminine: { chest: 88, waist: 70, hips: 96, shoulder: 37, arm: 56, inseam: 76, neck: 32 }, Masculine: { chest: 100, waist: 84, hips: 98, shoulder: 41, arm: 61, inseam: 81, neck: 38 } };
const BUILD_ADJ = { Slim: [-7, -8, -6], Average: [0, 0, 0], Athletic: [6, -4, 0], "Heavy-set": [16, 22, 14] };
const HEX = /^#[0-9a-f]{6}$/i;
function normalize(b = {}) {
  const body = b.body === "Masculine" ? "Masculine" : "Feminine";
  const build = BUILDS.includes(b.build) ? b.build : "Average";
  const base = BASE[body], adj = BUILD_ADJ[build], ref = body === "Masculine" ? 176 : 164;
  const num = (v, d, lo, hi) => { const n = +v; return v !== "" && v != null && n >= lo && n <= hi ? n : d; };
  const opt = (v, lo, hi) => { const n = +v; return v !== "" && v != null && n >= lo && n <= hi ? n : ""; };
  const height = num(b.height, ref, 100, 220), sc = Math.min(1.1, Math.max(.62, height / ref));
  const style = b.hairStyle === "Bun" ? "Ponytail" : b.hairStyle === "Curly" ? "Short" : b.hairStyle;
  const face = {}; FACE_KEYS.forEach((k) => { const v = +(b.face || {})[k]; if (v) face[k] = Math.max(-1, Math.min(1, v)); });
  return {
    body, build, height,
    weight: opt(b.weight, 25, 250),
    chest: num(b.chest, Math.round((base.chest + adj[0]) * sc), 45, 180),
    waist: num(b.waist, Math.round((base.waist + adj[1]) * sc), 35, 180),
    hips: num(b.hips, Math.round((base.hips + adj[2]) * sc), 45, 190),
    shoulder: opt(b.shoulder, 25, 70), arm: opt(b.arm, 35, 90), inseam: opt(b.inseam, 45, 110), neck: opt(b.neck, 22, 60),
    shoe: b.shoe || "",
    skin: HEX.test(b.skin || "") ? b.skin.toLowerCase() : SKIN[3][1],
    hairColor: HAIR.some(([, c]) => c === b.hairColor) ? b.hairColor : HAIR[0][1],
    hairStyle: HAIR_STYLES.includes(style) ? style : (body === "Masculine" ? "Short" : "Long"),
    eyes: EYES.some(([, c]) => c === b.eyes) ? b.eyes : EYES[0][1],
    face
  };
}
const typical = (p) => { const B = BASE[p.body], sc = p.height / (p.body === "Masculine" ? 176 : 164); return { shoulder: B.shoulder * sc, arm: B.arm * sc, inseam: B.inseam * sc, neck: B.neck * Math.sqrt(sc) }; };

/* ================= Data loading ================= */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const ASSET_V = "3";                                                 // bump when models/ are re-baked so browsers drop old cached copies
const asset = (path) => `models/${path}?v=${ASSET_V}`;
const files = {};
const fetchBin = (url) => files[url] || (files[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); }).catch((e) => { delete files[url]; throw e; }));
const fetchJSON = (url) => files[url] || (files[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); }).catch((e) => { delete files[url]; throw e; }));
function header(buf, magic) {
  const dv = new DataView(buf), m = String.fromCharCode(...new Uint8Array(buf, 0, 4));
  if (m !== magic) throw new Error("Unexpected model file");
  const hl = dv.getUint32(4, true);
  return { h: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), o0: 8 + hl };
}
const view = (buf, o0, b, n) => {
  const o = o0 + b.offset;
  return b.type === "f32" ? new Float32Array(buf, o, n ?? b.length / 4) : b.type === "u16" ? new Uint16Array(buf, o, n ?? b.length / 2) : b.type === "u32" ? new Uint32Array(buf, o, n ?? b.length / 4) : new Uint8Array(buf, o, n ?? b.length);
};

const models = {};
function loadModel(body) {
  const g = body === "Masculine" ? "male" : "female";
  return models[g] || (models[g] = fetchBin(asset(`human-${g}.bin`)).then((buf) => {
    const { h, o0 } = header(buf, "LMH2"), M = { h, n: h.n, nb: h.nBody, T: {}, gender: g };
    for (const b of h.buffers) {
      if (b.name === "pos") M.base = view(buf, o0, b, h.n * 3);
      else if (b.name === "rmap") M.rmap = view(buf, o0, b, h.rn);
      else if (b.name === "uv") M.uv = view(buf, o0, b, h.rn * 2);
      else if (b.name === "idx") M.ridx = view(buf, o0, b, h.tris * 3);
      else if (b.name === "armW") M.armW = view(buf, o0, b, h.n);
      else if (b.name === "foreW") M.foreW = view(buf, o0, b, h.n);
      else if (b.type === "sparse") { const n = b.n, o = o0 + b.offset; M.T[b.name.slice(2)] = { idx: new Uint16Array(buf, o, n), d: new Int16Array(buf, o + 2 * n + ((2 * n) % 4), n * 3), s: b.scale }; }
    }
    M.idx = Uint16Array.from(M.ridx, (r) => M.rmap[r]);         // body triangles on base vertices
    return prepare(M);
  }).catch((e) => { delete models[g]; throw e; }));
}
const proxies = {};
function loadProxy(id) {
  return proxies[id] || (proxies[id] = fetchBin(asset(`${id}.bin`)).then((buf) => {
    const { h, o0 } = header(buf, "LMP1"), X = { h, id };
    for (const b of h.buffers) X[b.name] = view(buf, o0, b);
    X.refs = X.refs.subarray(0, h.n * 3); X.w = X.w.subarray(0, h.n * 3); X.off = X.off.subarray(0, h.n * 3);
    X.rmap = X.rmap.subarray(0, h.rn); X.uv = X.uv.subarray(0, h.rn * 2); X.idx = X.idx.subarray(0, h.tris * 3); X.del = X.del.subarray(0, h.del);
    X.oidx = Uint32Array.from(X.idx, (r) => X.rmap[r]);
    return X;
  }).catch((e) => { delete proxies[id]; throw e; }));
}
const texCache = {}, texLoads = {};
function tex(url, srgb = true) {
  if (!texCache[url]) {
    let done; texLoads[url] = new Promise((ok) => (done = ok));
    const t = new THREE.TextureLoader().load(url, () => done(), undefined, () => { console.warn("Texture failed:", url); done(); });
    if (srgb) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    texCache[url] = t;
  }
  return texCache[url];
}
const isCached = (t) => Object.values(texCache).includes(t);

/* What each look is made of. */
const TOP = "#34373d";                                              // women's fitted top (matches the recoloured texture)
const OUTFIT = { female: ["clothes-female_sportsuit01", "clothes-shoes05"], male: ["clothes-male_casualsuit06", "clothes-shoes05"] };
const HAIRDO = { Short: { female: "hair-short02", male: "hair-short02" }, Bob: { female: "hair-bob01", male: "hair-bob01" }, Long: { female: "hair-long01", male: "hair-long01" }, Ponytail: { female: "hair-ponytail01", male: "hair-ponytail01" } };
const partsFor = (p, g) => {
  const ids = [...OUTFIT[g], "eyebrows-eyebrow001", "eyelashes-eyelashes01", "eyes-high-poly"];
  const hd = HAIRDO[p.hairStyle]; if (hd) ids.push(hd[g]);
  return ids;
};

/* ================= Landmarks (once per model) ================= */
function prepare(M) {
  const P = M.base, H = M.h.height, nb = M.nb, aw = M.armW, T = M.idx;
  const X = (i) => P[i * 3], Y = (i) => P[i * 3 + 1], Z = (i) => P[i * 3 + 2];
  const eyeC = (k) => { const [s, c] = M.h.eyes[k]; const v = [0, 0, 0]; for (let i = s; i < s + c; i++) { v[0] += X(i); v[1] += Y(i); v[2] += Z(i); } return v.map((x) => x / c); };
  const eyeY = (eyeC(0)[1] + eyeC(1)[1]) / 2;
  let zF = -9, zB = 9, chin = -1, skull = 0;
  for (let i = 0; i < nb; i++) {
    if (aw[i] > 5) continue;
    const x = X(i), y = Y(i), z = Z(i);
    if (Math.abs(x) < .015 * H && y > eyeY - .03 * H && y < eyeY + .02 * H) zF = Math.max(zF, z);
    if (y > eyeY - .02 * H && y < eyeY + .06 * H && Math.abs(x) < .03 * H) zB = Math.min(zB, z);
    if (Math.abs(x) < .01 * H && y > eyeY - .1 * H && y < eyeY - .05 * H && (chin < 0 || z > Z(chin))) chin = i;
    if (Math.abs(y - (eyeY + .035 * H)) < .006 * H) skull = Math.max(skull, Math.abs(x));
  }
  const chinY = Y(chin);
  let zn = 0, nn = 0; for (let i = 0; i < nb; i++) if (aw[i] < 5 && Math.abs(Y(i) - (chinY - .03 * H)) < .006 * H) { zn += Z(i); nn++; }
  const zNeck = zn / Math.max(1, nn);
  const tz = (i) => (Z(i) - zB) / (zF - zB);

  // Per-vertex head coordinates for the hijab / ghutra shader (crisp face opening), on render vertices.
  const rn = M.h.rn, aHead = new Float32Array(rn * 4);
  for (let r = 0; r < rn; r++) { const i = M.rmap[r]; aHead.set([X(i) / H, (Y(i) - eyeY) / H, clamp(tz(i), -1, 2), Math.hypot(X(i), Z(i) - zNeck) / H], r * 4); }
  M.aHead = aHead; M.aArm = Float32Array.from(M.rmap, (i) => aw[i] / 255); M.aY = Float32Array.from(M.rmap, (i) => Y(i) / H);
  const piv = [1, -1].map((s) => { const v = [0, 0, 0]; let c = 0; for (let i = 0; i < nb; i++) if (Math.sign(X(i)) === s && aw[i] > 77 && aw[i] < 178) { v[0] += X(i); v[1] += Y(i); v[2] += Z(i); c++; } return v.map((x) => x / Math.max(1, c)); });
  M.aArmD = Float32Array.from(M.rmap, (i) => { const q = piv[X(i) > 0 ? 0 : 1]; return Math.hypot(X(i) - q[0], Y(i) - q[1], Z(i) - q[2]) / H; });
  Object.assign(M, { H, eyeY, chinY, chinIdx: chin, zNeck, chinRel: (chinY - eyeY) / H, tzNeck: (zNeck - zB) / (zF - zB), levelFrac: Object.fromEntries(Object.entries(M.h.levels).map(([k, y]) => [k, y / H])) });

  return M;
}

/* ================= Shaping ================= */
function shapeRaw(M, w) {
  const P = new Float32Array(M.base);
  for (const k in w) {
    const v = w[k], t = M.T[k]; if (!v || !t) continue;
    const s = t.s * v, I = t.idx, D = t.d;
    for (let i = 0; i < I.length; i++) { const j = I[i] * 3, q = i * 3; P[j] += D[q] * s; P[j + 1] += D[q + 1] * s; P[j + 2] += D[q + 2] * s; }
  }
  return P;
}
// Tape-measure the torso at height y: convex hull of the slice loop around the body's centre line.
function slice(M, P, y) {
  const T = M.idx, aw = M.armW, pts = new Map(), adj = new Map();
  const ep = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (!pts.has(k)) { const ya = P[a * 3 + 1], t = (y - ya) / (P[b * 3 + 1] - ya); pts.set(k, [P[a * 3] + (P[b * 3] - P[a * 3]) * t, P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * t]); } return k; };
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2];
    const da = P[a * 3 + 1] - y, db = P[b * 3 + 1] - y, dc = P[c * 3 + 1] - y;
    if ((da > 0 && db > 0 && dc > 0) || (da < 0 && db < 0 && dc < 0)) continue;
    if (aw[a] > 51 || aw[b] > 51 || aw[c] > 51) continue;
    const cut = [];
    if (da * db < 0) cut.push(ep(a, b)); if (db * dc < 0) cut.push(ep(b, c)); if (dc * da < 0) cut.push(ep(c, a));
    if (cut.length === 2) link(cut[0], cut[1]);
  }
  const seen = new Set(); let best = null;
  for (const s of adj.keys()) {
    if (seen.has(s)) continue;
    const comp = [], st = [s];
    while (st.length) { const k = st.pop(); if (seen.has(k)) continue; seen.add(k); comp.push(pts.get(k)); st.push(...adj.get(k)); }
    let lo = 1e9, hi = -1e9; for (const p of comp) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }
    if (lo < 0 && hi > 0 && (!best || comp.length > best.length)) best = comp;
  }
  if (!best) return { per: 0, hull: [] };
  best.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const L = [], U = [];
  for (const p of best) { while (L.length > 1 && cr(L[L.length - 2], L[L.length - 1], p) <= 0) L.pop(); L.push(p); }
  for (let i = best.length - 1; i >= 0; i--) { const p = best[i]; while (U.length > 1 && cr(U[U.length - 2], U[U.length - 1], p) <= 0) U.pop(); U.push(p); }
  const hull = L.slice(0, -1).concat(U.slice(0, -1));
  let per = 0; for (let i = 0; i < hull.length; i++) { const a = hull[i], b = hull[(i + 1) % hull.length]; per += Math.hypot(a[0] - b[0], a[1] - b[1]); }
  return { per, hull };
}
const yRange = (M, P) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < M.nb; i++) { const y = P[i * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; } return [lo, hi]; };

function shape(M, p) {
  const fem = M.gender === "female", w = {}, ty = typical(p);
  const set = (k, v) => { w[k + "_up"] = Math.max(0, v); w[k + "_dn"] = Math.max(0, -v); };
  let [bw, bm] = { Slim: [-.55, -.1], Average: [0, 0], Athletic: [-.25, .8], "Heavy-set": [.9, -.1] }[p.build];
  if (p.weight) bw = clamp((p.weight / (p.height / 100) ** 2 - 22) / 8, -1, 1);        // BMI 22 = average, 30 = full weight target
  set("weight", bw); set("muscle", bm);
  if (fem) set("cup", clamp((p.chest - p.waist - 18) / 14, -1, 1));
  const Ht = p.height / 100, dh = Ht - M.H;
  set("height", clamp(dh / (dh >= 0 ? M.h.coef.height_up.height : -M.h.coef.height_dn.height), -1, 1) * .6);
  // Lengths and widths given in cm: relative to what is typical for this height.
  const rel = (v, typ, span) => (v ? clamp((v / typ - 1) / span, -1, 1) : 0);
  set("shoulder", rel(p.shoulder, ty.shoulder, .12));
  const a = rel(p.arm, ty.arm, .1); set("uarm", a); set("larm", a);
  const l = rel(p.inseam, ty.inseam, .1); set("uleg", l); set("lleg", l);
  set("neck", rel(p.neck, ty.neck, .15));
  for (const k of FACE_KEYS) set(k, p.face[k] || 0);
  // Fit the tape measurements: adjust each measure target against a real slice of the mesh.
  const want = { bust: p.chest / 100, waist: p.waist / 100, hips: p.hips / 100 }, m = { hips: 0, waist: 0, bust: 0 };
  let P, s = 1;
  for (let it = 0; it < 4; it++) {
    for (const k in m) set(k, m[k]);
    P = shapeRaw(M, w);
    const [lo, hi] = yRange(M, P); s = Ht / (hi - lo);
    if (it === 3) break;
    for (const k in m) {
      const cur = slice(M, P, lo + M.levelFrac[k] * (hi - lo)).per * s; if (!cur) continue;
      const r = want[k] - cur, slope = (m[k] > 0 || (m[k] === 0 && r > 0) ? M.h.coef[k + "_up"][k] : -M.h.coef[k + "_dn"][k]) * s;
      if (slope > 1e-4) m[k] = clamp(m[k] + r / slope, -1, 1);
    }
  }
  const [lo] = yRange(M, P);
  for (let i = 0; i < M.n; i++) { P[i * 3] *= s; P[i * 3 + 1] = (P[i * 3 + 1] - lo) * s; P[i * 3 + 2] *= s; }
  const rings = {}; for (const k in m) { const y = M.levelFrac[k] * Ht; const sl = slice(M, P, y); rings[k] = { y, hull: sl.hull, cm: Math.round(sl.per * 100) }; }
  poseArms(M, P);
  return { P, rings };
}

/* Relaxed arms: from the A-pose about the shoulder, plus a slight elbow bend. */
function poseArms(M, P) {
  const T = THREE, n = M.n, aw = M.armW, fw = M.foreW;
  const pivot = (W, s) => { const v = new T.Vector3(); let c = 0; for (let i = 0; i < M.nb; i++) if (Math.sign(P[i * 3]) === s && W[i] > 77 && W[i] < 178) { v.x += P[i * 3]; v.y += P[i * 3 + 1]; v.z += P[i * 3 + 2]; c++; } return v.divideScalar(Math.max(1, c)); };
  const turn = (W, s, q) => {
    const c = pivot(W, s), v = new T.Vector3(), r = new T.Vector3();
    for (let i = 0; i < n; i++) {
      if (!W[i] || Math.sign(P[i * 3]) !== s) continue;
      const k = W[i] / 255; v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      r.copy(v).sub(c).applyQuaternion(q).add(c);
      P[i * 3] += (r.x - v.x) * k; P[i * 3 + 1] += (r.y - v.y) * k; P[i * 3 + 2] += (r.z - v.z) * k;
    }
  };
  [1, -1].forEach((s) => {
    turn(aw, s, new T.Quaternion().setFromEuler(new T.Euler(.28, 0, -s * .5, "XYZ")));
    turn(fw, s, new T.Quaternion().setFromEuler(new T.Euler(-.2, 0, s * .05, "XYZ")));
  });
}

/* Smooth vertex normals on shared topology (no seams at UV splits). */
function normalsOf(P, idx, n) {
  const N = new Float32Array(n * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[i] += nx; N[i + 1] += ny; N[i + 2] += nz; }
  }
  for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
const expand = (src, map, k = 3) => { const out = new Float32Array(map.length * k); for (let r = 0; r < map.length; r++) for (let j = 0; j < k; j++) out[r * k + j] = src[map[r] * k + j]; return out; };

/* Fit a proxy (hair, clothes…) to the posed body: 3 reference vertices + scaled offset (MakeHuman mhclo). */
function fitProxy(X, P) {
  const h = X.h, n = h.n, out = new Float32Array(n * 3), sc = [1, 1, 1];
  ["x", "y", "z"].forEach((ax, k) => { const s = h.scale[ax]; if (s) sc[k] = Math.abs(P[s[0] * 3 + k] - P[s[1] * 3 + k]) / s[2]; });
  for (let i = 0; i < n; i++) {
    const r0 = X.refs[i * 3] * 3, r1 = X.refs[i * 3 + 1] * 3, r2 = X.refs[i * 3 + 2] * 3, w0 = X.w[i * 3], w1 = X.w[i * 3 + 1], w2 = X.w[i * 3 + 2];
    for (let k = 0; k < 3; k++) out[i * 3 + k] = w0 * P[r0 + k] + w1 * P[r1 + k] + w2 * P[r2 + k] + X.off[i * 3 + k] * .1 * sc[k];
  }
  return out;
}

/* ================= Materials ================= */
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
// Tint a texture to a target colour while keeping its detail: colour × (texel / texture average).
function tintColor(target, avg) { const t = lin(target), a = lin(avg || "#808080"); return new THREE.Color(t.r / Math.max(a.r, .02), t.g / Math.max(a.g, .02), t.b / Math.max(a.b, .02)); }
function skinMaterial(p, M, skins) {
  const L = lin(p.skin), lum = .2126 * L.r + .7152 * L.g + .0722 * L.b, tone = lum > .32 ? "light" : lum > .12 ? "medium" : "dark";
  const sk = skins[`${M.gender}-${tone}`];
  // Light tones rendered almost white under the studio lights: ease their brightness down and keep their warmth.
  const hsl = new THREE.Color(p.skin).getHSL({}), Lk = hsl.l > .48 ? .48 + (hsl.l - .48) * .5 : hsl.l;
  const tint = tintColor("#" + new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * (hsl.l > .48 ? 1.15 : 1)), Lk).getHexString(), sk.color);
  const m = new THREE.MeshPhysicalMaterial({ map: tex(asset(sk.map)), color: tint, roughness: .55, metalness: 0, clearcoat: .06, clearcoatRoughness: .6, envMapIntensity: .6 });
  const covered = p.hairStyle === "Hijab" ? 2 : p.hairStyle === "Ghutra" ? 3 : 0;
  // Painted per pixel: head covering (crisp face opening), a fitted base layer under the women's
  // crop top, and long sleeves with a hijab. A shell on top adds the head covering's volume.
  const u = { uMode: { value: covered }, uCloth: { value: lin(covered === 3 && p.hairColor === HAIR[0][1] ? "#f3f1ec" : p.hairColor) }, uChin: { value: M.chinRel }, uTzNeck: { value: M.tzNeck },
    uBase: { value: M.gender === "female" ? 1 : 0 }, uSleeves: { value: covered === 2 ? 1 : 0 }, uLayer: { value: lin(TOP) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aHead;\nattribute float aArm;\nattribute float aY;\nattribute float aArmD;\nvarying vec4 vHead;\nvarying float vArm;\nvarying float vY;\nvarying float vArmD;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvHead = aHead; vArm = aArm; vY = aY; vArmD = aArmD;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vHead; varying float vArm; varying float vY; varying float vArmD; uniform float uMode; uniform vec3 uCloth; uniform float uChin; uniform float uTzNeck; uniform float uBase; uniform float uSleeves; uniform vec3 uLayer; float fabric = 0.0;")
      .replace("#include <map_fragment>", `#include <map_fragment>
{
  float hx = vHead.x, hy = vHead.y, t = vHead.z, rN = vHead.w;
  bool torso = vArm < 0.3;
  if (uBase > 0.5 && torso && vY > 0.53 && vY < 0.76) { diffuseColor.rgb = uLayer; fabric = 1.0; }
  if (uSleeves > 0.5 && !torso && vArmD < 0.215) { diffuseColor.rgb = uLayer; fabric = 1.0; }
  if (uMode > 0.5) {
    float oval = (hx / 0.052) * (hx / 0.052) + ((hy + 0.022) / 0.07) * ((hy + 0.022) / 0.07);
    bool cover = uMode < 2.5
      ? torso && rN < 0.12 && vY > 0.76 + max(0.0, rN - 0.045) * 0.9 && !(t > 0.5 && oval < 0.9025)
      : torso && rN < 0.12 && vY > 0.75 + max(0.0, rN - 0.045) * 0.9 && !(t > 0.5 && oval < 1.21 && hy < 0.026) && !(t > uTzNeck && hy < uChin + 0.012);
    if (cover) { diffuseColor.rgb = uCloth; fabric = 1.0; }
  }
}`).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, fabric);");
  };
  m.customProgramCacheKey = () => "lmh-skin";
  return m;
}
function hairMaterial(X, color) {
  // Recolour by brightness so blond / grey work from dark source textures; alpha-tested strands.
  const m = new THREE.MeshStandardMaterial({ map: tex(asset(X.h.tex.map)), alphaTest: .42, side: THREE.DoubleSide, roughness: .78, metalness: 0, envMapIntensity: .35 });
  const u = { uTint: { value: lin(color) }, uAvgL: { value: .2 } };
  strandLum(asset(X.h.tex.map)).then((l) => { u.uAvgL.value = l; });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uTint; uniform float uAvgL;")
      .replace("#include <map_fragment>", "#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / uAvgL; diffuseColor.rgb = uTint * clamp(sqrt(l), 0.55, 1.45); }");
  };
  m.customProgramCacheKey = () => "lmh-hair";
  return m;
}
// Average brightness of the opaque (strand) pixels of a hair texture, in linear light.
const lumCache = {};
function strandLum(url) {
  if (lumCache[url]) return lumCache[url];
  return (lumCache[url] = texLoads[url].then(() => {
    const img = texCache[url].image; if (!img) return .2;
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.drawImage(img, 0, 0, 64, 64);
    const d = g.getImageData(0, 0, 64, 64).data; let s = 0, n = 0;
    const L = (v) => Math.pow(v / 255, 2.2);
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { s += .2126 * L(d[i]) + .7152 * L(d[i + 1]) + .0722 * L(d[i + 2]); n++; }
    return n ? Math.max(.01, s / n) : .2;
  }));
}
function partMaterial(X, p) {
  const k = X.h.kind, t = X.h.tex || {};
  if (k === "hair") return hairMaterial(X, p.hairColor);
  if (k === "eyebrows" || k === "eyelashes") {
    const m = new THREE.MeshStandardMaterial({ map: t.map ? tex(asset(t.map)) : null, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .8, color: k === "eyebrows" ? tintColor(p.hairStyle === "Hijab" || p.hairColor === HAIR[6][1] ? HAIR[1][1] : p.hairColor, X.h.color) : 0xffffff });
    m.alphaTest = .05;
    return m;
  }
  if (k === "eyes") {
    const e = EYES.find(([, c]) => c === p.eyes) || EYES[0];
    return new THREE.MeshPhysicalMaterial({ map: tex(asset(`tex/eye-${e[2]}.png`)), alphaTest: .5, roughness: .15, clearcoat: 1, clearcoatRoughness: .05 });
  }
  // The sports-suit bump map has empty areas that light up as pale marks at the ankles: plain fabric instead.
  const bump = t.normalMap && !/sportsuit/.test(X.id) ? tex(asset(t.normalMap), false) : null;
  return new THREE.MeshStandardMaterial({ map: t.map ? tex(asset(t.map)) : null, normalMap: bump, roughness: .82, metalness: 0, side: THREE.DoubleSide });
}

/* ================= Figure ================= */
/* Ghutra / hijab: a cloth that sits on the head and hangs down over the shoulders.
   Built as rings from the crown down: each ring follows the widest part of the body above it
   (cloth hangs, it never tucks in under the jaw), with a face opening at the front. */
function shemaghTex() {
  if (texCache.shemagh) return texCache.shemagh;
  const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d");
  g.fillStyle = "#f1efea"; g.fillRect(0, 0, 32, 32); g.fillStyle = "#b0141c";
  g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16);                           // red / white check
  g.fillStyle = "#f1efea"; g.fillRect(6, 6, 4, 4); g.fillStyle = "#b0141c"; g.fillRect(22, 6, 4, 4); g.fillRect(6, 22, 4, 4);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return (texCache.shemagh = t);
}
function drape(M, P, kind, Ht) {
  const T = THREE, nb = M.nb, aw = M.armW, hijab = kind === "Hijab";
  let top = -9, eyeY = 0, ec = 0;
  for (let i = 0; i < nb; i++) if (aw[i] < 5) top = Math.max(top, P[i * 3 + 1]);
  for (const [s0, c] of M.h.eyes) for (let i = s0; i < s0 + c; i++) { eyeY += P[i * 3 + 1]; ec++; }
  eyeY /= ec;
  const chinY = P[M.chinIdx * 3 + 1], browY = eyeY + .022 * Ht, shoulderY = chinY - .055 * Ht;
  let zlo = 9, zhi = -9; for (let i = 0; i < nb; i++) { const y = P[i * 3 + 1]; if (aw[i] < 5 && y > eyeY + .02 * Ht && y < eyeY + .05 * Ht) { zlo = Math.min(zlo, P[i * 3 + 2]); zhi = Math.max(zhi, P[i * 3 + 2]); } }
  const zc = (zlo + zhi) / 2;
  const gap = (hijab ? .007 : .010) * Ht, y0 = top + gap * .6;
  // Hem: lower at the front and back than over the shoulders, like real draped cloth.
  const hem = (a) => { const c = Math.abs(Math.cos(a)); return chinY - (hijab ? .075 + .075 * c * c : .12 + .07 * c) * Ht; };
  const yB = Math.min(hem(0), hem(Math.PI));
  const NR = 56, NA = 96, dy = (y0 - yB) / (NR - 1);
  // Widest body point per row and direction (arms only at the shoulder cap).
  const R = Array.from({ length: NR }, () => new Float32Array(NA));
  for (let i = 0; i < nb; i++) {
    const y = P[i * 3 + 1]; if (y < yB - dy || y > y0) continue;
    if (aw[i] > 26 && (hijab || y < shoulderY - .02 * Ht)) continue;
    const x = P[i * 3], z = P[i * 3 + 2] - zc, row = Math.round((y0 - y) / dy); if (row < 0 || row >= NR) continue;
    const a = ((Math.atan2(x, z) / (2 * Math.PI)) + 1) % 1, k = Math.floor(a * NA) % NA, r = Math.hypot(x, z);
    if (r > R[row][k]) R[row][k] = r;
  }
  for (const row of R) for (let pass = 0; pass < 3; pass++) for (let k = 0; k < NA; k++) if (!row[k]) row[k] = Math.max(row[(k + 1) % NA], row[(k + NA - 1) % NA]);
  // Hang: never narrower than any row above; then soften.
  for (let r = 1; r < NR; r++) for (let k = 0; k < NA; k++) R[r][k] = Math.max(R[r][k], R[r - 1][k]);
  for (let pass = 0; pass < 3; pass++) for (const row of R) { const c = row.slice(); for (let k = 0; k < NA; k++) row[k] = (c[(k + NA - 1) % NA] + 2 * c[k] + c[(k + 1) % NA]) / 4; }
  const rad = (r, a) => { const f = (((a / (2 * Math.PI)) % 1) + 1) % 1 * NA, k = Math.floor(f) % NA, t = f - Math.floor(f); return R[r][k] * (1 - t) + R[r][(k + 1) % NA] * t; };
  // Half-width of the face opening (radians) at a height.
  const open = (y) => {
    if (y >= browY) return 0;
    const arch = Math.sqrt(smooth(browY, browY - .03 * Ht, y));
    if (hijab) return .62 * arch * (1 - smooth(chinY + .012 * Ht, chinY - .012 * Ht, y));
    return (.58 + .55 * smooth(chinY + .01 * Ht, chinY - .12 * Ht, y)) * arch;
  };
  const NC = 120, pos = new Float32Array(NR * (NC + 1) * 3), uv = new Float32Array(NR * (NC + 1) * 2), idx = [];
  for (let r = 0; r < NR; r++) {
    const yr = y0 - r * dy, a0 = open(yr);
    for (let c = 0; c <= NC; c++) {
      const a = a0 + (c / NC) * (2 * Math.PI - 2 * a0);
      // Rows run from the crown to this column's hem (rows above the chin stay level).
      const yh = hem(a), y = yr > chinY ? yr : chinY - (chinY - yr) / (chinY - yB) * (chinY - yh);
      const rf = (y0 - y) / dy, r0 = Math.min(NR - 1, Math.floor(rf)), r1 = Math.min(NR - 1, r0 + 1), hang = smooth(chinY, yh, y);
      let rr = rad(r0, a) + (rad(r1, a) - rad(r0, a)) * (rf - r0) + gap * (r ? 1 : 0) + (hijab ? .006 : .02) * Ht * hang;     // loosens as it falls
      rr *= 1 + (hijab ? .008 : .03) * hang * Math.sin(a * (hijab ? 7 : 13));                         // soft folds below the chin
      const o = (r * (NC + 1) + c);
      pos.set([Math.sin(a) * rr, y, zc + Math.cos(a) * rr], o * 3);
      uv.set([a / (2 * Math.PI) * 80, (y0 - y) / Ht * 80], o * 2);
    }
  }
  for (let r = 0; r < NR - 1; r++) for (let c = 0; c < NC; c++) { const i = r * (NC + 1) + c, j = i + NC + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  // Closed rings (above the face): join the seam's normals so no crease shows.
  const nrm = geo.attributes.normal.array;
  for (let r = 0; r < NR; r++) if (!open(y0 - r * dy)) { const a = r * (NC + 1) * 3, b = (r * (NC + 1) + NC) * 3; for (let k = 0; k < 3; k++) { const m = (nrm[a + k] + nrm[b + k]) / 2; nrm[a + k] = nrm[b + k] = m; } }
  const yA = top - .03 * Ht, rA = Math.max(0, Math.min(NR - 1, Math.round((y0 - yA) / dy)));
  return { geo, zc, yA, agal: { x: rad(rA, Math.PI / 2) + gap * .4, zf: rad(rA, 0) + gap * .4, zb: rad(rA, Math.PI) + gap * .4 } };
}
async function buildFigure(p) {
  const M = await loadModel(p.body), skins = await fetchJSON(asset("skins.json"));
  const parts = await Promise.all(partsFor(p, M.gender).map(loadProxy));
  const T = THREE, g = new T.Group(), H = p.height / 100;
  const { P, rings } = shape(M, p);
  const N = normalsOf(P, M.idx, M.n);
  const add = (geo, mat, shadow = true) => { const m = new T.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = false; g.add(m); return m; };   // shadows go on the floor only (self-shadows read as dark marks)

  // Body (minus what the clothes cover, so skin never pokes through).
  const hidden = new Uint8Array(M.n); parts.forEach((X) => { if (X.h.kind === "clothes") for (const i of X.del) hidden[i] = 1; });
  const keep = []; for (let t = 0; t < M.ridx.length; t += 3) { const a = M.ridx[t], b = M.ridx[t + 1], c = M.ridx[t + 2]; if (!(hidden[M.rmap[a]] && hidden[M.rmap[b]] && hidden[M.rmap[c]])) keep.push(a, b, c); }
  const body = new T.BufferGeometry();
  body.setAttribute("position", new T.BufferAttribute(expand(P, M.rmap), 3));
  body.setAttribute("normal", new T.BufferAttribute(expand(N, M.rmap), 3));
  body.setAttribute("uv", new T.BufferAttribute(M.uv, 2));
  body.setAttribute("aHead", new T.BufferAttribute(M.aHead, 4));
  body.setAttribute("aArm", new T.BufferAttribute(M.aArm, 1));
  body.setAttribute("aY", new T.BufferAttribute(M.aY, 1));
  body.setAttribute("aArmD", new T.BufferAttribute(M.aArmD, 1));
  body.setIndex(new T.BufferAttribute(Uint16Array.from(keep), 1));
  add(body, skinMaterial(p, M, skins));

  // Clothes, shoes, hair, brows, lashes, eyes.
  for (const X of parts) {
    const pos = fitProxy(X, P), nrm = normalsOf(pos, X.oidx, X.h.n);
    if (X.h.kind === "clothes") for (let i = 0; i < pos.length; i++) pos[i] += nrm[i] * .0025;   // a few mm off the skin, so it never pokes through
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(expand(pos, X.rmap), 3));
    geo.setAttribute("normal", new T.BufferAttribute(expand(nrm, X.rmap), 3));
    geo.setAttribute("uv", new T.BufferAttribute(X.uv, 2));
    geo.setIndex(new T.BufferAttribute(X.idx, 1));
    const mesh = add(geo, partMaterial(X, p), X.h.kind !== "eyelashes" && X.h.kind !== "eyebrows");
    if (X.h.kind === "eyebrows" || X.h.kind === "eyelashes") mesh.renderOrder = 2;
  }

  // Hijab / ghutra cloth (+ agal).
  if (p.hairStyle === "Hijab" || p.hairStyle === "Ghutra") {
    const D = drape(M, P, p.hairStyle, H), gh = p.hairStyle === "Ghutra", red = gh && p.hairColor === HAIR[4][1];
    const cloth = new T.MeshStandardMaterial({ color: red ? 0xffffff : lin(gh ? "#ebe9e3" : p.hairColor), map: red ? shemaghTex() : null, roughness: .9, side: T.DoubleSide });
    add(D.geo, cloth);
    if (gh) {
      const agal = new T.MeshPhysicalMaterial({ color: lin("#141414"), roughness: .5, clearcoat: .25 }), A = D.agal, tube = .0045 * H;
      [0, .012 * H].forEach((dy) => {
        const ring = new T.Mesh(new T.TorusGeometry(1, tube / A.x, 12, 80), agal);
        ring.rotation.x = Math.PI / 2; ring.scale.set(A.x + tube, (A.zf + A.zb) / 2 + tube, A.x);
        ring.position.set(0, D.yA - dy, D.zc + (A.zf - A.zb) / 2); ring.castShadow = true; g.add(ring);
      });
    }
  }
  g.userData.rings = rings; g.userData.H = H;
  return g;
}

/* Measurement rings at the real tape positions, with labels (viewer only). */
function ringsGroup(fig, p) {
  const T = THREE, g = new T.Group(), R = fig.userData.rings;
  const mat = new T.LineDashedMaterial({ color: 0xffffff, dashSize: .018, gapSize: .012, transparent: true, opacity: .95, depthTest: false });
  const names = { bust: p.body === "Feminine" ? "Bust" : "Chest", waist: "Waist", hips: "Hips" };
  for (const k of ["bust", "waist", "hips"]) {
    const r = R[k]; if (!r || r.hull.length < 3) continue;
    const pts = r.hull.map(([x, z]) => new T.Vector3(x * 1.012, r.y, z * 1.012)); pts.push(pts[0].clone());
    const line = new T.Line(new T.BufferGeometry().setFromPoints(pts), mat); line.computeLineDistances(); line.renderOrder = 5; g.add(line);
    g.add(label(`${names[k]} ${p[k === "bust" ? "chest" : k]} cm`, Math.max(...r.hull.map((q) => q[0])) + .2, r.y));
  }
  return g;
}
function label(text, x, y) {
  const c = document.createElement("canvas"); c.width = 320; c.height = 84;
  const g = c.getContext("2d"); g.fillStyle = "rgba(30,34,40,.82)"; const r = 18;
  g.beginPath(); g.moveTo(r, 0); g.arcTo(320, 0, 320, 84, r); g.arcTo(320, 84, 0, 84, r); g.arcTo(0, 84, 0, 0, r); g.arcTo(0, 0, 320, 0, r); g.fill();
  g.fillStyle = "#fff"; g.font = "600 38px Inter, system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 160, 44);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(.26, .068, 1); s.position.set(x + .13, y, 0); s.renderOrder = 6;
  return s;
}

/* ================= Studio ================= */
const envs = new WeakMap();
function studioEnv(renderer) {
  if (envs.has(renderer)) return envs.get(renderer);
  const T = THREE, s = new T.Scene();
  s.add(new T.Mesh(new T.BoxGeometry(12, 12, 12), new T.MeshBasicMaterial({ color: new T.Color(.5, .51, .53), side: T.BackSide })));
  const panel = (w, h, pos, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * .98, v * .95), side: T.DoubleSide })); m.position.set(...pos); m.lookAt(0, 1, 0); s.add(m); };
  panel(4, 3, [3.5, 4, 3.5], 5); panel(3, 4, [-4.5, 2.5, -2], 2.6); panel(6, 1.2, [0, 5.5, 0], 2); panel(3, 2, [-4, 1.5, 3.5], 1.8);
  const pm = new T.PMREMGenerator(renderer), t = pm.fromScene(s, .04).texture;
  pm.dispose(); envs.set(renderer, t);
  return t;
}
const LITE = !!navigator.webdriver;                                 // automated test browsers (software graphics): lighter rendering
function setupRenderer(r) {
  if (LITE) r.setPixelRatio(1);
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = !LITE; r.shadowMap.type = THREE.PCFSoftShadowMap;
}
function decor(H) {
  const T = THREE, g = new T.Group();
  const ground = new T.Mesh(new T.PlaneGeometry(6, 6), new T.ShadowMaterial({ opacity: .26 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), grd = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  grd.addColorStop(0, "rgba(20,22,26,.35)"); grd.addColorStop(1, "rgba(20,22,26,0)"); x.fillStyle = grd; x.fillRect(0, 0, 128, 128);
  const ao = new T.Mesh(new T.PlaneGeometry(.75, .5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
  ao.rotation.x = -Math.PI / 2; ao.position.y = .002; g.add(ao);
  // Subtle height marker to the side.
  const X = .5, line = new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 });
  const seg = (a, b) => g.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(...a), new T.Vector3(...b)]), line));
  seg([X, 0, 0], [X, H, 0]); seg([X - .04, H, 0], [X + .04, H, 0]); seg([X - .04, 0, 0], [X + .04, 0, 0]);
  const s = label(`${Math.round(H * 100)} cm`, X - .13, H + .07); s.scale.set(.2, .068, 1); g.add(s);
  return g;
}
async function makeScene(p, renderer, opts = {}) {
  const T = THREE, scene = new T.Scene();
  scene.environment = studioEnv(renderer);
  scene.add(new T.HemisphereLight(0xffffff, 0x8f8a84, .35));
  const key = new T.DirectionalLight(0xfff4ea, 1.5); key.position.set(1.8, 3.6, 3); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 2.4, bottom: -.4, near: .5, far: 10 }); scene.add(key);
  const rim = new T.DirectionalLight(0xe6edff, .85); rim.position.set(-2.6, 2.6, -2.4); scene.add(rim);
  const fig = await buildFigure(p); scene.add(fig);
  const deco = decor(p.height / 100); scene.add(deco);
  const rings = opts.rings ? ringsGroup(fig, p) : null; if (rings) fig.add(rings);
  return { scene, fig, deco, rings };
}
const disposeAll = (obj) => obj.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { if (m.map && !isCached(m.map)) m.map.dispose(); m.dispose(); }); });

/* ================= Interactive viewer ================= */
const VIEWS = { front: { rot: 0, focus: "full" }, side: { rot: Math.PI / 2, focus: "full" }, back: { rot: Math.PI, focus: "full" }, face: { rot: -.15, focus: "face" }, full: { focus: "full" }, reset: { rot: -.35, focus: "full" } };
async function mount(el, body, opts = {}) {
  await load();
  const T = THREE;
  let p = normalize(body);
  const r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); setupRenderer(r);
  let { scene, fig, rings } = await makeScene(p, r, { rings: opts.rings });
  el.appendChild(r.domElement); r.domElement.className = "mq-canvas";
  const cam = new T.PerspectiveCamera(20, 1, .05, 50);
  // Camera state eases towards its target each frame (smooth transitions).
  let dirty = true;                                                  // redraw needed
  const st = { rot: opts.angle ?? -.35, rotT: opts.angle ?? -.35, zoom: 1, zoomT: 1, focus: "full", fy: 0, fyT: 0, dist: 0, distT: 0, vel: 0 };
  const aim = () => {
    const H = p.height / 100, aspect = cam.aspect;
    if (st.focus === "face") { st.fyT = H * .925; st.distT = .36 / Math.tan(10 * Math.PI / 180) / Math.min(1, aspect / .8); }
    else { st.fyT = H * .5; st.distT = Math.max(H * 1.12, .9) / 2 / Math.tan(10 * Math.PI / 180) / Math.min(1, aspect / .62); }
  };
  const size = () => { const w = el.clientWidth || 300, h = el.clientHeight || 400; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); aim(); if (!st.dist) { st.dist = st.distT; st.fy = st.fyT; } dirty = true; };
  const ro = new ResizeObserver(size); ro.observe(el); size();
  // Drag / touch to turn, wheel / pinch to zoom.
  const ptrs = new Map(); let lastX = null, pinch = 0, idle = 0;
  const down = (e) => { ptrs.set(e.pointerId, e); lastX = e.clientX; idle = 0; el.setPointerCapture?.(e.pointerId); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } };
  const move = (e) => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, e);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) st.zoomT = clamp(st.zoomT * pinch / d, .35, 1.6); pinch = d; return; }
    st.vel = (e.clientX - lastX) * .012; st.rotT += st.vel; lastX = e.clientX;
  };
  const up = (e) => { ptrs.delete(e.pointerId); pinch = 0; };
  const wheel = (e) => { e.preventDefault(); st.zoomT = clamp(st.zoomT * (e.deltaY > 0 ? 1.08 : .92), .35, 1.6); idle = 0; };
  if (opts.interactive !== false) { el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("wheel", wheel, { passive: false }); el.style.touchAction = "none"; }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true, raf = 0, alive = true, ver = 0, spin = opts.spin !== false;
  const vis = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); vis.observe(el);
  const ease = (a, b, k) => a + (b - a) * k;
  const tick = () => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    if (!el.isConnected) { api.destroy(); return; }
    if (!visible || document.hidden) return;
    if (!ptrs.size) { st.vel *= .92; st.rotT += st.vel; if (spin && ++idle > 240 && !reduce && !LITE) st.rotT += .003; }
    const moving = Math.abs(st.rot - st.rotT) + Math.abs(st.zoom - st.zoomT) + Math.abs(st.fy - st.fyT) + Math.abs(st.dist - st.distT) > 1e-4;
    if (!moving && !dirty) return;                                   // nothing changed: don't redraw (saves battery)
    dirty = false;
    st.rot = ease(st.rot, st.rotT, .14); st.zoom = ease(st.zoom, st.zoomT, .14); st.fy = ease(st.fy, st.fyT, .12); st.dist = ease(st.dist, st.distT, .12);
    fig.rotation.y = st.rot;
    const d = st.dist * st.zoom; cam.position.set(0, st.fy + (st.focus === "face" ? .02 : .06 * p.height / 100), d); cam.lookAt(0, st.fy, 0);
    r.render(scene, cam);
  };
  raf = requestAnimationFrame(tick);
  texturesReady().then(() => { dirty = true; });                      // redraw once skin / hair textures arrive
  const api = {
    update(b) {
      const next = normalize(b), v = ++ver; p = next;
      return makeScene(next, r, { rings: rings ? true : opts.rings }).then((x) => { if (v !== ver || !alive) { disposeAll(x.scene); return; } disposeAll(scene); ({ scene, fig, rings } = x); aim(); dirty = true; texturesReady().then(() => { dirty = true; }); });
    },
    view(name) { const v = VIEWS[name]; if (!v) return; if (v.rot != null) st.rotT = st.rot + ((v.rot - st.rot) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; st.focus = v.focus; if (name === "reset" || name === "full" || name === "face") st.zoomT = 1; spin = name === "reset"; idle = 0; aim(); },
    zoom(f) { st.zoomT = clamp(st.zoomT * f, .35, 1.6); },
    rings(on) { if (on && !rings) { rings = ringsGroup(fig, p); fig.add(rings); } else if (!on && rings) { fig.remove(rings); disposeAll(rings); rings = null; } dirty = true; return !!rings; },
    async exportGLB() {
      if (!THREE.GLTFExporter) await script(EXPORTER_URL);
      const out = fig.clone(); if (rings) out.remove(out.children.find((c) => c.type === "Group"));
      out.rotation.y = 0;
      return new Promise((ok, fail) => new THREE.GLTFExporter().parse(out, (res) => ok(new Blob([res], { type: "model/gltf-binary" })), { binary: true, onlyVisible: true }, fail));
    },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); vis.disconnect(); disposeAll(scene); r.dispose(); r.domElement.remove(); }
  };
  if (opts.controls) controls(el, api, opts);
  return api;
}

/* Viewer toolbar: views, zoom, measurements, download. */
function controls(el, api, opts) {
  const bar = document.createElement("div"); bar.className = "mq-bar";
  const b = (key, text, title) => `<button type="button" data-mqb="${key}" title="${title}" aria-label="${title}">${text}</button>`;
  bar.innerHTML = `<div class="mq-views">${b("front", "Front", "Front view")}${b("side", "Side", "Side view")}${b("back", "Back", "Back view")}${b("face", "Face", "Face close-up")}${b("full", "Full", "Full body")}</div>
    <div class="mq-tools">${b("in", "+", "Zoom in")}${b("out", "−", "Zoom out")}${b("rings", "Tape", "Show measurements")}${b("reset", "↺", "Reset view")}${opts.download !== false ? b("glb", "GLB", "Download 3D model (GLB)") : ""}</div>`;
  el.appendChild(bar);
  const ringBtn = bar.querySelector('[data-mqb="rings"]'); ringBtn.classList.toggle("on", !!opts.rings);
  bar.addEventListener("pointerdown", (e) => e.stopPropagation());
  bar.addEventListener("click", async (e) => {
    const k = e.target.closest("[data-mqb]")?.dataset.mqb; if (!k) return;
    if (k === "in") api.zoom(.8); else if (k === "out") api.zoom(1.25);
    else if (k === "rings") ringBtn.classList.toggle("on", api.rings(!ringBtn.classList.contains("on")));
    else if (k === "glb") {
      const btn = e.target.closest("button"); btn.disabled = true; btn.textContent = "…";
      try { const blob = await api.exportGLB(); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "locationaty-avatar.glb"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      catch (err) { console.error(err); alert("Couldn't export the 3D model. Please try again."); }
      btn.disabled = false; btn.textContent = "GLB";
    } else { api.view(k); bar.querySelectorAll(".mq-views button").forEach((x) => x.classList.toggle("on", x.dataset.mqb === k)); }
  });
}

/* ================= Stills for cards (one shared renderer, cached) ================= */
let shared = null; const cache = new Map();
async function snapshot(body, w = 300, h = 400) {
  const p = normalize(body), key = JSON.stringify(p) + w + "x" + h;
  if (cache.has(key)) return cache.get(key);
  await load();
  if (!shared) { shared = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); setupRenderer(shared); }
  const { scene, fig, deco } = await makeScene(p, shared);
  deco.children.slice(2).forEach((c) => (c.visible = false));          // no height marker on cards
  await texturesReady();
  shared.setPixelRatio(LITE ? 1 : Math.min(2, devicePixelRatio || 1)); shared.setSize(w, h, false);
  fig.rotation.y = -.3;
  const cam = new THREE.PerspectiveCamera(20, w / h, .1, 50); cam.position.set(0, 1.0, 6.4); cam.lookAt(0, .97, 0);   // one frame for all cards: heights compare
  shared.render(scene, cam);
  const url = shared.domElement.toDataURL("image/png");
  disposeAll(scene);
  cache.set(key, url);
  return url;
}
const texturesReady = () => Promise.all(Object.values(texLoads));
async function measure(body) {
  await load();
  const p = normalize(body), M = await loadModel(p.body), { rings } = shape(M, p);
  return { height: p.height, chest: rings.bust.cm, waist: rings.waist.cm, hips: rings.hips.cm };
}

/* Fill <img data-fig="…"> with a still once it scrolls into view; one at a time, in idle moments. */
const queue = []; let busy = false;
const pump = () => {
  if (busy || !queue.length) return;
  busy = true;
  const img = queue.shift();
  (window.requestIdleCallback || ((f) => setTimeout(f, 16)))(() => {
    let body; try { body = JSON.parse(img.dataset.fig); } catch { busy = false; return pump(); }
    snapshot(body).then((u) => { img.src = u; img.classList.add("ready"); }, (e) => { console.warn(e); img.closest(".mk-fig")?.classList.add("fig-fail"); })
      .finally(() => { busy = false; pump(); });
  });
};
const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); pump(); } }), { rootMargin: "200px" }) : null;
function hydrate(root = document) {
  root.querySelectorAll("img[data-fig]:not([data-q])").forEach((img) => { img.dataset.q = "1"; if (io) io.observe(img); else { queue.push(img); pump(); } });
}
let ht = 0;
new MutationObserver(() => { clearTimeout(ht); ht = setTimeout(hydrate, 50); }).observe(document.documentElement, { childList: true, subtree: true });

return { mount, snapshot, normalize, measure, hydrate, SKIN, HAIR, HAIR_STYLES, EYES, BUILDS, FACE_KEYS };
})();

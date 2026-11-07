/* Realistic 3D human for talent profiles (three.js, loaded on first use).
   Body: MakeHuman base mesh + shape targets (CC0), baked into models/human-*.bin.
   Each profile is morphed to its gender, height, build and tape-measured
   bust/chest, waist and hips, posed with relaxed arms, dressed in a fitted tee,
   leggings and trainers, with eyes, brows and hair or a hijab / ghutra.

   MANNEQUIN.mount(el, body, { interactive: true, angle }) → Promise<{ update(body), destroy() }>
   MANNEQUIN.snapshot(body, w, h) → Promise<dataURL>   (card thumbnails)
   MANNEQUIN.normalize(body) → body with defaults filled in
   MANNEQUIN.SKIN / HAIR / HAIR_STYLES / EYES / BUILDS → option lists for editors */

window.MANNEQUIN = (() => {
"use strict";
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
let loading = null;
const load = () => loading || (loading = window.THREE ? Promise.resolve() : new Promise((ok, fail) => {
  const s = document.createElement("script"); s.src = THREE_URL; s.async = true;
  s.onload = ok; s.onerror = () => { loading = null; fail(new Error("3D library didn't load")); };
  document.head.appendChild(s);
}));

const SKIN = [["Porcelain", "#f3d9c6"], ["Fair", "#e8c3a6"], ["Light", "#d9a882"], ["Wheat", "#c68f63"], ["Tan", "#a8714a"], ["Brown", "#8a5636"], ["Deep", "#5f3a24"], ["Ebony", "#3f2618"]];
const HAIR = [["Black", "#1b1714"], ["Dark brown", "#3b2618"], ["Brown", "#6b4428"], ["Blonde", "#c9a35e"], ["Red", "#8e3b1f"], ["Grey", "#9a9a98"], ["White", "#ecebe6"]];
const HAIR_STYLES = ["Short", "Long", "Bun", "Curly", "Bald", "Hijab", "Ghutra"];
const EYES = [["Dark brown", "#2b1a10"], ["Brown", "#5a3518"], ["Hazel", "#7a5a2a"], ["Green", "#3f6b3a"], ["Blue", "#3b6ea5"], ["Grey", "#6b7680"]];
const BUILDS = ["Slim", "Average", "Athletic", "Heavy-set"];

/* Typical adult measurements (cm) by body shape and build, scaled by height when a field is empty. */
const BASE = { Feminine: { chest: 88, waist: 70, hips: 96 }, Masculine: { chest: 100, waist: 84, hips: 98 } };
const BUILD_ADJ = { Slim: [-7, -8, -6], Average: [0, 0, 0], Athletic: [6, -4, 0], "Heavy-set": [16, 22, 14] };
function normalize(b = {}) {
  const body = b.body === "Masculine" ? "Masculine" : "Feminine";
  const build = BUILDS.includes(b.build) ? b.build : "Average";
  const base = BASE[body], adj = BUILD_ADJ[build], ref = body === "Masculine" ? 176 : 164;
  const num = (v, d, lo, hi) => { const n = +v; return n >= lo && n <= hi ? n : d; };
  const height = num(b.height, ref, 100, 220), sc = Math.min(1.1, Math.max(.62, height / ref));
  return {
    body, build, height,
    chest: num(b.chest, Math.round((base.chest + adj[0]) * sc), 45, 180),
    waist: num(b.waist, Math.round((base.waist + adj[1]) * sc), 35, 180),
    hips: num(b.hips, Math.round((base.hips + adj[2]) * sc), 45, 190),
    shoe: b.shoe || "",
    skin: SKIN.some(([, c]) => c === b.skin) ? b.skin : SKIN[3][1],
    hairColor: HAIR.some(([, c]) => c === b.hairColor) ? b.hairColor : HAIR[0][1],
    hairStyle: HAIR_STYLES.includes(b.hairStyle) ? b.hairStyle : (body === "Masculine" ? "Short" : "Long"),
    eyes: EYES.some(([, c]) => c === b.eyes) ? b.eyes : EYES[0][1]
  };
}

/* ================= Model data ================= */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const models = {};
function loadModel(body) {
  const g = body === "Masculine" ? "male" : "female";
  return models[g] || (models[g] = fetch(`models/human-${g}.bin`)
    .then((r) => { if (!r.ok) throw new Error(`Model ${r.status}`); return r.arrayBuffer(); })
    .then((buf) => prepare(parse(buf)))
    .catch((e) => { delete models[g]; throw e; }));
}
function parse(buf) {
  const dv = new DataView(buf);
  if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== "LMH1") throw new Error("Not a body model");
  const hl = dv.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), o0 = 8 + hl;
  const M = { h, n: h.n, nb: h.nBody, T: {} };
  for (const b of h.buffers) {
    const o = o0 + b.offset;
    if (b.name === "pos") M.base = new Float32Array(buf, o, h.n * 3);
    else if (b.name === "idx") M.idx = new Uint16Array(buf, o, h.tris * 3);
    else if (b.name === "armW") M.armW = new Uint8Array(buf, o, h.n);
    else if (b.name === "foreW") M.foreW = new Uint8Array(buf, o, h.n);
    else if (b.type === "sparse") { const n = b.n; M.T[b.name.slice(2)] = { idx: new Uint16Array(buf, o, n), d: new Int16Array(buf, o + 2 * n + ((2 * n) % 4), n * 3), s: b.scale }; }
  }
  return M;
}

/* Landmarks, clothing regions and hair / covering shells, worked out once per model on the neutral body. */
function prepare(M) {
  const P = M.base, H = M.h.height, nb = M.nb, aw = M.armW;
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
  const tz = (i) => (Z(i) - zB) / (zF - zB);                      // 0 back of head → 1 face
  const isEar = (i) => Math.abs(X(i)) > skull * .97 && Y(i) > eyeY - .05 * H && Y(i) < eyeY + .02 * H && tz(i) > .2 && tz(i) < .8;
  const faceOval = (i, k) => tz(i) > .5 && (X(i) / (.052 * H * k)) ** 2 + ((Y(i) - (eyeY - .022 * H)) / (.07 * H * k)) ** 2 < 1;
  const inHead = (i) => i < nb && aw[i] < 5 && Y(i) > chinY - .01 * H;

  // Clothing: each vertex carries where it sits on the neutral body (height, depth, distance down
  // the arm, arm weight). The shader turns that into a tee, leggings and trainers with clean hems.
  const piv = [1, -1].map((s) => { const v = [0, 0, 0]; let c = 0; for (let i = 0; i < nb; i++) if (Math.sign(X(i)) === s && aw[i] > 77 && aw[i] < 178) { v[0] += X(i); v[1] += Y(i); v[2] += Z(i); c++; } return v.map((x) => x / Math.max(1, c)); });
  M.cloth = new Float32Array(nb * 4);
  for (let i = 0; i < nb; i++) {
    const x = X(i), p = piv[x > 0 ? 0 : 1];
    M.cloth.set([Y(i) / H, Math.hypot(x, Z(i) - zNeck) / H, Math.hypot(x - p[0], Y(i) - p[1], Z(i) - p[2]) / H, aw[i] / 255], i * 4);
  }

  M.head = new Float32Array(nb * 3);
  for (let i = 0; i < nb; i++) M.head.set([X(i) / H, (Y(i) - eyeY) / H, clamp(tz(i), -1, 2)], i * 3);
  Object.assign(M, { skullH: skull * .97 / H, chinRel: (chinY - eyeY) / H, tzNeck: (zNeck - zB) / (zF - zB) });

  const T = M.idx;
  // Neighbour lists → distance from a region's edge, so shells thin out to nothing at their borders.
  const nbr = Array.from({ length: nb }, () => new Set());
  for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k], b = T[t + (k + 1) % 3]; nbr[a].add(b); nbr[b].add(a); }
  const shellOf = (test, ramp = 3) => {
    const inR = new Uint8Array(nb); for (let i = 0; i < nb; i++) if (test(i)) inR[i] = 1;
    const depth = new Float32Array(nb).fill(99), q = [];
    for (let i = 0; i < nb; i++) if (inR[i] && [...nbr[i]].some((j) => !inR[j])) { depth[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h]; if (depth[i] >= ramp) continue; for (const j of nbr[i]) if (inR[j] && depth[j] > depth[i] + 1) { depth[j] = depth[i] + 1; q.push(j); } }
    const verts = [], map = new Int32Array(nb).fill(-1);
    for (let i = 0; i < nb; i++) if (inR[i]) { map[i] = verts.length; verts.push(i); }
    const tris = [];
    for (let t = 0; t < T.length; t += 3) { const a = map[T[t]], b = map[T[t + 1]], c = map[T[t + 2]]; if (a >= 0 && b >= 0 && c >= 0) tris.push(a, b, c); }
    const nb2 = verts.map((i) => [...nbr[i]].map((j) => map[j]).filter((j) => j >= 0));
    return { verts: Uint16Array.from(verts), tris: Uint16Array.from(tris), taper: Float32Array.from(verts, (i) => Math.min(1, depth[i] / ramp)), nbrs: nb2 };
  };
  // Chest smoothed into a sports-top shape (no anatomical detail through the fabric).
  M.chest = []; for (let i = 0; i < nb; i++) if (aw[i] < 20 && Y(i) > .64 * H && Y(i) < .79 * H) M.chest.push([i, [...nbr[i]]]);
  // Cape hem: lowest at the neck, rising towards the shoulder tips.
  const capeIn = (i, low) => { const r = Math.hypot(X(i), Z(i) - zNeck) / H; return r < .12 && Y(i) / H > low + Math.max(0, r - .045) * .9; };
  const hairline = (i) => eyeY - .062 * H + .11 * H * smooth(.3, .92, tz(i));
  M.shells = {
    scalp: shellOf((i) => inHead(i) && Y(i) > hairline(i) && !isEar(i) && !(tz(i) > .72 && Y(i) < eyeY + .046 * H)),
    longFall: shellOf((i) => inHead(i) ? (Y(i) > hairline(i) && !isEar(i) && !(tz(i) > .72 && Y(i) < eyeY + .046 * H)) : (i < nb && aw[i] < 20 && Z(i) < zNeck && Y(i) > .73 * H && Math.abs(X(i)) < .075 * H)),
    brows: shellOf((i) => i < nb && tz(i) > .82 && Y(i) > eyeY + .011 * H && Y(i) < eyeY + .019 * H && Math.abs(X(i)) > .006 * H && Math.abs(X(i)) < .04 * H, 1),
    hijab: shellOf((i) => i < nb && aw[i] < 26 && capeIn(i, .76) && !faceOval(i, .95), 4),
    ghutra: shellOf((i) => i < nb && aw[i] < 26 && capeIn(i, .75) && !(faceOval(i, 1.1) && Y(i) < eyeY + .026 * H) && !(tz(i) > (zNeck - zB) / (zF - zB) && Y(i) < chinY + .012 * H), 4)
  };
  Object.assign(M, { H, eyeY, chinY, zNeck, levelFrac: Object.fromEntries(Object.entries(M.h.levels).map(([k, y]) => [k, y / H])) });
  return M;
}

/* ================= Shaping: build, height and tape measurements ================= */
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
function circumference(M, P, y) {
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
  if (!best) return 0;
  best.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const L = [], U = [];
  for (const p of best) { while (L.length > 1 && cr(L[L.length - 2], L[L.length - 1], p) <= 0) L.pop(); L.push(p); }
  for (let i = best.length - 1; i >= 0; i--) { const p = best[i]; while (U.length > 1 && cr(U[U.length - 2], U[U.length - 1], p) <= 0) U.pop(); U.push(p); }
  const hull = L.slice(0, -1).concat(U.slice(0, -1));
  let per = 0; for (let i = 0; i < hull.length; i++) { const a = hull[i], b = hull[(i + 1) % hull.length]; per += Math.hypot(a[0] - b[0], a[1] - b[1]); }
  return per;
}
const yRange = (M, P) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < M.nb; i++) { const y = P[i * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; } return [lo, hi]; };

function shape(M, p) {
  const fem = M.h.gender === "female", w = {};
  const set = (k, v) => { w[k + "_up"] = Math.max(0, v); w[k + "_dn"] = Math.max(0, -v); };
  const [bw, bm] = { Slim: [-.55, -.1], Average: [0, 0], Athletic: [-.25, .8], "Heavy-set": [.9, -.1] }[p.build];
  set("weight", bw); set("muscle", bm);
  if (fem) set("cup", clamp((p.chest - p.waist - 18) / 14, -1, 1));
  const Ht = p.height / 100, dh = Ht - M.H;
  set("height", clamp(dh / (dh >= 0 ? M.h.coef.height_up.height : -M.h.coef.height_dn.height), -1, 1) * .6);
  // Fit the tape measurements: a few rounds of adjusting each measure target against the real slice.
  const want = { bust: p.chest / 100, waist: p.waist / 100, hips: p.hips / 100 }, m = { hips: 0, waist: 0, bust: 0 };
  let P, s = 1;
  for (let it = 0; it < 4; it++) {
    for (const k in m) set(k, m[k]);
    P = shapeRaw(M, w);
    const [lo, hi] = yRange(M, P); s = Ht / (hi - lo);
    if (it === 3) break;
    for (const k in m) {
      const cur = circumference(M, P, lo + M.levelFrac[k] * (hi - lo)) * s; if (!cur) continue;
      const r = want[k] - cur, slope = (m[k] > 0 || (m[k] === 0 && r > 0) ? M.h.coef[k + "_up"][k] : -M.h.coef[k + "_dn"][k]) * s;
      if (slope > 1e-4) m[k] = clamp(m[k] + r / slope, -1, 1);
    }
  }
  for (let it = 0; it < 4; it++) for (const [i, nb] of M.chest) {
    let x = 0, y = 0, z = 0; for (const j of nb) { x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; }
    P[i * 3] += (x / nb.length - P[i * 3]) * .55; P[i * 3 + 1] += (y / nb.length - P[i * 3 + 1]) * .55; P[i * 3 + 2] += (z / nb.length - P[i * 3 + 2]) * .55;
  }
  const [lo] = yRange(M, P);
  for (let i = 0; i < M.n; i++) { P[i * 3] *= s; P[i * 3 + 1] = (P[i * 3 + 1] - lo) * s; P[i * 3 + 2] *= s; }
  poseArms(M, P);
  return P;
}

/* Relaxed arms: rotate each arm from the A-pose about the shoulder, then a slight elbow bend. */
function poseArms(M, P) {
  const T = THREE, nb = M.nb, aw = M.armW, fw = M.foreW;
  const pivot = (W, s) => { const v = new T.Vector3(); let c = 0; for (let i = 0; i < nb; i++) if (Math.sign(P[i * 3]) === s && W[i] > 77 && W[i] < 178) { v.x += P[i * 3]; v.y += P[i * 3 + 1]; v.z += P[i * 3 + 2]; c++; } return v.divideScalar(Math.max(1, c)); };
  const turn = (W, s, q) => {
    const c = pivot(W, s), v = new T.Vector3(), r = new T.Vector3();
    for (let i = 0; i < nb; i++) {
      if (!W[i] || Math.sign(P[i * 3]) !== s) continue;
      const k = W[i] / 255; v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      r.copy(v).sub(c).applyQuaternion(q).add(c);
      P[i * 3] += (r.x - v.x) * k; P[i * 3 + 1] += (r.y - v.y) * k; P[i * 3 + 2] += (r.z - v.z) * k;
    }
  };
  [1, -1].forEach((s) => {
    turn(aw, s, new T.Quaternion().setFromEuler(new T.Euler(.3, 0, -s * .56, "XYZ")));
    turn(fw, s, new T.Quaternion().setFromEuler(new T.Euler(-.22, 0, s * .06, "XYZ")));
  });
}

/* ================= Figure: body, clothes, eyes, hair ================= */
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const eyeTex = {};
function irisTexture(hex) {
  if (eyeTex[hex]) return eyeTex[hex];
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
  x.fillStyle = "#efe9e2"; x.fillRect(0, 0, 256, 128);
  const cx = 64, cy = 64, g = x.createRadialGradient(cx, cy, 4, cx, cy, 22);
  g.addColorStop(0, "#000"); g.addColorStop(.32, "#000"); g.addColorStop(.36, hex); g.addColorStop(.85, hex); g.addColorStop(1, "#140c07");
  x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, 20, 22, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = "rgba(255,255,255,.75)"; x.beginPath(); x.arc(cx - 5, cy - 7, 3, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return (eyeTex[hex] = t);
}
function buildShell(P, normals, sh, thick, tweak, iters = 0) {
  const T = THREE, n = sh.verts.length, pos = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const i = sh.verts[k], d = thick * sh.taper[k];
    pos[k * 3] = P[i * 3] + normals[i * 3] * d; pos[k * 3 + 1] = P[i * 3 + 1] + normals[i * 3 + 1] * d; pos[k * 3 + 2] = P[i * 3 + 2] + normals[i * 3 + 2] * d;
    if (tweak) tweak(pos, k, i, sh.taper[k]);
  }
  // Soft fabric: relax the shell a few times; its edges stay put on the skin.
  for (let it = 0; it < iters; it++) {
    const prev = pos.slice();
    for (let k = 0; k < n; k++) {
      const nb = sh.nbrs[k], w = .5 * sh.taper[k]; if (!nb.length || !w) continue;
      let x = 0, y = 0, z = 0; for (const j of nb) { x += prev[j * 3]; y += prev[j * 3 + 1]; z += prev[j * 3 + 2]; }
      pos[k * 3] += (x / nb.length - prev[k * 3]) * w; pos[k * 3 + 1] += (y / nb.length - prev[k * 3 + 1]) * w; pos[k * 3 + 2] += (z / nb.length - prev[k * 3 + 2]) * w;
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(sh.tris, 1)); g.computeVertexNormals();
  return g;
}
/* Skin with a fitted tee, leggings and trainers, decided per pixel so hems are clean lines. */
function bodyMaterial(p, M) {
  const T = THREE, m = new T.MeshPhysicalMaterial({ color: lin(p.skin), roughness: .58, metalness: 0, envMapIntensity: .55 });
  const hs = p.hairStyle, mode = hs === "Hijab" ? 2 : hs === "Ghutra" ? 3 : hs === "Bald" ? 0 : 1;
  const u = { uTop: { value: lin(p.body === "Feminine" ? "#3b4250" : "#2f343c") }, uBottom: { value: lin("#1c1f25") }, uShoe: { value: lin("#efede9") },
    uMode: { value: mode }, uHair: { value: lin(mode === 3 && p.hairColor === HAIR[0][1] ? "#f3f1ec" : p.hairColor) },
    uSkull: { value: M.skullH }, uChin: { value: M.chinRel }, uTzNeck: { value: M.tzNeck } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCloth;\nattribute vec3 aHead;\nvarying vec4 vCloth;\nvarying vec3 vHead;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCloth = aCloth;\nvHead = aHead;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec4 vCloth; varying vec3 vHead; uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uShoe; uniform vec3 uHair;
uniform float uMode; uniform float uSkull; uniform float uChin; uniform float uTzNeck; float fabric = 0.0;`).replace("#include <color_fragment>", `#include <color_fragment>
{
  float y = vCloth.x, rN = vCloth.y, arm = vCloth.w;
  bool torso = arm < 0.3;
  bool collar = y < 0.795 || (rN > 0.043 && y < 0.87);        // round crew neck
  bool top = (torso && y >= 0.585 && collar) || (!torso && vCloth.z < 0.085);
  bool legs = torso && y < 0.585 && y >= 0.052;
  bool shoe = torso && y < 0.052;
  if (top) { diffuseColor.rgb = uTop; fabric = 1.0; }
  else if (legs) { diffuseColor.rgb = uBottom; fabric = 1.0; }
  else if (shoe) { diffuseColor.rgb = uShoe; fabric = 0.6; }
  // Hair and head coverings, with crisp hairline / face opening.
  float hx = vHead.x, hy = vHead.y, t = vHead.z;
  bool head = torso && hy > uChin - 0.01;
  float oval = (hx / 0.052) * (hx / 0.052) + ((hy + 0.022) / 0.07) * ((hy + 0.022) / 0.07);
  if (uMode > 0.5 && uMode < 1.5) {
    bool ear = abs(hx) > uSkull && hy > -0.05 && hy < 0.02 && t > 0.2 && t < 0.8;
    float line = -0.062 + 0.11 * smoothstep(0.3, 0.92, t);
    if (head && hy > line && !ear && !(t > 0.72 && hy < 0.046)) { diffuseColor.rgb = uHair; fabric = 0.6; }
  } else if (uMode > 1.5 && uMode < 2.5) {
    if (torso && rN < 0.12 && y > 0.76 + max(0.0, rN - 0.045) * 0.9 && !(t > 0.5 && oval < 0.9025)) { diffuseColor.rgb = uHair; fabric = 1.0; }
  } else if (uMode > 2.5) {
    if (torso && rN < 0.12 && y > 0.75 + max(0.0, rN - 0.045) * 0.9 && !(t > 0.5 && oval < 1.21 && hy < 0.026) && !(t > uTzNeck && hy < uChin + 0.012)) { diffuseColor.rgb = uHair; fabric = 1.0; }
  }
}`).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, fabric);");
  };
  m.customProgramCacheKey = () => "lmh-body";
  return m;
}
function buildFigure(M, p, P) {
  const T = THREE, g = new T.Group(), H = p.height / 100, s = H / M.H;
  const add = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  // Body: skin + clothing drawn per pixel from the neutral-body coordinates.
  const body = new T.BufferGeometry();
  body.setAttribute("position", new T.BufferAttribute(P.slice(0, M.nb * 3), 3));
  body.setAttribute("aCloth", new T.BufferAttribute(M.cloth, 4));
  body.setAttribute("aHead", new T.BufferAttribute(M.head, 3));
  body.setIndex(new T.BufferAttribute(M.idx, 1));
  body.computeVertexNormals();
  const N = body.attributes.normal.array;
  add(body, bodyMaterial(p, M));

  // Eyes
  M.h.eyes.forEach(([start, count]) => {
    const c = new T.Vector3(); for (let i = start; i < start + count; i++) c.add(new T.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); c.divideScalar(count);
    let r = 0; for (let i = start; i < start + count; i++) r = Math.max(r, c.distanceTo(new T.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])));
    const e = new T.Mesh(new T.SphereGeometry(r * .97, 32, 20), new T.MeshPhysicalMaterial({ map: irisTexture(p.eyes), roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }));
    e.position.copy(c); g.add(e);
  });

  const hs = p.hairStyle, hairMat = new T.MeshPhysicalMaterial({ color: lin(p.hairColor), roughness: .55, clearcoat: .25, clearcoatRoughness: .5, side: T.DoubleSide });
  const covered = hs === "Hijab" || hs === "Ghutra";
  add(buildShell(P, N, M.shells.brows, .0012 * H), new THREE.MeshPhysicalMaterial({ color: lin(covered && p.hairColor !== HAIR[0][1] && p.hairColor !== HAIR[1][1] ? HAIR[1][1] : p.hairColor), roughness: .7 }));
  const sc = M.shells;
  if (hs === "Short") add(buildShell(P, N, sc.scalp, .006 * H), hairMat);
  if (hs === "Bun") { add(buildShell(P, N, sc.scalp, .006 * H), hairMat); const b = add(new T.SphereGeometry(.028 * H, 32, 20), hairMat); b.position.set(0, (M.eyeY + .055 * M.H) * s, minZ(P, sc.scalp) - .012 * H); }
  if (hs === "Curly") add(buildShell(P, N, sc.scalp, .012 * H, (pos, k, i, tp) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], b = (Math.sin(x * 160) * Math.sin(y * 150 + 1) * Math.sin(z * 170 + 2)) * .0045 * H * tp; pos[k * 3] += N[i * 3] * b; pos[k * 3 + 1] += N[i * 3 + 1] * b; pos[k * 3 + 2] += N[i * 3 + 2] * b; }), hairMat);
  if (hs === "Long") {
    // Hair hugs the scalp, then falls straight from the back of the head over the upper back.
    const nape = (M.eyeY - .06 * M.H) * s, low = .73 * H, zTop = minZ(P, sc.scalp) - .006 * H, zLow = minZBand(P, M, low) - .012 * H;
    add(buildShell(P, N, sc.longFall, .007 * H, (pos, k) => { const y = pos[k * 3 + 1]; if (y < nape) { const zf = zTop + (zLow - zTop) * clamp((nape - y) / (nape - low), 0, 1); pos[k * 3 + 2] = Math.min(pos[k * 3 + 2], zf); } }), hairMat);
  }
  if (covered) {
    const cloth = new T.MeshPhysicalMaterial({ color: lin(hs === "Ghutra" && p.hairColor === HAIR[0][1] ? "#f3f1ec" : p.hairColor), roughness: .9, side: T.DoubleSide });
    if (hs === "Hijab") {
      // Covers head, ears, neck and shoulders; drapes from under the chin to the chest.
      add(buildShell(P, N, sc.hijab, .011 * H, null, 8), cloth);
    } else {
      // Ghutra: frames the face, falls over the back and shoulders; agal on top.
      const top = .93 * H, low = .78 * H, zBack = minZBand(P, M, top) - .006 * H, zLow = minZBand(P, M, low) - .02 * H, xHead = maxXBand(P, M, top) + .008 * H, xLow = maxXBand(P, M, low, true) * .92;
      add(buildShell(P, N, sc.ghutra, .008 * H, (pos, k) => {
        const y = pos[k * 3 + 1]; if (y > top) return;
        const f = clamp((top - y) / (top - low), 0, 1);
        if (pos[k * 3 + 2] < M.zNeck * s) pos[k * 3 + 2] = Math.min(pos[k * 3 + 2], zBack + (zLow - zBack) * f);
        const xs = xHead + (xLow - xHead) * f; if (Math.abs(pos[k * 3]) > xs * .5) pos[k * 3] = Math.sign(pos[k * 3]) * Math.max(Math.abs(pos[k * 3]), xs * (.75 + .25 * f));
      }, 12), cloth);
      const agal = new T.MeshPhysicalMaterial({ color: lin("#151515"), roughness: .45, clearcoat: .3 });
      const yA = (M.eyeY + .052 * M.H) * s, hx = maxXBand(P, M, yA) + .013 * H, [zb, zf] = zBand(P, M, yA);
      [0, .011 * H].forEach((dy) => { const r = new T.Mesh(new T.TorusGeometry(1, .0042 * H / hx, 12, 72), agal); r.rotation.x = Math.PI / 2; r.scale.set(hx, (zf - zb) / 2 + .013 * H, hx); r.position.set(0, yA + dy, (zf + zb) / 2); r.castShadow = true; g.add(r); });
    }
  }
  return g;
}
const minZ = (P, sh) => { let z = 9; for (const i of sh.verts) z = Math.min(z, P[i * 3 + 2]); return z; };
const zBand = (P, M, y, tol = .006) => { let a = 9, b = -9; for (let i = 0; i < M.nb; i++) if (M.armW[i] < 20 && Math.abs(P[i * 3 + 1] - y) < tol * M.H) { a = Math.min(a, P[i * 3 + 2]); b = Math.max(b, P[i * 3 + 2]); } return [a, b]; };
const minZBand = (P, M, y) => zBand(P, M, y)[0];
const maxZNear = (P, M, y) => { let z = -9; for (let i = 0; i < M.nb; i++) if (M.armW[i] < 20 && Math.abs(P[i * 3]) < .02 && Math.abs(P[i * 3 + 1] - y) < .008 * M.H) z = Math.max(z, P[i * 3 + 2]); return z; };
const maxXBand = (P, M, y, shoulders) => { let x = 0; for (let i = 0; i < M.nb; i++) if ((shoulders ? M.armW[i] < 60 : M.armW[i] < 5) && Math.abs(P[i * 3 + 1] - y) < .006 * M.H) x = Math.max(x, Math.abs(P[i * 3])); return x; };

/* ================= Studio: reflections, lights, shadow, height ruler ================= */
const envs = new WeakMap();
function studioEnv(renderer) {
  if (envs.has(renderer)) return envs.get(renderer);
  const T = THREE, s = new T.Scene();
  s.add(new T.Mesh(new T.BoxGeometry(12, 12, 12), new T.MeshBasicMaterial({ color: new T.Color(.45, .46, .48), side: T.BackSide })));
  const panel = (w, h, pos, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * .97, v * .93), side: T.DoubleSide })); m.position.set(...pos); m.lookAt(0, 1, 0); s.add(m); };
  panel(4, 3, [3.5, 4, 3.5], 6); panel(3, 4, [-4.5, 2.5, -2], 3); panel(6, 1.2, [0, 5.5, 0], 2); panel(3, 2, [-4, 1.5, 3.5], 1.5);
  const pm = new T.PMREMGenerator(renderer), tex = pm.fromScene(s, .04).texture;
  pm.dispose(); envs.set(renderer, tex);
  return tex;
}
function setupRenderer(r) {
  const T = THREE;
  r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .92;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
}
function decor(p) {
  const T = THREE, g = new T.Group();
  const ground = new T.Mesh(new T.PlaneGeometry(6, 6), new T.ShadowMaterial({ opacity: .22 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), grd = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  grd.addColorStop(0, "rgba(15,23,42,.3)"); grd.addColorStop(1, "rgba(15,23,42,0)"); x.fillStyle = grd; x.fillRect(0, 0, 128, 128);
  const ao = new T.Mesh(new T.PlaneGeometry(.7, .5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
  ao.rotation.x = -Math.PI / 2; ao.position.y = .002; g.add(ao);
  const H = p.height / 100, X = -.62;
  const line = new T.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: .55 });
  const seg = (a, b) => g.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(...a), new T.Vector3(...b)]), line));
  seg([X, 0, 0], [X, H, 0]); seg([X - .05, H, 0], [X + .05, H, 0]);
  for (let cm = 25; cm < p.height; cm += 25) seg([X - (cm % 50 ? .012 : .025), cm / 100, 0], [X, cm / 100, 0]);
  const lc = document.createElement("canvas"); lc.width = 256; lc.height = 96;
  const lx = lc.getContext("2d"); lx.font = "600 46px Inter, system-ui, sans-serif"; lx.fillStyle = "#334155"; lx.textAlign = "center"; lx.fillText(`${p.height} cm`, 128, 62);
  const label = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(lc), transparent: true, depthTest: false }));
  label.scale.set(.3, .11, 1); label.position.set(X, H + .085, 0); g.add(label);
  return g;
}
async function makeScene(p, renderer) {
  const M = await loadModel(p.body);
  const T = THREE, scene = new T.Scene();
  scene.environment = studioEnv(renderer);
  scene.add(new T.HemisphereLight(0xffffff, 0x9a8f80, .3));
  const key = new T.DirectionalLight(0xfff1e2, 1.55); key.position.set(2.2, 3.6, 2.8); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 2.4, bottom: -.4, near: .5, far: 10 }); scene.add(key);
  const rim = new T.DirectionalLight(0xdfe7ff, .95); rim.position.set(-2.6, 2.4, -2.6); scene.add(rim);
  const fig = buildFigure(M, p, shape(M, p)); scene.add(fig); scene.add(decor(p));
  return { scene, fig };
}
// Cards: one fixed frame so heights compare across the grid. Viewer: framed to the person.
const camFor = (aspect, H) => {
  const c = new THREE.PerspectiveCamera(20, aspect, .1, 50);
  if (H) { const d = Math.max(H * 1.16, .9) / 2 / Math.tan(10 * Math.PI / 180) / Math.min(1, aspect / .62); c.position.set(0, H * .56, d); c.lookAt(0, H * .5, 0); }
  else { c.position.set(0, 1.0, 6.4); c.lookAt(0, .97, 0); }
  return c;
};
const disposeAll = (obj) => obj.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { if (m.map && !Object.values(eyeTex).includes(m.map)) m.map.dispose(); m.dispose(); }); });

/* ================= Interactive viewer ================= */
async function mount(el, body, opts = {}) {
  await load();
  const T = THREE;
  let p = normalize(body);
  const r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); setupRenderer(r);
  let { scene, fig } = await makeScene(p, r);
  el.appendChild(r.domElement); r.domElement.className = "mq-canvas";
  let cam = camFor(1, p.height / 100);
  let rotY = opts.angle ?? -.45, vel = 0, drag = null, idle = 0, raf = 0, alive = true, ver = 0;
  const size = () => { const w = el.clientWidth || 300, h = el.clientHeight || 400; r.setSize(w, h, false); cam = camFor(w / h, p.height / 100); };
  const ro = new ResizeObserver(size); ro.observe(el); size();
  const down = (e) => { drag = e.clientX; idle = 0; el.setPointerCapture?.(e.pointerId); };
  const move = (e) => { if (drag == null) return; vel = (e.clientX - drag) * .012; rotY += vel; drag = e.clientX; };
  const up = () => { drag = null; };
  if (opts.interactive !== false) { el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true;
  const vis = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); vis.observe(el);
  const tick = () => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    if (!el.isConnected) { api.destroy(); return; }
    if (!visible || document.hidden) return;                 // no work while off screen
    if (drag == null) { vel *= .94; rotY += vel; if (++idle > 90 && !reduce) rotY += .0035; }
    fig.rotation.y = rotY;
    r.render(scene, cam);
  };
  raf = requestAnimationFrame(tick);
  const api = {
    update(b) {
      const next = normalize(b), v = ++ver; p = next;
      makeScene(next, r).then((x) => { if (v !== ver || !alive) { disposeAll(x.scene); return; } disposeAll(scene); ({ scene, fig } = x); idle = 0; size(); });
    },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); vis.disconnect(); disposeAll(scene); r.dispose(); r.domElement.remove(); }
  };
  return api;
}

/* ================= Still images for cards (one shared renderer, cached) ================= */
let shared = null; const cache = new Map();
async function snapshot(body, w = 300, h = 400) {
  const p = normalize(body), key = JSON.stringify(p) + w + "x" + h;
  if (cache.has(key)) return cache.get(key);
  await load();
  const T = THREE;
  if (!shared) { shared = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); setupRenderer(shared); }
  const { scene, fig } = await makeScene(p, shared);
  shared.setPixelRatio(Math.min(2, devicePixelRatio || 1)); shared.setSize(w, h, false);
  fig.rotation.y = -.35;
  shared.render(scene, camFor(w / h));
  const url = shared.domElement.toDataURL("image/png");
  disposeAll(scene);
  cache.set(key, url);
  return url;
}

/* Fill <img data-fig="…"> with a still, only once it scrolls into view.
   Renders one at a time in idle moments so scrolling never stutters. */
const queue = []; let busy = false;
const pump = () => {
  if (busy || !queue.length) return;
  busy = true;
  const img = queue.shift();
  const run = () => {
    let body; try { body = JSON.parse(img.dataset.fig); } catch { busy = false; return pump(); }
    snapshot(body).then((u) => { img.src = u; img.classList.add("ready"); }, () => img.closest(".mk-fig")?.classList.add("fig-fail"))
      .finally(() => { busy = false; pump(); });
  };
  (window.requestIdleCallback || ((f) => setTimeout(f, 16)))(run);
};
const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); pump(); } }), { rootMargin: "200px" }) : null;
function hydrate(root = document) {
  root.querySelectorAll("img[data-fig]:not([data-q])").forEach((img) => {
    img.dataset.q = "1";
    if (io) io.observe(img); else { queue.push(img); pump(); }
  });
}
let ht = 0;
new MutationObserver(() => { clearTimeout(ht); ht = setTimeout(hydrate, 50); }).observe(document.documentElement, { childList: true, subtree: true });

return { mount, snapshot, normalize, hydrate, SKIN, HAIR, HAIR_STYLES, EYES, BUILDS };
})();

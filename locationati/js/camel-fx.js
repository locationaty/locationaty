/* Background art for the supplier sign-in pages: drifting particles gather
   into a walking camel, with a studio camera on a dolly tracking alongside it.
   Then they scatter and form again. Mouse pushes particles away.
   CAMELFX.mount(el) starts it behind el; CAMELFX.unmount() stops it. */

window.CAMELFX = (() => {
"use strict";
const W0 = 300, H0 = 170;          // design box for the scene, scaled to fit
const CAMEL = "#c9a26a", CAM = "#087d80", TRACK = "#94a3b8";
let cv, ctx, raf = 0, host = null, parts = [], targets = [], t0 = 0, dpr = 1;
let box = { x: 0, y: 0, s: 1, a: 1 }, mouse = { x: -1e4, y: -1e4 };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Scene drawn once to an offscreen canvas, then sampled to points ---------- */
// Each part is drawn alone so its points can move on their own (legs swing, camera dollies).
const LEGS = [[70, 92, 0], [86, 94, Math.PI], [140, 94, Math.PI], [156, 92, 0]]; // hip x, hip y, phase
function drawPart(g, part) {
  g.fillStyle = g.strokeStyle = "#000"; g.lineCap = g.lineJoin = "round";
  const line = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  if (part === "camel") {
    g.beginPath(); g.ellipse(112, 82, 50, 18, 0, 0, Math.PI * 2); g.fill();                  // body
    g.beginPath(); g.ellipse(108, 66, 25, 22, -0.1, Math.PI, Math.PI * 2); g.fill();         // hump
    g.beginPath(); g.ellipse(108, 70, 25, 10, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 13; g.beginPath(); g.moveTo(152, 78); g.quadraticCurveTo(180, 84, 184, 46); g.stroke(); // neck
    g.beginPath(); g.ellipse(193, 42, 14, 7, 0.15, 0, Math.PI * 2); g.fill();               // head
    g.beginPath(); g.ellipse(184, 34, 3, 4, 0, 0, Math.PI * 2); g.fill();                   // ear
    line(3, 63, 78, 58, 104);                                                                  // tail
  } else if (part.startsWith("leg")) {
    const [x, y] = LEGS[+part.slice(3)];
    line(6, x, y, x + 1, y + 26, x, y + 50); line(8, x - 2, y + 51, x + 3, y + 51);           // leg + hoof
  } else if (part === "camera") {
    g.beginPath(); g.roundRect(-34, 44, 42, 26, 4); g.fill();                                // body
    g.beginPath(); g.roundRect(8, 50, 16, 14, 2); g.fill();                                   // lens
    g.beginPath(); g.moveTo(24, 47); g.lineTo(33, 42); g.lineTo(33, 72); g.lineTo(24, 67); g.closePath(); g.fill(); // matte box
    g.lineWidth = 4; [[-24, 32], [-2, 32]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.stroke(); }); // film reels
    line(3, -40, 54, -46, 60);                                                                 // handle
    line(3, -13, 70, -13, 82); line(3, -13, 82, -34, 136); line(3, -13, 82, 8, 136); line(3, -13, 82, -13, 136); // tripod
    line(5, -38, 140, 12, 140);                                                                // dolly
    [[-32, 146], [6, 146]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); });
  } else if (part === "track") {
    line(2, -70, 154, 250, 154);
  }
}
function sample(part, step) {
  const c = document.createElement("canvas"), pad = 80;
  c.width = W0 + pad * 2; c.height = H0 + pad;
  const g = c.getContext("2d"); g.translate(pad, 10); drawPart(g, part);
  const d = g.getImageData(0, 0, c.width, c.height).data, out = [];
  for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step) {
    if (d[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] > 128) out.push({ x: x - pad + (Math.random() - .5) * step * .6, y: y - 10 + (Math.random() - .5) * step * .6, part });
  }
  return out;
}
function buildTargets() {
  const step = innerWidth < 700 ? 3.4 : 2.7;
  targets = [...sample("camel", step), ...LEGS.flatMap((_, i) => sample("leg" + i, step)), ...sample("camera", step), ...sample("track", step * 1.6)];
  const n = targets.length;
  // Keep existing particles where possible, add or drop the rest.
  while (parts.length < n + 60) parts.push(freeParticle());
  parts.length = n + 60;
  parts.forEach((p, i) => { p.t = i < n ? targets[i] : null; p.col = p.t ? (p.t.part === "camera" ? CAM : p.t.part === "track" ? TRACK : CAMEL) : (Math.random() < .5 ? CAMEL : CAM); });
}
function freeParticle() {
  return { x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4, r: .8 + Math.random() * 1.1, seed: Math.random() * 1000 };
}

/* ---------- Where the scene sits: beside the card on wide screens, faint behind it on small ones ---------- */
function layout() {
  dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
  const card = host && host.querySelector(".auth-card, .auth");
  const r = card ? card.getBoundingClientRect() : { right: 0, top: innerHeight / 2 - 150, height: 300 };
  const free = innerWidth - r.right - 40;
  if (free > 360) {
    const s = Math.min(2.1, (free - 40) / (W0 + 70));
    box = { x: r.right + 40 + (free - (W0 + 70) * s) / 2 + 70 * s, y: r.top + r.height / 2 - (H0 * s) / 2, s, a: 1 };
  } else {
    const s = Math.min(1.6, (innerWidth - 40) / (W0 + 70));
    box = { x: (innerWidth - (W0 + 70) * s) / 2 + 70 * s, y: Math.max(20, innerHeight - H0 * s - 40), s, a: .35 };
  }
}

/* ---------- Animation ---------- */
const CYCLE = 11000, FORM_AT = 900, SCATTER_AT = 8600;   // ms: drift → form → hold → scatter
function targetPos(tp, time) {
  let { x, y } = tp;
  const k = time / 1000;
  if (tp.part.startsWith("leg")) {                     // legs swing from the hip
    const [hx, hy, ph] = LEGS[+tp.part.slice(3)];
    const a = Math.sin(k * 3.2 + ph) * .32, dx = x - hx, dy = y - hy;
    x = hx + dx * Math.cos(a) - dy * Math.sin(a); y = hy + dx * Math.sin(a) + dy * Math.cos(a);
  }
  if (tp.part === "camel" || tp.part.startsWith("leg")) y += Math.sin(k * 6.4) * 1.4; // stride bob
  if (tp.part === "camera") x += Math.sin(k * .55) * 28;                              // dolly in and out
  return { x: box.x + x * box.s, y: box.y + y * box.s };
}
function frame(now) {
  if (host && !host.isConnected) { unmount(); return; }   // page changed
  raf = requestAnimationFrame(frame);
  const time = now - t0, c = reduce ? 5000 : time % CYCLE;
  const forming = c > FORM_AT && c < SCATTER_AT;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const p of parts) {
    if (p.t && forming) {
      const g = targetPos(p.t, time);
      const pull = Math.min(.09, (c - FORM_AT) / 18000 + .02);
      p.vx += (g.x - p.x) * pull; p.vy += (g.y - p.y) * pull;
      p.vx *= .78; p.vy *= .78;
    } else {
      if (c >= SCATTER_AT && c < SCATTER_AT + 40 && p.t) { p.vx += (Math.random() - .5) * 9; p.vy += (Math.random() - .5) * 9; }
      p.vx += Math.sin((now + p.seed * 50) / 900) * .02; p.vy += Math.cos((now + p.seed * 70) / 1100) * .02;
      p.vx *= .97; p.vy *= .97;
    }
    const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
    if (d2 < 6400) { const f = (1 - d2 / 6400) * 2.2, d = Math.sqrt(d2) || 1; p.vx += dx / d * f; p.vy += dy / d * f; }
    p.x += p.vx; p.y += p.vy;
    if (!p.t || !forming) { if (p.x < -10) p.x = innerWidth + 10; if (p.x > innerWidth + 10) p.x = -10; if (p.y < -10) p.y = innerHeight + 10; if (p.y > innerHeight + 10) p.y = -10; }
    ctx.globalAlpha = (p.t ? .8 : .35) * box.a;
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (box.s > 1.4 ? 1.15 : 1), 0, 6.283); ctx.fill();
  }
  // Recording light on the camera while the shot is formed.
  if (forming && c > 2600 && Math.floor(time / 600) % 2) {
    const g = targetPos({ x: -30, y: 49, part: "camera" }, time);
    ctx.globalAlpha = box.a; ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(g.x, g.y, 2.6 * box.s, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (reduce) cancelAnimationFrame(raf);
}

const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
const onLeave = () => { mouse.x = mouse.y = -1e4; };
let rt = 0;
const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { layout(); buildTargets(); }, 120); };

function mount(el) {
  unmount();
  host = el;
  cv = document.createElement("canvas");
  cv.className = "camel-fx"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  ctx = cv.getContext("2d");
  layout(); buildTargets();
  if (reduce) parts.forEach((p) => { if (p.t) { const g = targetPos(p.t, 0); p.x = g.x; p.y = g.y; } });
  addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  addEventListener("resize", onResize);
  t0 = performance.now();
  raf = requestAnimationFrame(frame);
}
function unmount() {
  cancelAnimationFrame(raf); raf = 0;
  if (cv) cv.remove();
  cv = null; host = null;
  removeEventListener("pointermove", onMove);
  document.removeEventListener("pointerleave", onLeave);
  removeEventListener("resize", onResize);
}
return { mount, unmount };
})();

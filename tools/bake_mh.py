"""Bake MakeHuman CC0 assets into compact binaries for the website's 3D talent profiles.

Usage:
  python3 -I tools/bake_mh.py <mh_src dir> <asset pack dir> <output dir>

  mh_src:     makehuman/data files from github.com/makehumancommunity/makehuman
              (3dobjs/base.obj, rigs/default_weights.mhw, targets/...) — see tools/fetch_mh.py
  asset pack: unzipped parts of makehuman_system_assets_cc0.zip (skins/, hair/, eyebrows/, ...)
  output:     locationati/models

Everything used here is CC0 1.0 (MakeHuman assets licence).

Body file  human-<gender>.bin  ("LMH2"): all base vertices (body + helpers, so clothes and hair
           that are fitted to helper geometry follow the body), body render mesh with UVs,
           arm skin weights, sparse shape targets, tape-measure data.
Proxy file <name>.bin  ("LMP1"): hair / brows / lashes / eyes / clothes, each vertex tied to
           3 base vertices + offset (MakeHuman .mhclo fitting), render mesh with UVs.
Textures:  JPEG (opaque) or PNG (with alpha), resized for the web with macOS `sips`.
"""
import json, math, os, re, struct, subprocess, sys

SRC, PACK, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NB = 13380                                     # body vertices at the start of base.obj
os.makedirs(OUT, exist_ok=True)

# ---------------- helpers ----------------
def read_obj(p, group=None):
    V, VT, F, g = [], [], [], None
    for line in open(p, encoding="utf-8", errors="ignore"):
        if line.startswith("v "): V.append([float(x) for x in line.split()[1:4]])
        elif line.startswith("vt "): VT.append([float(x) for x in line.split()[1:3]])
        elif line.startswith("g "): g = line.split()[1]
        elif line.startswith("f ") and (group is None or g == group):
            F.append([tuple(int(c) - 1 if c else -1 for c in (t.split("/") + ["", ""])[:2]) for t in line.split()[1:]])
    return V, VT, F

def render_mesh(F, VT):
    """Unique (vertex, uv) pairs → render vertices; quads → triangles."""
    key, rmap, uv, tris = {}, [], [], []
    def rv(v, t):
        k = (v, t)
        if k not in key:
            key[k] = len(rmap); rmap.append(v); uv.extend(VT[t] if t >= 0 else (0.0, 0.0))
        return key[k]
    for f in F:
        ids = [rv(v, t) for v, t in f]
        for i in range(1, len(ids) - 1): tris += [ids[0], ids[i], ids[i + 1]]
    return rmap, uv, tris

def read_target(rel):
    d = {}
    for line in open(os.path.join(SRC, "targets", rel)):
        if line.strip() and not line.startswith("#"):
            i, x, y, z = line.split(); d[int(i)] = (float(x) / 10, float(y) / 10, float(z) / 10)
    return d

def pack(magic, header, blobs):
    hj = json.dumps(header, separators=(",", ":")).encode(); hj += b" " * ((-len(hj)) % 4)
    return magic + struct.pack("<I", len(hj)) + hj + b"".join(blobs)

class Buffers:
    def __init__(self): self.list, self.blobs, self.off = [], [], 0
    def add(self, name, data, kind, **extra):
        data += b"\0" * ((-len(data)) % 4)
        self.list.append({"name": name, "type": kind, "offset": self.off, "length": len(data), **extra})
        self.blobs.append(data); self.off += len(data)

def texture(src, dst_name, size, alpha):
    """Resize + convert with sips. Opaque → JPEG, alpha → PNG."""
    dst = os.path.join(OUT, "tex", dst_name + (".png" if alpha else ".jpg"))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    args = ["sips", "-Z", str(size), src, "--out", dst]
    if not alpha: args[1:1] = ["-s", "format", "jpeg", "-s", "formatOptions", "82"]
    subprocess.run(args, check=True, capture_output=True)
    return "tex/" + os.path.basename(dst)

def avg_color(path):
    """Average colour of a texture (a 1×1 resize via sips, read back as BMP)."""
    tmp = os.path.join(OUT, ".avg.bmp")
    subprocess.run(["sips", "-s", "format", "bmp", "-z", "1", "1", path, "--out", tmp], check=True, capture_output=True)
    b = open(tmp, "rb").read(); os.remove(tmp)
    off = struct.unpack("<I", b[10:14])[0]; bpp = struct.unpack("<H", b[28:30])[0]
    px = b[off:off + bpp // 8]
    return "#%02x%02x%02x" % (px[2], px[1], px[0])

# ---------------- body ----------------
V, VT, F = read_obj(os.path.join(SRC, "3dobjs", "base.obj"), "body")
N = len(V)
rmap, uv, tris = render_mesh(F, VT)
otris = [rmap[i] for i in tris]                               # body triangles in base-vertex indices

weights = json.load(open(os.path.join(SRC, "rigs", "default_weights.mhw")))["weights"]
def bone_sum(prefixes):
    w = [0.0] * N
    for b, lst in weights.items():
        if b.startswith(prefixes):
            for i, x in lst:
                if i < N: w[i] += x
    return [min(1.0, x) for x in w]
arm_w = bone_sum(("upperarm", "lowerarm", "wrist", "metacarpal", "finger"))
fore_w = bone_sum(("lowerarm", "wrist", "metacarpal", "finger"))

def circumference(P, y):
    pts, adj = {}, {}
    def ept(a, b):
        key = (a, b) if a < b else (b, a)
        if key not in pts:
            pa, pb = P[a], P[b]; t = (y - pa[1]) / (pb[1] - pa[1])
            pts[key] = (pa[0] + (pb[0] - pa[0]) * t, pa[2] + (pb[2] - pa[2]) * t)
        return key
    for k in range(0, len(otris), 3):
        tri = otris[k:k + 3]
        if max(arm_w[i] for i in tri) > .2: continue                     # tape goes round the torso, not the arms
        cut = [ept(a, b) for a, b in ((tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])) if (P[a][1] - y) * (P[b][1] - y) < 0]
        if len(cut) == 2:
            adj.setdefault(cut[0], set()).add(cut[1]); adj.setdefault(cut[1], set()).add(cut[0])
    seen, best = set(), None
    for s in adj:
        if s in seen: continue
        comp, stack = [], [s]
        while stack:
            k = stack.pop()
            if k in seen: continue
            seen.add(k); comp.append(pts[k]); stack += adj[k]
        xs = [p[0] for p in comp]
        if min(xs) < 0 < max(xs) and (best is None or len(comp) > len(best)): best = comp
    if not best: return None
    h = sorted(set(best))
    cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in h:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(h):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    hull = lo[:-1] + up[:-1]
    return sum(math.dist(hull[i], hull[(i + 1) % len(hull)]) for i in range(len(hull)))

MEASURE = (("bust", "bust-circ"), ("waist", "waist-circ"), ("hips", "hips-circ"), ("shoulder", "shoulder-dist"), ("thigh", "thigh-circ"),
           ("arm", "upperarm-circ"), ("neck", "neck-circ"), ("uarm", "upperarm-length"), ("larm", "lowerarm-length"),
           ("uleg", "upperleg-height"), ("lleg", "lowerleg-height"))
FACE = {"faceW": "head/head-scale-horiz", "headH": "head/head-scale-vert", "jawW": "chin/chin-width", "chinH": "chin/chin-height",
        "noseW": "nose/nose-scale-horiz", "noseL": "nose/nose-scale-vert", "mouthW": "mouth/mouth-scale-horiz",
        "lipsH": "mouth/mouth-scale-vert", "foreheadH": "forehead/forehead-scale-vert"}

def bake_body(gender):
    base = [[c / 10 for c in v] for v in V]
    for e in ("african", "asian", "caucasian"):                          # even ethnic mix
        for i, d in read_target(f"macrodetails/{e}-{gender}-young.target").items():
            if i < N: base[i] = [base[i][a] + d[a] / 3 for a in range(3)]
    miny = min(p[1] for p in base[:NB]); base = [[p[0], p[1] - miny, p[2]] for p in base]
    H = max(p[1] for p in base[:NB])

    T = {"weight_up": f"macrodetails/universal-{gender}-young-averagemuscle-maxweight.target",
         "weight_dn": f"macrodetails/universal-{gender}-young-averagemuscle-minweight.target",
         "muscle_up": f"macrodetails/universal-{gender}-young-maxmuscle-averageweight.target",
         "muscle_dn": f"macrodetails/universal-{gender}-young-minmuscle-averageweight.target",
         "height_up": f"macrodetails/height/{gender}-young-averagemuscle-averageweight-maxheight.target",
         "height_dn": f"macrodetails/height/{gender}-young-averagemuscle-averageweight-minheight.target"}
    for k, nm in MEASURE: T[f"{k}_up"] = f"measure/measure-{nm}-incr.target"; T[f"{k}_dn"] = f"measure/measure-{nm}-decr.target"
    for k, rel in FACE.items(): T[f"{k}_up"] = f"{rel}-incr.target"; T[f"{k}_dn"] = f"{rel}-decr.target"
    if gender == "female":
        T["cup_up"] = "breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness.target"
        T["cup_dn"] = "breast/female-young-averagemuscle-averageweight-mincup-averagefirmness.target"
    # Eyes: one control for both sides.
    eyes = {"eyeSize_up": ("eyes/l-eye-scale-incr", "eyes/r-eye-scale-incr"), "eyeSize_dn": ("eyes/l-eye-scale-decr", "eyes/r-eye-scale-decr"),
            "eyeGap_up": ("eyes/l-eye-trans-out", "eyes/r-eye-trans-out"), "eyeGap_dn": ("eyes/l-eye-trans-in", "eyes/r-eye-trans-in")}

    def scan(lo, hi, pick):
        best = None
        for k in range(41):
            y = H * (lo + (hi - lo) * k / 40); c = circumference(base, y)
            if c and (best is None or pick(c, best[1])): best = (y, c)
        return best
    lv = {"bust": scan(.66, .76, lambda c, b: c > b), "waist": scan(.57, .66, lambda c, b: c < b), "hips": scan(.47, .56, lambda c, b: c > b)}
    levels = {k: v[0] for k, v in lv.items()}; circ0 = {k: v[1] for k, v in lv.items()}

    B = Buffers()
    B.add("pos", struct.pack(f"<{N*3}f", *[c for p in base for c in p]), "f32")
    B.add("rmap", struct.pack(f"<{len(rmap)}H", *rmap), "u16")
    B.add("uv", struct.pack(f"<{len(uv)}f", *uv), "f32")
    B.add("idx", struct.pack(f"<{len(tris)}H", *tris), "u16")
    B.add("armW", bytes(round(w * 255) for w in arm_w), "u8")
    B.add("foreW", bytes(round(w * 255) for w in fore_w), "u8")
    coef = {}
    def add_target(name, d):
        idx = sorted(d); m = max((abs(c) for i in idx for c in d[i]), default=1e-9) or 1e-9; sc = m / 32767
        B.add("t:" + name, struct.pack(f"<{len(idx)}H", *idx) + b"\0" * ((-2 * len(idx)) % 4) + struct.pack(f"<{len(idx)*3}h", *[round(c / sc) for i in idx for c in d[i]]), "sparse", n=len(idx), scale=sc)
        moved = [p[:] for p in base]
        for i, v in d.items(): moved[i] = [moved[i][a] + v[a] for a in range(3)]
        c = {k: round((circumference(moved, levels[k]) or circ0[k]) - circ0[k], 5) for k in levels}
        c["height"] = round(max(p[1] for p in moved[:NB]) - min(p[1] for p in moved[:NB]) - H, 5)
        coef[name] = c
    for name, rel in T.items():
        add_target(name, {i: v for i, v in read_target(rel).items() if i < N})
    for name, rels in eyes.items():
        d = {}
        for rel in rels: d.update({i: v for i, v in read_target(rel + ".target").items() if i < N})
        add_target(name, d)
    header = {"v": 2, "gender": gender, "n": N, "nBody": NB, "rn": len(rmap), "tris": len(tris) // 3, "height": round(H, 5),
              "eyes": [[14598, 72], [14670, 72]], "levels": levels, "circ": circ0, "coef": coef, "buffers": B.list,
              "license": "MakeHuman base mesh, targets and weights: CC0 1.0"}
    path = os.path.join(OUT, f"human-{gender}.bin")
    open(path, "wb").write(pack(b"LMH2", header, B.blobs))
    print(gender, "H=%.3f" % H, {k: round(v * 100, 1) for k, v in circ0.items()}, "%d KB" % (os.path.getsize(path) / 1024))

# ---------------- proxies (hair, brows, lashes, eyes, clothes) ----------------
def read_mhclo(p):
    scale, refs, deleted, mode, obj, mat = {}, [], [], None, None, None
    for line in open(p, encoding="utf-8", errors="ignore"):
        w = line.split()
        if not w or w[0].startswith("#"): continue
        if w[0] in ("x_scale", "y_scale", "z_scale"): scale[w[0][0]] = (int(w[1]), int(w[2]), float(w[3])); continue
        if w[0] == "obj_file": obj = w[1]; continue
        if w[0] == "material": mat = w[1]; continue
        if w[0] == "verts": mode = "v"; continue
        if w[0] == "delete_verts": mode = "d"; continue
        if mode == "v" and re.match(r"^-?\d", w[0]):
            if len(w) == 1: refs.append((int(w[0]), 0, 0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0))
            elif len(w) >= 9: refs.append((int(w[0]), int(w[1]), int(w[2]), float(w[3]), float(w[4]), float(w[5]), float(w[6]), float(w[7]), float(w[8])))
            continue
        if mode == "d":
            toks = line.replace("-", " - ").split(); i = 0
            while i < len(toks):
                if i + 2 < len(toks) and toks[i + 1] == "-": deleted += list(range(int(toks[i]), int(toks[i + 2]) + 1)); i += 3
                else:
                    if toks[i].isdigit(): deleted.append(int(toks[i]))
                    i += 1
            continue
        # any other keyword line (weights file, tags…) is ignored without ending the section
    return scale, refs, deleted, obj, mat

def read_mhmat(p):
    m = {}
    for line in open(p, encoding="utf-8", errors="ignore"):
        w = line.split(None, 1)
        if len(w) == 2 and not w[0].startswith("#"): m[w[0]] = w[1].strip()
    return m

def bake_proxy(kind, name, tex_size=1024, alpha=False, normal=False, material=None):
    d = os.path.join(PACK, kind, name)
    scale, refs, deleted, obj, mat = read_mhclo(os.path.join(d, name + ".mhclo"))
    PV, PVT, PF = read_obj(os.path.join(d, obj or name + ".obj"))
    assert len(refs) == len(PV), (name, len(refs), len(PV))
    prm, puv, ptris = render_mesh(PF, PVT)
    mpath = os.path.normpath(os.path.join(d, material or mat or name + ".mhmat"))
    mm = read_mhmat(mpath) if os.path.exists(mpath) else {}
    md = os.path.dirname(mpath)
    tex = {}
    dif = mm.get("diffuseTexture"); dif = os.path.join(md, dif) if dif else None
    if dif and os.path.exists(dif):
        tex["map"] = texture(dif, f"{name}", tex_size, alpha)
    nrm = mm.get("normalmapTexture"); nrm = os.path.join(md, nrm) if nrm else None
    if normal and nrm and os.path.exists(nrm):
        tex["normalMap"] = texture(nrm, f"{name}_n", min(tex_size, 1024), False)
    B = Buffers()
    B.add("refs", struct.pack(f"<{len(refs)*3}H", *[r[k] for r in refs for k in range(3)]), "u16")
    B.add("w", struct.pack(f"<{len(refs)*3}f", *[r[k] for r in refs for k in range(3, 6)]), "f32")
    B.add("off", struct.pack(f"<{len(refs)*3}f", *[r[k] for r in refs for k in range(6, 9)]), "f32")
    B.add("rmap", struct.pack(f"<{len(prm)}H", *prm), "u16")
    B.add("uv", struct.pack(f"<{len(puv)}f", *puv), "f32")
    B.add("idx", struct.pack(f"<{len(ptris)}H" if len(prm) < 65536 else f"<{len(ptris)}I", *ptris), "u16" if len(prm) < 65536 else "u32")
    B.add("del", struct.pack(f"<{len(deleted)}H", *deleted), "u16")
    header = {"v": 1, "kind": kind, "name": name, "n": len(refs), "rn": len(prm), "tris": len(ptris) // 3, "del": len(deleted),
              "scale": {k: [a, b, dist / 10] for k, (a, b, dist) in scale.items()}, "tex": tex, "alpha": alpha,
              "color": avg_color(dif) if dif and os.path.exists(dif) else None, "buffers": B.list}
    path = os.path.join(OUT, f"{kind}-{name}.bin")
    open(path, "wb").write(pack(b"LMP1", header, B.blobs))
    print(f"  {kind}/{name}: {len(refs)} verts, {len(ptris)//3} tris, {len(deleted)} hidden, {os.path.getsize(path)//1024} KB", tex)

def bake_skin(name, out_name):
    d = os.path.join(PACK, "skins", name)
    png = [f for f in os.listdir(d) if f.endswith(".png") and "thumb" not in f][0]
    t = texture(os.path.join(d, png), out_name, 2048, False)
    return {"map": t, "color": avg_color(os.path.join(d, png))}

if __name__ == "__main__":
    which = sys.argv[4:] or ["body", "proxies"]
    if "body" in which:
        for g in ("female", "male"): bake_body(g)
    if "proxies" in which:
        skins = {}
        for g in ("female", "male"):
            for tone, eth in (("light", "caucasian"), ("medium", "asian"), ("dark", "african")):
                skins[f"{g}-{tone}"] = bake_skin(f"young_{eth}_{g}", f"skin-{g}-{tone}")
        json.dump(skins, open(os.path.join(OUT, "skins.json"), "w"), indent=1)
        for spec in json.load(open(os.path.join(os.path.dirname(__file__), "proxies.json"))):
            bake_proxy(**spec)
        for c in ("brown", "brownlight", "green", "blue", "grey"):           # iris colours
            texture(os.path.join(PACK, "eyes", "materials", f"{c}_eye.png"), f"eye-{c}", 512, True)

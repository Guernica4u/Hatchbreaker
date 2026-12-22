# The enemy pilot, built on the body of models/lowpoly_m.glb: that man's trunk and limbs are measured by ray
# casting, rebuilt with more points as baggy worn cloth, and dressed in our own helmet, scarf, chest rig, belt, holster,
# pads, gloves and boots. Writes pilot.glb: rigid segments under empties p_root > p_chest > p_head ... (Y up, facing +Z).
#   blender -b --factory-startup --python pilot_blend.py -- preview|final|check </dev/null      env PILOT_OUT = folder for renders
import bpy, bmesh, math, os, sys, json, struct, time
from mathutils import Vector as V, Matrix, noise
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('PILOT_OUT') or bpy.app.tempdir
BASE = os.path.join(HERE, 'models', 'lowpoly_m.glb')
mode = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'preview'
T0 = time.time(); TAU = math.tau; rad = math.radians; SC = bpy.context.scene
def log(*a): print('PILOT', round(time.time() - T0), *a, flush=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ---------------------------------------------------------------- skeleton (Blender: Z up, front = -Y, his left = +X)
HIP, KNEE, ANK = V((.098, 0, .93)), V((.108, -.008, .505)), V((.114, .004, .10))
SHO, ELB, WRI = V((.183, .004, 1.404)), V((.238, .018, 1.130)), V((.272, -.010, .882))
J = {'root': (None, V((0, 0, .93))), 'chest': ('root', V((0, .004, 1.085))), 'head': ('chest', V((0, .012, 1.515)))}
for s, k in ((1, 'L'), (-1, 'R')):
    f = lambda p: V((p.x * s, p.y, p.z))
    J.update({'upper' + k: ('chest', f(SHO)), 'fore' + k: ('upper' + k, f(ELB)), 'hand' + k: ('fore' + k, f(WRI)),
              'thigh' + k: ('root', f(HIP)), 'shin' + k: ('thigh' + k, f(KNEE)), 'foot' + k: ('shin' + k, f(ANK))})

# ---------------------------------------------------------------- collecting geometry
PARTS = []   # dict(seg, shared, tex, V, F[(idx, mat, uv|None)], sharp)
def add(seg, mat, vs, fs, uvs=None, ang=52, tex=1.0, shared=None, weld=True, solid=True):
    """One closed piece. shared (default: any L limb): built once for the left, mirrored to the right with the same texture."""
    if shared is None: shared = seg[-1] == 'L'
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); has = bm.faces.layers.int.new('has'); mi = bm.faces.layers.int.new('mi'); names = []
    bv = [bm.verts.new(p) for p in vs]
    for i, f in enumerate(fs):
        try: q = bm.faces.new([bv[k] for k in f])
        except ValueError: continue
        m = mat[i] if isinstance(mat, list) else mat
        if m not in names: names.append(m)
        q[mi] = names.index(m); u = uvs[i] if uvs else None
        if u:
            q[has] = 1
            for l, c in zip(q.loops, u): l[uv].uv = c
    if weld: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    if solid: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update(); bm.verts.index_update(); bm.verts.ensure_lookup_table()
    sharp = {tuple(sorted((e.verts[0].index, e.verts[1].index))) for e in bm.edges if len(e.link_faces) != 2 or e.calc_face_angle(0) > rad(ang)}
    PARTS.append(dict(seg=seg, shared=shared, tex=tex, V=[v.co.copy() for v in bm.verts], sharp=sharp,
                      F=[(tuple(v.index for v in f.verts), names[f[mi]], [l[uv].uv.copy() for l in f.loops] if f[has] else None) for f in bm.faces]))
    bm.free()
def sym(fn, *a, **k):
    """Build a piece and its mirror image (centre-line segments: both get their own texture)."""
    n = len(PARTS); fn(*a, **k)
    for p in PARTS[n:]:
        q = dict(p); q['V'] = [V((-v.x, v.y, v.z)) for v in p['V']]; q['F'] = [(f[::-1], m, u[::-1] if u else None) for f, m, u in p['F']]; PARTS.append(q)

def loft(seg, mat, rings, caps=(1, 1), polar=None, **k):
    n = len(rings[0]); vs = [p for r in rings for p in r]; fs, uv = [], []
    circ = [sum((r[i] - r[(i + 1) % n]).length for i in range(n)) for r in rings]; w = sum(circ) / len(circ); y = [0]
    for a, b in zip(rings, rings[1:]): y.append(y[-1] + sum((p - q).length for p, q in zip(a, b)) / n)
    for j in range(len(rings) - 1):
        for i in range(n):
            fs.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
            uv.append([(i / n * w, y[j]), ((i + 1) / n * w, y[j]), ((i + 1) / n * w, y[j + 1]), (i / n * w, y[j + 1])])
    if caps[0]: fs.append(tuple(range(n))[::-1]); uv.append(None)
    if caps[1]: fs.append(tuple(range(len(vs) - n, len(vs)))); uv.append(None)
    if polar:                                                                                        # polar = distance of each ring from the middle of the face
        q = lambda i: (polar[i // n] * math.cos(TAU * (i % n) / n), polar[i // n] * math.sin(TAU * (i % n) / n)); uv = [[q(i) for i in f] for f in fs]
        if caps[0]: uv[-1 - bool(caps[1])] = None
    if isinstance(mat, list): mat = [m for m in mat for _ in range(n)] + [mat[0]] * caps[0] + [mat[-1]] * caps[1]
    add(seg, mat, vs, fs, uv, **k)
def lathe(seg, mat, M, prof, n=16, squash=1.0, **k):
    """Turned part along M's Z: prof = (radius, height). mat may be a list, one per band."""
    d = [prof[-1][0]]
    for a, b in zip(prof[::-1], prof[-2::-1]): d.append(d[-1] + math.dist(a, b))
    if d[-1] < 2.6 * max(r for r, _ in prof): k['polar'] = d[::-1]
    loft(seg, mat, [[M @ V((r * math.cos(TAU * (i + .5) / n), squash * r * math.sin(TAU * (i + .5) / n), z)) for i in range(n)] for r, z in prof], **k)
def box(seg, mat, M, size, ch=.004, taper=(1, 1), bulge=0, **k):
    """Chamfered box centred on M (Z out of the body); taper shrinks the outer face; bulge puffs the outer face like stuffed cloth."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    if ch <= .0015: ch = 0
    for v in bm.verts:
        z = v.co.z; t = (z + .5); v.co.x *= size[0] * (1 + (taper[0] - 1) * t); v.co.y *= size[1] * (1 + (taper[1] - 1) * t); v.co.z *= size[2]
    if ch: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if max(v.co.z for v in e.verts) > 0], offset=ch, segments=1, affect='EDGES', clamp_overlap=True)
    if bulge:
        bm.normal_update(); f = max(bm.faces, key=lambda f: f.calc_center_median().z + f.calc_area()); q = bmesh.ops.poke(bm, faces=[f])['verts'][0]; q.co.z += bulge * 1.3
    bm.verts.index_update(); bm.normal_update(); top = max(v.co.z for v in bm.verts); un = lambda c: (c.x + math.copysign(top - c.z, c.x) * (abs(c.x) > 1e-6), c.y + math.copysign(top - c.z, c.y) * (abs(c.y) > 1e-6))
    add(seg, mat, [M @ v.co for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], [None if f.normal.z < -.7 else [un(v.co) for v in f.verts] for f in bm.faces], **{'ang': 50, **k}); bm.free()
def smooth_path(pts, n):
    pts = [V(p) for p in pts]; out = []; N = len(pts) - 1
    for i in range(n + 1):
        t = i / n * N; k = min(int(t), N - 1); u = t - k; p = [pts[max(0, min(N, k + d))] for d in (-1, 0, 1, 2)]
        out.append(.5 * ((2 * p[1]) + (p[2] - p[0]) * u + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * u * u + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * u ** 3))
    return out
def pipe(seg, mat, pts, r, n=8, steps=12, rib=0, **k):
    P = smooth_path(pts, steps); rings = []; up = V((.13, .2, 1)).normalized()
    for i, p in enumerate(P):
        d = (P[min(i + 1, steps)] - P[max(i - 1, 0)]).normalized(); a = d.cross(up).normalized(); b = d.cross(a); q = r[min(i, len(r) - 1)] if isinstance(r, list) else r * (1 - rib * (i % 2))
        rings.append([p + (a * math.cos(TAU * j / n) + b * math.sin(TAU * j / n)) * q for j in range(n)])
    loft(seg, mat, rings, **k)
def ribbon(seg, mat, pts, nrm, w, th=.004, steps=None, **k):
    """Flat strap along pts; nrm = outward direction at each point (or a function of the point)."""
    P = smooth_path(pts, steps) if steps else [V(p) for p in pts]; rings = []; N = len(P)
    for i, p in enumerate(P):
        d = (P[min(i + 1, N - 1)] - P[max(i - 1, 0)]).normalized(); z = V(nrm(p) if callable(nrm) else nrm); s = d.cross(z).normalized(); z = s.cross(d).normalized(); q = w(i / (N - 1)) if callable(w) else w
        rings.append([p - s * q / 2, p - s * (q / 2 - th * .5) + z * th, p + s * (q / 2 - th * .5) + z * th, p + s * q / 2])
    loft(seg, mat, rings, **{'ang': 95, **k})
def patch(seg, mat, fn, corners, nu=6, nv=6, off=.006, th=.006, ch=.0025, ragged=0, **k):
    """A plate lying on a surface fn(u, v, off). corners = uv of the 4 corners (u0v0, u1v0, u1v1, u0v1)."""
    c = [V((*q, 0)) for q in corners]
    at = lambda s, t: (c[0] * (1 - s) + c[1] * s) * (1 - t) + (c[3] * (1 - s) + c[2] * s) * t
    pos = lambda s, t, o: fn(*at(s, t).xy, o)
    LU = sum((pos((i + 1) / 8, .5, off) - pos(i / 8, .5, off)).length for i in range(8)); LV = sum((pos(.5, (i + 1) / 8, off) - pos(.5, i / 8, off)).length for i in range(8))
    def axis(n, L):
        if ch <= .0015: return [(0, 0, -th)] + [(i / n, 2, L * i / n) for i in range(n + 1)] + [(1, 0, L + th)]
        e = min(.3, ch / L); return [(0, 0, -th - ch), (0, 1, -ch)] + [(e + (1 - 2 * e) * i / n, 2, L * i / n) for i in range(n + 1)] + [(1, 1, L + ch), (1, 0, L + ch + th)]
    A, B = axis(nu, LU), axis(nv, LV); lv = (off - th, off - ch, off); vs, uvp = [], []
    for t, l2, y in B:
        for s, l1, x in A:
            p = pos(s, t, lv[min(l1, l2)]); uvp.append((x, y))
            if ragged and min(s, 1 - s, t, 1 - t) < .001: p = p + noise.noise_vector(p * 60) * ragged
            vs.append(p)
    W = len(A); fs, uv = [], []
    for j in range(len(B) - 1):
        for i in range(W - 1): f = (j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i); fs.append(f); uv.append([uvp[q] for q in f])
    rim = [i for i in range(W)] + [j * W + W - 1 for j in range(1, len(B))] + [(len(B) - 1) * W + i for i in range(W - 2, -1, -1)] + [j * W for j in range(len(B) - 2, 0, -1)]
    m = sum((vs[i] for i in rim), V()) / len(rim); vs.append(m)
    for a, b in zip(rim, rim[1:] + rim[:1]): fs.append((b, a, len(vs) - 1)); uv.append(None)
    add(seg, mat, vs, fs, uv, **{'ang': 52, **k})

# ---------------------------------------------------------------- measuring the base man
bpy.ops.import_scene.gltf(filepath=BASE); GEO = {}
for o in bpy.data.objects:
    if o.type == 'MESH': GEO[o.name] = ([o.matrix_world @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def ridge(p, s=(9, 9, 20), seed=0): q = V((p.x * s[0] + p.z * 3 + seed, p.y * s[1] - p.z * 2, p.z * s[2])); return 1 - 2 * abs(noise.noise(q)) - .55
class Tube:
    """Smoothed copy of a base limb/trunk between two joints, moved to our joints. pt(u, t, off): u degrees (0 front, 90 his left), t along."""
    def __init__(s, names, a, b, A=None, B=None, nu=24, nt=14, grow=.01, soft=3, both=False, y0=0):
        vs, fs = [], []
        for n in names: q = len(vs); vs += GEO[n][0]; fs += [tuple(i + q for i in f) for f in GEO[n][1]]
        T = BVHTree.FromPolygons(vs, fs); a, b = V(a), V(b); s.A, s.B = V(A or a), V(B or b); s.nu, s.nt = nu, nt; d = (b - a).normalized(); s.d = (s.B - s.A).normalized(); s.L = (s.B - s.A).length
        def fr(d): f = V((0, -1, 0)); f = (f - d * f.dot(d)).normalized(); return f, f.cross(d) * (1 if d.z < 0 else -1)
        f, x = fr(d); s.f, s.x = fr(s.d); s.r = []
        for j in range(nt + 1):
            c = a + (b - a) * (j / nt); row = []
            for i in range(nu):
                w = f * math.cos(TAU * i / nu) + x * math.sin(TAU * i / nu); h = T.ray_cast(c + w * .5, -w)[3]; row.append(.5 - h if h and h < .5 else None)
            g = [r for r in row if r]; row = [r or sum(g) / len(g) for r in row] if g else list(s.r[-1]) if g else list(s.r[-1])
            for _ in range(soft): row = [(row[i - 1] + 2 * row[i] + row[(i + 1) % nu]) / 4 for i in range(nu)]
            if both: row = [(row[i] + row[-i % nu]) / 2 for i in range(nu)]
            s.r.append(row)
        for _ in range(1): s.r = [[(s.r[max(0, j - 1)][i] + 2 * s.r[j][i] + s.r[min(nt, j + 1)][i]) / 4 for i in range(nu)] for j in range(nt + 1)]
        s.g = grow if callable(grow) else (lambda t: grow)
    def rad(s, u, t):
        u = u / 360 * s.nu; i = math.floor(u); a = u - i; T = max(0, min(1, t)) * s.nt; j = min(int(T), s.nt - 1); b = T - j; r = s.r; i %= s.nu; k = (i + 1) % s.nu
        return (r[j][i] * (1 - a) + r[j][k] * a) * (1 - b) + (r[j + 1][i] * (1 - a) + r[j + 1][k] * a) * b + s.g(t)
    def pt(s, u, t, off=0):
        w = s.f * math.cos(rad(u)) + s.x * math.sin(rad(u)); r = s.rad(u, t); h = 0
        if t < 0 or t > 1:                                          # rounded ends beyond the joints
            R = s.rad(0, t) * .5 + s.rad(180, t) * .5; e = (-t if t < 0 else t - 1) * s.L; k = min(.98, e / R); r *= math.sqrt(1 - k * k)
        return s.A + (s.B - s.A) * t + w * (r + off)
    def frame(s, u, t, off=0, roll=0):
        e = .02; p = s.pt(u, t, off); x = (s.pt(u + 4, t, off) - s.pt(u - 4, t, off)).normalized(); y = -(s.pt(u, t + e, off) - s.pt(u, t - e, off)).normalized() * (1 if s.d.z < 0 else -1); z = x.cross(y).normalized()
        if z.dot(p - s.A - s.d * (p - s.A).dot(s.d)) < 0: z = -z
        x = y.cross(z).normalized(); return Matrix((x, y, z)).transposed().to_4x4().normalized() if False else Matrix.Translation(p) @ Matrix((x, y, z)).transposed().to_4x4() @ Matrix.Rotation(rad(roll), 4, 'Z')
    def cloth(s, seg, mat, t0=0, t1=1, rings=None, amp=.006, fold=(9, 9, 20), pinch=(), ends=(1, 1), n=None, seed=0, env=None, **k):
        """Skin the tube as folded cloth. pinch = (t, half width, depth): pulled in under straps. ends: round caps over the joints."""
        n = n or s.nu; rings = rings or s.nt; ts = [t0 + (t1 - t0) * i / rings for i in range(rings + 1)]; R = []
        if ends[0]: r = sum(s.rad(q, t0) for q in (0, 90, 180, 270)) / 4 / s.L; ts = [t0 - r * math.sin(rad(a)) for a in (72, 38)] + ts
        if ends[1]: r = sum(s.rad(q, t1) for q in (0, 90, 180, 270)) / 4 / s.L; ts += [t1 + r * math.sin(rad(a)) for a in (38, 72)]
        for t in ts:
            row = []
            for i in range(n):
                p = s.pt(360 * i / n, t); w = 1 if t0 <= t <= t1 else .3
                if env: w *= env(t)
                d = amp * w * (ridge(p, fold, seed) + .45 * ridge(p, tuple(2.1 * q for q in fold), seed + 7))
                for q, h, dep in pinch: d -= dep * math.exp(-((t - q) / h) ** 2)
                row.append(s.pt(360 * i / n, t, d))
            R.append(row)
        def skin(u, t, off):
            p = s.pt(u, t); w = env(t) if env else 1; d = amp * w * (ridge(p, fold, seed) + .45 * ridge(p, tuple(2.1 * q for q in fold), seed + 7))
            for q, h, dep in pinch: d -= dep * math.exp(-((t - q) / h) ** 2)
            return s.pt(u, t, d + off)
        s.skin = skin; loft(seg, mat, R, **{'ang': 60, **k})
    def seam(s, seg, mat, u, t0, t1, n=8, w=.007):
        e = math.degrees(w / 2 / .07); patch(seg, mat, s.skin, [(u - e, t0), (u + e, t0), (u + e, t1), (u - e, t1)], 1, n, off=.0025, th=.005, ch=.0012, ang=60, tex=.7)
    def band(s, seg, mat, t, w, off=.004, th=.004, tilt=0, n=None, a0=0, a1=360, rows=1, **k):
        """A strap right round (or from a0 to a1), w wide along the limb; tilt lifts the front relative to the back."""
        n = n or 13; R = []; full = a1 - a0 == 360; e = w / s.L / 2
        for i in range(n if full else n + 1):
            u = a0 + (a1 - a0) * i / n; q = t - tilt * math.cos(rad(u)); c = th * .4 / s.L
            R.append([s.pt(u, q - e, off - .003)] + [s.pt(u, q - e + c + (2 * e - 2 * c) * j / rows, off + th) for j in range(rows + 1)] + [s.pt(u, q + e, off - .003)])
        if full: R.append(R[0])
        loft(seg, mat, R, caps=(0, 0) if full else (1, 1), **{'ang': 95, **k})
def T(p): return Matrix.Translation(V(p))
def look(p, z, y=(0, 0, 1)):
    """Frame at p with Z along z and Y as close to y as possible."""
    z = V(z).normalized(); x = V(y).cross(z).normalized(); return T(p) @ Matrix((x, z.cross(x), z)).transposed().to_4x4()

def right(fn):
    """Build a piece on the left limb, then move it to the right one: gear he only wears there."""
    n = len(PARTS); fn()
    for p in PARTS[n:]: p.update(seg=p['seg'][:-1] + 'R', shared=False, V=[V((-v.x, v.y, v.z)) for v in p['V']], F=[(f[::-1], m, u[::-1] if u else None) for f, m, u in p['F']])
def left(fn):
    n = len(PARTS); fn()
    for p in PARTS[n:]: p['shared'] = False
def bolt(seg, M, r=.005, h=.003, mat='steel'): lathe(seg, mat, M, [(r, -.001), (r * .8, h)], n=6, tex=.6, caps=(0, 1))
def buckle(seg, M, w=.026, h=.022): box(seg, 'steel', M, (w, h, .005), ch=.0015); box(seg, 'rubber', M @ T((0, 0, .0022)), (w * .55, h * .5, .003), ch=0, tex=.6)
def pouch(seg, M, w, h, d, mat='pouch', flap=.42, clip=True):
    box(seg, mat, M @ T((0, 0, d / 2)), (w, h, d), ch=.005, taper=(.9, .94), bulge=d * .10)
    box(seg, mat, M @ T((0, h * (.5 - flap / 2) + .002, d * .52 + .004)), (w * 1.03, h * flap, d + .004), ch=.004, taper=(.93, .97), bulge=d * .05)
    if clip:
        box(seg, 'web', M @ T((0, -.004, d + .005)), (w * .28, h * .72, .004), ch=.001); buckle(seg, M @ T((0, h * .02, d + .0085)), w * .36, h * .17)

# ================================================================ TRUNK
CH = Tube(['belly-shirt', 'chest-shirt'], (0, 0, 1.05), (0, 0, 1.49), nu=32, nt=16, soft=9, both=True, grow=.016)
zt = lambda z: (z - 1.05) / .44
def body(u, z, off): return CH.pt(u, max(0, min(1, zt(z))), off)
CH.cloth('chest', 'jacket', zt(1.075), 1, rings=8, n=18, amp=.008, fold=(9, 9, 20), ends=(0, 0))
def yoke():
    A, B = V((.045, .010, 1.448)), V((.186, .004, 1.408)); d = (B - A).normalized(); f = V((0, -1, 0)); w = d.cross(f); R = []
    for t, r in ((0, .050), (.25, .054), (.5, .057), (.75, .060), (1, .061), (1.18, .054), (1.33, .034), (1.40, .012)):
        R.append([A + (B - A) * t + (f * math.cos(TAU * i / 14) * 1.12 + w * math.sin(TAU * i / 14)) * (r + .008 * ridge(A + (B - A) * t + f * math.cos(TAU * i / 14) * .07 + w * math.sin(TAU * i / 14) * .07, (26, 11, 11), 2)) for i in range(14)])
    loft('chest', 'jacket', R, ang=75)
sym(yoke)
PV = Tube(['pelvis-pants'], (0, 0, .838), (0, 0, 1.12), nu=28, nt=12, soft=8, both=True, grow=lambda t: .004 + .012 * min(1, t * 3))
pz = lambda z: (z - .838) / .282
PV.cloth('root', 'pants', 0, 1, rings=8, n=20, amp=.006, fold=(8, 8, 14), ends=(0, 0), seed=3)

# plate carrier: front and back panels, side bands, shoulder straps, webbing rows
patch('chest', 'web', body, [(-50, 1.165), (50, 1.165), (39, 1.405), (-39, 1.405)], 7, 4, off=.026, th=.024, ch=.006)
patch('chest', 'web', body, [(130, 1.165), (230, 1.165), (219, 1.42), (141, 1.42)], 6, 3, off=.026, th=.024, ch=.006)
CH.band('chest', 'web', zt(1.235), .085, off=.008, th=.007, n=18)
CH.band('chest', 'sash', zt(1.118), .062, off=.004, th=.012, tilt=.012, n=18)
CH.band('chest', 'sash', zt(1.098), .035, off=.012, th=.008, tilt=-.02, n=18)
for z in (1.196, 1.232, 1.352): patch('chest', 'pouch', body, [(-47 + (z - 1.165) * 38, z - .010), (47 - (z - 1.165) * 38, z - .010), (47 - (z - 1.165) * 38, z + .010), (-47 + (z - 1.165) * 38, z + .010)], 6, 1, off=.030, th=.006, ch=.0012, tex=.8)
def strap():
    P = [V((.098, *p)) for p in ((-.128, 1.375), (-.126, 1.415), (-.098, 1.452), (-.045, 1.482), (.012, 1.488), (.064, 1.470), (.105, 1.430), (.128, 1.38))]
    ribbon('chest', 'web', P, lambda p: (0, p.y, p.z - 1.36), .052, .012, steps=12)
sym(strap)
# front gear: pouches along the bottom, a radio and a breathing regulator on his right, the orange beacon in the middle
F = lambda u, z, off=.027, roll=0: CH.frame(u, zt(z), off, roll)
for u, w, h, d in ((-38, .062, .088, .034), (-13, .060, .094, .036), (39, .064, .080, .032)): pouch('chest', F(u, 1.190), w, h, d)
for x in (-.012, .012): box('chest', 'steel', F(-13, 1.245) @ T((x, .004, .016)), (.017, .040, .020), ch=.002)
M = F(-27, 1.345, .028)
box('chest', 'frame', M @ T((0, 0, .014)), (.066, .062, .030), ch=.004, taper=(.94, .92)); box('chest', 'glass', M @ T((-.010, .010, .030)), (.036, .024, .003), ch=.001)
box('chest', 'glow', M @ T((-.010, .004, .0318)), (.024, .0035, .001), ch=0)
for i in range(3): box('chest', 'rubber', M @ T((-.022 + i * .013, -.016, .031)), (.009, .008, .005), ch=.0012)
lathe('chest', 'steel', M @ T((.023, -.004, .028)), [(.009, 0), (.009, .007), (.006, .009), (.0005, .009)], n=10)
lathe('chest', ['rubber', 'frame', 'frame', 'rubber', 'frame', 'frame'], F(-30, 1.398, .040) @ Matrix.Rotation(rad(90), 4, 'Y') @ T((0, 0, -.045)), [(.006, 0), (.017, .004), (.018, .022), (.0155, .024), (.0155, .064), (.018, .066), (.017, .090)], n=10)
M = F(7, 1.278, .028)
box('chest', 'sand', M @ T((0, 0, .010)), (.054, .050, .022), ch=.005, taper=(.9, .9)); lathe('chest', ['frame', 'frame', 'amber', 'amber', 'amber'], M @ T((0, .001, .019)), [(.020, 0), (.020, .006), (.0155, .007), (.0145, .012), (.009, .0155), (.0005, .0165)], n=14)
for a in (45, 135, 225, 315): bolt('chest', M @ T((.021 * math.cos(rad(a)) * 1.06, .020 * math.sin(rad(a)), .021)), .0028, .0025)
box('chest', 'pouch', F(-6, 1.325, .030) @ T((0, 0, .008)), (.044, .030, .018), ch=.004, bulge=.003); buckle('chest', F(-6, 1.325, .049), .020, .014)
pipe('chest', 'rubber', [F(-24, 1.315, .050).translation, F(-14, 1.292, .060).translation, F(-1, 1.300, .056).translation, F(6, 1.300, .046).translation], .0055, n=6, steps=9)
pipe('chest', 'hose', [body(200, 1.36, .075), body(238, 1.33, .05), body(268, 1.285, .040), body(298, 1.262, .044), body(318, 1.285, .058), body(330, 1.33, .058)], .0115, n=6, steps=17, rib=.2, tex=.7)
pouch('chest', F(-82, 1.170, .014), .070, .092, .034, 'leather'); pouch('chest', F(80, 1.185, .014), .062, .080, .030)

# backpack: a flat life-support pack hugging the plate
B = look((0, .150, 1.300), (0, 1, .04))
box('chest', 'paint', B @ T((0, 0, .026)), (.250, .270, .060), ch=.014, taper=(.86, .90)); box('chest', 'frame', B @ T((0, -.100, .040)), (.170, .070, .050), ch=.008, taper=(.92, .85))
box('chest', 'paint', B @ T((0, .050, .058)), (.120, .130, .018), ch=.006, taper=(.9, .92)); box('chest', 'orange', B @ T((.036, .100, .0655)), (.030, .010, .004), ch=.001)
for i in range(5): box('chest', 'rubber', B @ T((0, .012 + i * .016, .0665)), (.074, .006, .004), ch=0)
for i in range(4): box('chest', 'rubber', B @ T((-.054 + .036 * i, -.102, .064)), (.018, .044, .006), ch=.0015)
sym(lambda: lathe('chest', ['steel', 'frame', 'sand', 'sand', 'frame', 'steel', 'steel'], look((.118, .186, 1.200), (0, 0, 1), (0, 1, 0)), [(.012, -.004), (.030, 0), (.032, .020), (.030, .023), (.030, .150), (.032, .153), (.030, .176), (.012, .186)], n=9))
sym(lambda: ribbon('chest', 'web', [(.085, .160, 1.245), (.118, .222, 1.245), (.156, .186, 1.245), (.140, .145, 1.245)], lambda p: V((p.x - .112, p.y - .182, 0)), .020, .003, steps=8))
sym(lambda: [bolt('chest', B @ T((.098, y, .052)), .006, .004) for y in (-.06, .02, .10)])
box('chest', 'web', look((0, .172, 1.452), (0, .7, 1)), (.090, .022, .010), ch=.003)

# scarf: three slack coils of cloth, a bib falling from them and a long tail across the chest to his left
def coil(zc, rx, ry, w, h, back, seed, n=40, m=11, cy=.006, dip=0):
    R = []
    for i in range(n):
        a = TAU * i / n; o = V((math.sin(a), -math.cos(a), 0)); b = .5 - .5 * math.cos(a)            # b: 0 front, 1 back
        k = 1 + .10 * noise.noise(V((o.x * 1.7 + seed, o.y * 1.7, 0))); c = V((o.x * rx * k, cy + o.y * ry * k, zc + back * b - dip * (1 - b) ** 3 + .010 * noise.noise(V((o.x * 2, o.y * 2, seed)))))
        ring = []
        for j in range(m):
            t = TAU * j / m + .5 * math.sin(a * 2 + seed); q = V((o.x * 3.2 + seed * 3, o.y * 3.2, 0)); e = 1 + .34 * (1 - 2 * abs(noise.noise(q + V((math.cos(t) * 1.5, math.sin(t) * 1.5, seed + math.sin(a * 1.5) * .6)))) - .5)
            ring.append(c + o * (w * e * math.cos(t)) + V((0, 0, h * e * math.sin(t))))
        R.append(ring)
    loft('chest', 'scarf', R + [R[0]], caps=(0, 0), ang=65, tex=1.5)
coil(1.462, .128, .118, .038, .032, .026, 1.3, n=28, m=8, dip=.012); coil(1.500, .108, .122, .030, .034, .050, 4.1, n=28, m=8); coil(1.522, .113, .127, .019, .040, .064, 7.7, n=24, m=7, dip=.024)
def bibf(u, z, off):
    p = body(u, z, 0); d = p - V((0, 0, p.z)); d.normalize(); k = 1 - 2 * abs(noise.noise(V((u * .055, z * 9 + u * .035, 2.2))))
    return body(u, z, off + .009 * k + .016 * max(0, (1.45 - z) / .15))
patch('chest', 'scarf', bibf, [(-52, 1.462), (46, 1.456), (20, 1.318), (-12, 1.335)], 11, 6, off=.043, th=.012, ch=.003, ragged=.006, ang=65, tex=1.4)
def tailf(s, t, off):
    """s across (-1..1), t along (0 = under the chin, 1 = the loose end by his left hip)."""
    u = 4 + 66 * t ** .9; z = 1.436 - .305 * t; c = body(u, z, 0); o = V((c.x, c.y * 1.4, 0)).normalized(); a = (body(u + 2, z - .010, 0) - body(u - 2, z + .010, 0)).normalized(); x = a.cross(o).normalized()
    w = (.056 - .016 * math.sin(t * 2.6)) * (1 + .12 * noise.noise(V((s * 2, t * 5, 5)))); k = 1 - 2 * abs(noise.noise(V((s * 2.4, t * 1.6 + s * .5, 9.1)))) - .4
    return c + x * (s * w) + o * (off + .044 + .010 * k + .012 * math.sin(t * math.pi) - .010 * s * s - .012 * max(0, t - .8) * 5)
patch('chest', 'scarf', tailf, [(-1, 0), (1, 0), (1, 1), (-1, 1)], 6, 14, off=.004, th=.009, ch=.002, ragged=.006, ang=65, tex=1.4)
def fringe(fn, edge, L, n, down):
    for i in range(n):
        s = i / (n - 1); j = noise.random(); p, q = fn(*edge(s), .002), fn(*edge(min(1, s + .6 / n)), .002); d = (V(down) + noise.random_unit_vector() * .35).normalized() * L * (.5 + .8 * j); o = V((0, -.0015, 0)); m = (p + q) / 2
        f = (0, 1, 2) if (q - p).cross(m + d - p).dot(V((0, -1, 0))) > 0 else (0, 2, 1); add('chest', 'scarf', [p, q, m + d], [f], tex=.7, solid=False)
fringe(tailf, lambda s: (-1 + 2 * s, .99), .034, 16, (.25, -.05, -1)); fringe(bibf, lambda s: (-12 + 32 * s, 1.326 - .012 * s), .020, 9, (0, -.1, -1))
fringe(tailf, lambda s: (1, .25 + .7 * s), .012, 14, (-.5, -.1, -.8))

# belt
PF = lambda u, z, off=.012, roll=0: PV.frame(u, pz(z), off, roll)
PV.band('root', 'web', pz(1.062), .046, off=.007, th=.007, n=18)
box('root', 'steel', PF(0, 1.062) @ T((0, 0, .008)), (.060, .046, .010), ch=.003); box('root', 'frame', PF(0, 1.062) @ T((0, 0, .013)), (.034, .026, .006), ch=.002)
for u, w, h, d, m in ((-38, .056, .060, .028, 'pouch'), (-78, .070, .092, .036, 'leather'), (150, .066, .070, .034, 'pouch'), (210, .066, .070, .034, 'pouch')): pouch('root', PF(u, 1.048 if h > .07 else 1.056), w, h, d, m)
for u in (44, 63): lathe('root', ['steel', 'frame', 'frame', 'sand', 'sand', 'frame', 'steel'], PF(u, 1.052) @ T((0, -.052, .022)) @ Matrix.Rotation(rad(-90), 4, 'X'), [(.008, 0), (.016, .003), (.018, .018), (.0165, .020), (.0165, .066), (.018, .068), (.017, .088), (.007, .094)], n=8)
box('root', 'web', PF(54, 1.060) @ T((0, 0, .036)), (.085, .018, .005), ch=.0015); pouch('root', PF(98, 1.040), .066, .085, .034, 'pouch')
box('root', 'jacket', PF(180, 1.062) @ T((0, 0, .022)), (.072, .050, .036), ch=.010)
patch('root', 'pants', lambda u, z, o: PV.pt(u, pz(z), o), [(-4, .885), (4, .885), (4, 1.035), (-4, 1.035)], 1, 5, off=.007, th=.006, ch=.0015)   # fly
sym(lambda: patch('root', 'pants', lambda u, z, o: PV.pt(u, pz(z), o), [(28, .985), (52, .955), (56, 1.03), (24, 1.035)], 4, 3, off=.007, th=.006, ch=.0015))  # pocket edge

# ================================================================ HEAD
# One sealed machine: a faceted gunmetal skull that grows out of the mask, with separate armour plates bolted onto it.
H = V((0, -.004, 1.648))
#  (x, forward, height) from the middle line outwards: middle, spine edge, crown corner, temple corner, ear line, lower side, jaw
RIBS = [((0, .134, .031), (.015, .133, .032), (.052, .1200, .044), (.084, .090, .056), (.1015, .050, .047), (.1005, .046, -.034), (.081, .040, -.104)),
        ((0, .112, .078), (.015, .111, .078), (.043, .0990, .080), (.071, .068, .079), (.0970, .030, .042), (.1010, .022, -.036), (.082, .014, -.112)),
        ((0, .056, .118), (.015, .056, .118), (.043, .0500, .113), (.074, .032, .092), (.0990, .004, .038), (.1015, -.002, -.036), (.080, -.010, -.110)),
        ((0, -.014, .134), (.015, -.014, .134), (.043, -.014, .127), (.075, -.014, .096), (.0990, -.024, .034), (.1000, -.030, -.036), (.077, -.034, -.106)),
        ((0, -.082, .121), (.015, -.082, .121), (.042, -.079, .113), (.072, -.068, .084), (.0950, -.058, .028), (.0940, -.060, -.036), (.071, -.060, -.102)),
        ((0, -.134, .072), (.015, -.133, .072), (.038, -.127, .066), (.064, -.104, .052), (.0840, -.092, .012), (.0820, -.088, -.040), (.062, -.084, -.098)),
        ((0, -.147, .018), (.015, -.146, .018), (.038, -.141, .014), (.058, -.126, .006), (.0690, -.113, -.016), (.0670, -.106, -.050), (.052, -.098, -.096)),
        ((0, -.139, -.036), (.015, -.138, -.036), (.036, -.133, -.038), (.053, -.121, -.040), (.0610, -.111, -.046), (.0600, -.105, -.062), (.050, -.098, -.098)),
        ((0, -.114, -.098), (.015, -.113, -.098), (.033, -.111, -.098), (.045, -.107, -.099), (.0490, -.104, -.100), (.0490, -.101, -.102), (.048, -.098, -.104))]
RP = [[V((x, -f, z)) for x, f, z in r] for r in RIBS]; RN = []
for j in range(9):
    RN.append([])
    for i in range(7):
        a = RP[min(j + 1, 8)][i] - RP[max(j - 1, 0)][i]; b = RP[j][i + 1] - (RP[j][i - 1] if i else V((-RP[j][1].x, RP[j][1].y, RP[j][1].z))) if i < 6 else RP[j][6] - RP[j][5]; n = a.cross(b).normalized(); RN[-1].append(n if n.dot(RP[j][i]) > 0 else -n)
def skull(u, v, off=0):
    """A point on the skull: u = rib (0 brow .. 8 nape), v = column (0 middle .. 6 jaw; negative = his right)."""
    s = -1 if v < 0 else 1; v = abs(v); j, i = min(int(u), 7), min(int(v), 5); a, b = u - j, v - i
    bl = lambda G: (G[j][i] * (1 - b) + G[j][i + 1] * b) * (1 - a) + (G[j + 1][i] * (1 - b) + G[j + 1][i + 1] * b) * a
    p = bl(RP) + bl(RN).normalized() * off; return H + V((p.x * s, p.y, p.z))
def plate(mat, grid, off=.007, th=.009, ch=.0024, **k):
    """Armour plate on the skull. grid = rows of (u, v) points; points on whole numbers sit on the skull's creases, so facets stay crisp."""
    m, n = len(grid), len(grid[0]); P = [[skull(*q, off) for q in r] for r in grid]; low = lambda j, i, d: skull(*grid[j][i], off - d); X, Y = [0], [0]
    for i in range(n - 1): X.append(X[-1] + (P[m // 2][i + 1] - P[m // 2][i]).length)
    for j in range(m - 1): Y.append(Y[-1] + (P[j + 1][n // 2] - P[j][n // 2]).length)
    def top(j, i):
        p = P[j][i].copy()
        for a, b, e in ((j + 1, i, j == 0), (j - 1, i, j == m - 1), (j, i + 1, i == 0), (j, i - 1, i == n - 1)):
            if e: p += (P[a][b] - P[j][i]).normalized() * ch
        return p
    A = [(0, 0, -th - ch), (0, 1, -ch)] + [(i, 2, X[i]) for i in range(n)] + [(n - 1, 1, X[-1] + ch), (n - 1, 0, X[-1] + ch + th)]; B = [(0, 0, -th - ch), (0, 1, -ch)] + [(j, 2, Y[j]) for j in range(m)] + [(m - 1, 1, Y[-1] + ch), (m - 1, 0, Y[-1] + ch + th)]
    vs, uvp = [], []
    for j, l2, y in B:
        for i, l1, x in A: l = min(l1, l2); vs.append(top(j, i) if l == 2 else low(j, i, ch if l else th)); uvp.append((x, y))
    W = len(A); fs = [(j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i) for j in range(len(B) - 1) for i in range(W - 1)]; uv = [[uvp[q] for q in f] for f in fs]
    rim = list(range(W)) + [j * W + W - 1 for j in range(1, len(B))] + [(len(B) - 1) * W + i for i in range(W - 2, -1, -1)] + [j * W for j in range(len(B) - 2, 0, -1)]
    vs.append(sum((vs[i] for i in rim), V()) / len(rim))
    for a, b in zip(rim, rim[1:] + rim[:1]): fs.append((b, a, len(vs) - 1)); uv.append(None)
    add('head', mat, vs, fs, uv, **{'ang': 16, 'tex': 1.7, **k})
def on(u, v, off=.007, up=None):
    """Frame standing on the skull, Y pointing up the head (towards the crown) unless up is given."""
    p = skull(u, v, off); z = skull(u, v, off + .01) - p; return look(p, z, up or (0, 0, 1))
# the bare skull, closed underneath
cols = list(range(-6, 7)); vs = [skull(u, v) for u in range(9) for v in cols]; fs = [(j * 13 + i, j * 13 + i + 1, (j + 1) * 13 + i + 1, (j + 1) * 13 + i) for j in range(8) for i in range(12)]
xs = [0]
for i in range(12): xs.append(xs[-1] + (vs[3 * 13 + i + 1] - vs[3 * 13 + i]).length)
ys = [0]
for j in range(8): ys.append(ys[-1] + (vs[(j + 1) * 13 + 8] - vs[j * 13 + 8]).length)
uv = [[(xs[q % 13], ys[q // 13]) for q in f] for f in fs]; rim = list(range(13)) + [j * 13 + 12 for j in range(1, 9)] + [8 * 13 + i for i in range(11, -1, -1)] + [j * 13 for j in range(7, 0, -1)]; vs.append(H + V((0, .02, -.09)))
add('head', 'plate', vs, fs + [(b, a, len(vs) - 1) for a, b in zip(rim, rim[1:] + rim[:1])], uv + [None] * len(rim), ang=12, tex=1.2)
def plates():
    plate('plate', [[(.02, .28), (.02, 2), (.02, 3), (.05, 3.95)], [(.30, .28), (.45, 2), (.58, 3), (.68, 3.84)], [(.52, .28), (.80, 2), (.99, 3), (1.14, 3.60)]], off=.0055, tex=1.9)            # brow: same metal as the mask, a shallow V over the visor
    plate('helm', [[(.70, .62), (.98, 2), (1.16, 2.90)], [(1.35, .62), (1.5, 2), (1.6, 2.90)], [(2, .62), (2, 2), (2, 2.90)], [(3, .62), (3, 2), (3, 2.90)], [(3.80, .62), (3.80, 2), (3.62, 2.72)]], off=.0085, th=.011, ch=.003, tex=1.9)  # crown
    plate('helm', [[(.03, 4.10), (.03, 5), (.10, 5.86)], [(.9, 4.16), (1, 5), (1, 5.90)], [(1.62, 4.55), (1.90, 5), (1.78, 5.84)]], off=.0065, th=.010, ch=.0028)                               # from the visor corner down into the jaw
    plate('frame', [[(1.30, 3.12), (1.02, 3.86)], [(2, 3.12), (2, 3.90)], [(3, 3.12), (3, 3.90)], [(3.50, 3.12), (3.72, 3.90)]], off=.0050, th=.008, ch=.002)                                   # temple
    plate('plate', [[(4.02, .62), (4.02, 2), (3.84, 2.86)], [(5, .62), (5, 2), (5, 2.90)], [(5.72, .62), (5.72, 2), (5.60, 2.80)]], off=.0070, th=.010, ch=.0028)                               # back of the skull
    plate('helm', [[(3.80, 3.16), (3.96, 4), (4.10, 4.88)], [(5, 3.12), (5, 4), (5, 4.90)], [(5.76, 3.16), (5.70, 4), (5.62, 4.84)]], off=.0060, th=.009, ch=.0026, tex=1.4)                    # behind the ear
    plate('frame', [[(3.12, 5.12), (3.12, 5.88)], [(4, 5.10), (4, 5.90)], [(5, 5.10), (5, 5.90)], [(6.4, 5.12), (6.3, 5.88)]], off=.0055, th=.009, ch=.0024, tex=1.1)                           # jaw to nape
    # slanted louvres in the temple, latches where the plates meet, bolts
    for i in range(4): box('head', 'rubber', on(2.02 + .30 * i, 3.52, .0052) @ Matrix.Rotation(rad(-24), 4, 'Z'), (.0052, .030, .003), ch=0, tex=.8)
    for u, v, r in ((1.03, 2.35, 0), (1.10, 4.02, 38)): box('head', 'steel', on(u, v, .0085) @ Matrix.Rotation(rad(r), 4, 'Z'), (.013, .021, .007), ch=.0018); box('head', 'rubber', on(u, v, .0125) @ Matrix.Rotation(rad(r), 4, 'Z'), (.007, .0035, .002), ch=0)
    for u, v, o in ((.98, 1.0, .0085), (3.62, 1.0, .0085), (3.5, 2.55, .0085), (.55, 3.72, .0055), (.25, 5.65, .0065), (4.2, 1.0, .007), (5.5, 1.0, .007), (5.4, 4.6, .006)): bolt('head', on(u, v, o), .0040, .003)
    for i in range(3): box('head', 'rubber', on(1.25 + .02 * i, 5.18 + .20 * i, .0066) @ Matrix.Rotation(rad(8), 4, 'Z'), (.024, .0042, .002), ch=0)                                             # slots in the jaw plate
    # ear housing: a long angular block instead of a disc
    E = on(2.55, 4.52, .001) @ Matrix.Rotation(rad(-14), 4, 'Z'); box('head', 'frame', E @ T((0, 0, .008)), (.062, .078, .020), ch=.009, taper=(.84, .86), tex=1.5); box('head', 'plate', E @ T((-.004, .008, .0195)), (.034, .040, .008), ch=.004, taper=(.8, .8), tex=1.4)
    for i in range(3): box('head', 'rubber', E @ T((-.004, -.0005 + .0085 * i, .0238)), (.019, .0034, .0015), ch=0)
    box('head', 'steel', E @ T((.004, -.027, .0195)), (.030, .008, .006), ch=.0018); [bolt('head', E @ T((x, y, .0165)), .0035, .003) for x, y in ((.021, .026), (-.022, -.018))]
sym(plates)
# spine: a channel of bare metal along the top with a chain of low blocks in it, and a vent pack at the back
for a, b in ((.62, 1.16), (1.26, 1.98), (2.08, 2.98), (3.08, 3.92), (4.08, 4.92)): plate('frame', [[(a, -.52), (a, .52)], [(b, -.52), (b, .52)]], off=.0045, th=.006, ch=.0018, tex=1.1)
O = on(5.55, 0, .004); box('head', 'frame', O, (.048, .066, .020), ch=.005, taper=(.84, .86), tex=1.3); [box('head', 'rubber', O @ T((0, -.018 + .012 * i, .0102)), (.028, .0048, .002), ch=0) for i in range(4)]
plate('frame', [[(6.08, -2.9), (6.08, -1.4), (6.08, 1.4), (6.08, 2.9)], [(7, -2.9), (7, -1.4), (7, 1.4), (7, 2.9)], [(7.7, -2.7), (7.7, -1.4), (7.7, 1.4), (7.7, 2.7)]], off=.0065, th=.010, ch=.0026, tex=1.0)
sym(lambda: plate('orange', [[(1.36, 2.14), (1.36, 2.70)], [(1.58, 2.14), (1.58, 2.70)]], off=.0092, th=.003, ch=.0004, tex=1.6))
# sensor block on his right temple: two square lenses in a housing, wired to the back
L = look(skull(1.42, -3.42, .010), (-.10, -1, .12), (-.35, 0, 1)); box('head', 'frame', L @ T((0, 0, -.016)), (.026, .036, .052), ch=.005, taper=(.86, .88), tex=1.4)
for y, s in ((.0075, .0120), (-.0085, .0085)): box('head', 'rubber', L @ T((0, y, .0102)), (s + .005, s + .004, .003), ch=0); box('head', 'glow', L @ T((0, y, .0122)), (s, s * .8, .0015), ch=0)
pipe('head', 'rubber', [L @ V((0, .004, -.040)), skull(2.5, -3.06, .012), skull(3.6, -3.05, .013), skull(4.7, -3.02, .012), skull(5.5, -2.0, .010), skull(5.7, -.9, .010)], .0042, n=5, steps=13, tex=.6)
# face: an angular dark mask lofted from rows of points (x, forward) with a recessed glass band for the visor
FACE = [(.062, 'plate', (.118, .112, .086, .044), (.038, .078, .097)), (.040, 'plate', (.133, .127, .096, .045), (.040, .081, .1015)), (.035, 'glass', (.125, .119, .090, .042), (.040, .079, .098)),
        (-.031, 'plate', (.131, .124, .088, .042), (.037, .073, .094)), (-.037, 'plate', (.146, .137, .099, .046), (.037, .076, .100)), (-.060, 'plate', (.153, .143, .104, .046), (.034, .069, .096)),
        (-.102, 'plate', (.147, .136, .097, .044), (.031, .059, .082)), (-.136, 'plate', (.127, .118, .082, .036), (.027, .048, .064)), (-.152, 'plate', (.102, .095, .064, .030), (.021, .036, .046))]
R = []
for z, m, f, x in FACE:
    h = [(0, f[0]), (x[0], f[1]), (x[1], f[2]), (x[2], f[3]), (x[2] * .96, -.03)]; R.append([H + V((a, -b, z)) for a, b in h] + [H + V((-a, -b, z)) for a, b in h[:0:-1]])
loft('head', [m for _, m, _, _ in FACE][:-1], R, ang=9, tex=1.8)
def onface(x, z, off):
    """A point on the front of the mask at (x, height)."""
    for a, b in zip(FACE, FACE[1:]):
        if a[0] >= z >= b[0]: break
    t = (a[0] - z) / (a[0] - b[0]); f = [p + (q - p) * t for p, q in zip(a[2], b[2])]; xs = [0] + [p + (q - p) * t for p, q in zip(a[3], b[3])]; s = abs(x)
    for i in range(3):
        if xs[i] <= s <= xs[i + 1] or i == 2: u = (s - xs[i]) / (xs[i + 1] - xs[i]); y = f[i] + (f[i + 1] - f[i]) * u; n = V((f[i] - f[i + 1], -(xs[i + 1] - xs[i]), 0)).normalized(); break
    n.x *= math.copysign(1, x or 1); return H + V((x, -y, z)) + n * off
def plaque(seg, mat, outline, off, th, **k):
    """A flat shape cut from an outline of (x, z) points and laid on the mask."""
    n = len(outline); c = (sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n); vs = [onface(*p, off) for p in outline] + [onface(*p, off - th) for p in outline] + [onface(*c, off), onface(*c, off - th)]; fs = []
    for i in range(n): j = (i + 1) % n; fs += [(i, j, 2 * n), (n + j, n + i, 2 * n + 1), (j, i, n + i, n + j)]
    add(seg, mat, vs, fs, **k)
# visor lights: on each side a long blade split by a gap, with a short bar under it
blade = [[(.0150, -.0050), (.0166, .0085), (.0390, .0146), (.0390, -.0008)], [(.0390, -.0008), (.0390, .0146), (.0778, .0275), (.0778, .0192), (.0660, .0092)], [(.0778, .0192), (.0778, .0275), (.0960, .0335)], [(.0138, -.0092), (.0315, -.0066), (.0225, -.0205), (.0158, -.0298)], [(.0530, -.0050), (.0440, -.0140), (.0655, -.0085), (.0750, .0025)]]
sym(lambda: [plaque('head', 'glow', b, .0035, .003) for b in blade])
sym(lambda: [plaque('head', 'plate', o, .0065, .010, ang=20, tex=1.5) for o in ([(.0370, -.0320), (.0560, -.0235), (.0745, -.0150), (.0730, -.0320)], [(.0745, -.0150), (.1000, -.0030), (.0960, -.0320), (.0730, -.0320)])])          # lower lid: the visor narrows towards the temples
N = [(.040, .008, .133), (.015, .0070, .1345), (-.020, .0080, .1390), (-.038, .0120, .1500), (-.052, .0080, .1530)]                                # nose bridge between the lights
loft('head', 'plate', [[H + V((s * w, -(f - d), z)) for s, d in ((-1.5, .016), (-1, .003), (-.5, 0), (.5, 0), (1, .003), (1.5, .016))] for z, w, f in N], ang=20, tex=1.6)
C = look(H + V((0, -.150, -.090)), (0, -1, -.16))                                                                                                # breather
lathe('head', ['frame', 'frame', 'steel', 'rubber', 'rubber', 'frame', 'frame'], C, [(.034, -.012), (.033, .008), (.028, .013), (.022, .013), (.020, .006), (.012, .006), (.010, .012), (.0005, .012)], n=8, tex=1.6)
for a in range(0, 180, 45): box('head', 'frame', C @ Matrix.Rotation(rad(a), 4, 'Z') @ T((0, 0, .009)), (.042, .0035, .004), ch=0)
def cheek():
    K = look(H + V((.049, -.121, -.104)), (.66, -.70, -.30)); lathe('head', ['frame', 'rubber', 'rubber', 'steel', 'steel', 'frame', 'rubber', 'rubber'], K, [(.0225, -.008), (.0225, .008), (.0198, .0095), (.0198, .013), (.0230, .014), (.0230, .021), (.0205, .024), (.0150, .024), (.0138, .020)], n=8, tex=1.4)
    pipe('head', 'hose', [H + V((.062, -.118, -.112)), H + V((.086, -.092, -.086)), skull(.55, 5.45, .016), skull(1.6, 5.35, .015), skull(3, 5.2, .015), skull(4.4, 4.75, .014), skull(5.65, 3.0, .010)], .0085, n=6, steps=20, rib=.22, tex=.7)
    box('head', 'frame', look(H + V((.0750, -.0985, -.060)), (.83, -.55, -.06), (.25, 0, 1)), (.036, .032, .010), ch=.003, taper=(.86, .84), tex=1.8); bolt('head', look(H + V((.0795, -.1015, -.060)), (.83, -.55, -.06)), .004, .004)
    box('head', 'plate', look(H + V((.033, -.137, -.130)), (.35, -.9, -.35)), (.030, .010, .008), ch=.002)
sym(cheek)
loft('head', 'rubber', [[V((.058 * math.cos(TAU * i / 14), .010 + .062 * math.sin(TAU * i / 14), z)) for i in range(12)] for z in (1.455, 1.56)])

# ================================================================ ARMS
UP = Tube(['upperL-shirt-L'], (.19, 0, 1.40), (.22, .01, 1.12), SHO, ELB, nu=20, nt=11, soft=5, grow=lambda t: .001 + .009 * t)
FO = Tube(['foreL-shirt-L'], (.22, .01, 1.12), (.24, -.01, .86), ELB, WRI, nu=20, nt=11, soft=5, grow=lambda t: .009 - .004 * t)
UP.cloth('upperL', 'jacket', 0, 1, rings=8, n=14, amp=.0085, fold=(10, 10, 25), pinch=((.56, .05, .007),), seed=5, env=lambda t: .7 + .8 * max(0, t - .4)); FO.cloth('foreL', 'jacket', 0, .86, rings=8, n=14, amp=.0085, fold=(10, 10, 28), ends=(1, 0), seed=8, pinch=((.62, .20, .005),), env=lambda t: 1.25 - .5 * t)
UP.seam('upperL', 'jacket', 178, .08, .94); FO.seam('foreL', 'jacket', 10, .05, .52, 5); patch('upperL', 'jacket', UP.skin, [(-52, .64), (38, .64), (34, .90), (-48, .90)], 4, 3, off=.004, th=.008, ch=.0015, ang=60)
UP.band('upperL', 'web', .56, .022, off=.004, th=.004); buckle('upperL', UP.frame(35, .56, .010), .024, .024)
FO.band('foreL', 'pouch', .70, .100, off=.001, th=.0055, rows=1); FO.band('foreL', 'web', .60, .016, off=.0045, th=.003); FO.band('foreL', 'web', .81, .016, off=.0045, th=.003); buckle('foreL', FO.frame(50, .81, .008), .018, .018)
def ball(c, R, sq=(1, 1, 1), face=180): c = V(c); return lambda a, e, off: c + V((math.sin(rad(a + face)) * math.cos(rad(e)) * (R + off) * sq[0], -math.cos(rad(a + face)) * math.cos(rad(e)) * (R + off) * sq[1], math.sin(rad(e)) * (R + off) * sq[2]))
eb = ball(ELB, .062, face=162); patch('foreL', 'rubber', eb, [(-46, -48), (46, -48), (40, 36), (-40, 36)], 4, 4, off=.007, th=.012, ch=.001); patch('foreL', 'frame', eb, [(-28, -30), (28, -30), (24, 22), (-24, 22)], 3, 3, off=.013, th=.008, ch=.003)
# shoulder plates: a big pale one on his left, a smaller olive one on his right
def arm(u, t, off): return UP.pt(90 + u, t, off)
def pad(big):
    c = [(-66, .47), (62, .47), (52, -.12), (-48, -.12)] if big else [(-54, .40), (50, .40), (44, -.10), (-42, -.10)]
    patch('upperL', 'rubber', arm, [(u * 1.08, t + (.035 if t > 0 else -.02)) for u, t in c], 6, 4, off=.017, th=.016, ch=.001, tex=.5); patch('upperL', 'armor' if big else 'paint', arm, c, 7, 5, off=.027, th=.012, ch=.0045, tex=1.3)
    if big:
        patch('upperL', 'armor', arm, [(-40, .40), (38, .40), (34, .10), (-34, .10)], 6, 3, off=.033, th=.008, ch=.003, tex=1.3); patch('upperL', 'orange', arm, [(-42, .055), (40, .055), (34, -.055), (-20, -.055)], 5, 2, off=.0293, th=.004, ch=.001, tex=1.2)
        patch('upperL', 'rubber', arm, [(-12, .33), (12, .33), (12, .17), (-12, .17)], 2, 2, off=.0338, th=.003, ch=.0005)
    else: patch('upperL', 'orange', arm, [(-34, .29), (-6, .29), (-6, .24), (-34, .24)], 3, 1, off=.0278, th=.003, ch=.0005)
    for u, t in ((-42, .40), (42, .40)) if big else ((-36, .06), (34, .06)): bolt('upperL', UP.frame(90 + u, t, .028), .0055, .004)
left(lambda: pad(True)); right(lambda: pad(False))
def wristpad():
    Q = FO.frame(78, .67, .012); box('foreL', 'frame', Q @ T((0, 0, .010)), (.058, .088, .022), ch=.006, taper=(.86, .9)); box('foreL', 'glass', Q @ T((0, .010, .021)), (.036, .046, .003), ch=.001)
    [box('foreL', 'glow', Q @ T((-.004 + .003 * i, .022 - .009 * i, .0228)), (.020 - .006 * i, .0022, .0008), ch=0) for i in range(3)]; box('foreL', 'orange', Q @ T((0, -.026, .021)), (.030, .010, .004), ch=.001)
    pipe('foreL', 'rubber', [Q @ V((.012, .044, .012)), FO.pt(100, .34, .014), FO.pt(128, .12, .012), FO.pt(140, .02, .004)], .0045, n=6, steps=9)
left(wristpad)
right(lambda: [pouch('foreL', FO.frame(84, .68, .010), .046, .062, .014, clip=False), FO.band('foreL', 'scarf', .36, .034, off=.002, th=.005, tilt=.03)])

# gloves: local frame b = towards the thumb (front), c = towards the palm (inwards), a = down along the fingers
ad = (WRI - ELB).normalized() * .6 + V((-.05, -.05, -.6)); ad.normalize(); bd = V((-.42, -.9, 0)); bd = (bd - ad * bd.dot(ad)).normalized(); cd = V((-1, 0, 0)); cd = (cd - bd * cd.dot(bd) - ad * cd.dot(ad)).normalized()
hp = lambda b, c, a: WRI + bd * b + cd * c + ad * a
def sq(b, c, n=14, e=2.7): return [(math.copysign(abs(math.cos(TAU * i / n)) ** (2 / e), math.cos(TAU * i / n)) * b, math.copysign(abs(math.sin(TAU * i / n)) ** (2 / e), math.sin(TAU * i / n)) * c) for i in range(n)]
G = [(-.034, .029, .026, 0, 0), (-.012, .032, .028, 0, 0), (.004, .031, .025, 0, 0), (.024, .038, .023, .003, 0), (.050, .0455, .0215, .003, .001), (.078, .0465, .0190, 0, .002), (.098, .0450, .0160, -.001, .003), (.108, .0400, .0110, -.001, .004)]
loft('handL', 'glove', [[hp(q + ob, p + oc, a + .002 * math.sin(q * 160)) for q, p in sq(w, h, 11)] for a, w, h, ob, oc in G], ang=70, tex=1.1)
def finger(root, dirs, lens, r, nail=True):
    p = V(root); P = [(p, dirs[0])]                                                                      # points in (b, c, a)
    for d, l in zip(dirs, lens): P.append((p + V(d).normalized() * l * .5, d)); p = p + V(d).normalized() * l; P.append((p, d))
    R = []; k = [1.02, .98, 1.10, .96, 1.08, .92, .62]
    for i, (q, d) in enumerate(P):
        nx = P[min(i + 1, len(P) - 1)][0] - P[max(i - 1, 0)][0]; nx.normalize(); side = V((1, 0, 0)); side = (side - nx * side.dot(nx)).normalized(); o = nx.cross(side); rr = r * k[i] * (1 - .035 * i)
        R.append([hp(*(q + side * (rr * math.cos(TAU * j / 6)) + o * (rr * math.sin(TAU * j / 6) * .95))) for j in range(6)])
    loft('handL', 'glove', R, ang=75, tex=.9)
for b, l, r, s in ((.0335, .078, .0125, 0), (.0115, .086, .0128, 6), (-.0105, .080, .0122, 12), (-.0315, .064, .0112, 18)):
    d = [V((b * .7, math.sin(rad(x + s)), math.cos(rad(x + s)))) for x in (14, 46, 74)]; finger((b, .003, .094), d, (l * .42, l * .33, l * .27), r)
    Q = look(hp(b * 1.15, -.0085, .112), -cd - ad * -.15, -ad); box('handL', 'pad', Q, (.018, .026, .009), ch=.003, taper=(.8, .85))
finger((.030, .012, .026), [V((.75, .30, .9)), V((.30, .42, 1)), V((.05, .5, 1))], (.040, .032, .024), .0135)
Q = look(hp(.001, -.0200, .083), -cd + ad * .1, -ad); box('handL', 'pad', Q, (.082, .026, .013), ch=.005, taper=(.92, .7)); [box('handL', 'frame', Q @ T((-.031 + .0205 * i, 0, .0065)), (.014, .014, .006), ch=0, taper=(.7, .7)) for i in range(4)]
box('handL', 'pad', look(hp(.002, -.0225, .046), -cd, -ad), (.050, .038, .007), ch=.002, taper=(.9, .9))
loft('handL', 'web', [[hp(q * k, p * k, a) for q, p in sq(.0345, .0300, 14)] for a, k in ((-.018, .94), (-.0165, 1.06), (.0025, 1.06), (.004, .94))], ang=95); box('handL', 'rubber', look(hp(.006, -.034, -.007), -cd, -ad), (.026, .016, .005), ch=.0015)

# ================================================================ LEGS
TH = Tube(['thighL-pants-P'], (.09, 0, .92), (.09, -.01, .50), HIP, KNEE, nu=24, nt=13, soft=6, grow=lambda t: .002 + .012 * t)
SN = Tube(['shinL-pants-P'], (.09, -.01, .50), (.09, 0, .08), KNEE, ANK, nu=24, nt=14, soft=6, grow=lambda t: .013 + .015 * math.exp(-((t - .52) / .13) ** 2) - .030 * max(0, min(1, (t - .60) / .10)))
TH.cloth('thighL', 'pants', 0, 1, rings=10, n=15, amp=.0095, fold=(9, 9, 20), seed=11, env=lambda t: .8 + 1.1 * abs(t - .5)); SN.cloth('shinL', 'pants', 0, .68, rings=11, n=15, amp=.0125, fold=(8, 8, 24), ends=(1, 0), seed=14, env=lambda t: .7 + 1.0 * max(0, t))
TH.seam('thighL', 'pants', 78, .10, .97); TH.seam('thighL', 'pants', 262, .16, .97); SN.seam('shinL', 'pants', 84, .16, .60, 6)
patch('thighL', 'pants', TH.skin, [(-46, .62), (52, .62), (48, .99), (-44, .99)], 6, 4, off=.0045, th=.008, ch=.0015, ang=60); patch('shinL', 'pants', SN.skin, [(-44, .20), (46, .20), (36, .40), (-34, .40)], 5, 3, off=.0045, th=.008, ch=.0015, ang=60)
def holster():
    for t in (.30, .47): TH.band('thighL', 'web', t, .036, off=.004, th=.005, tilt=.012); buckle('thighL', TH.frame(30, t - .01, .011), .034, .032)
    Q = TH.frame(97, .40, .010); box('thighL', 'leather', Q @ T((0, 0, .008)), (.085, .185, .012), ch=.004); box('thighL', 'leather', Q @ T((0, -.012, .028)), (.046, .165, .034), ch=.008, taper=(.82, .97))
    box('thighL', 'frame', Q @ T((0, .082, .028)), (.028, .036, .026), ch=.003); box('thighL', 'rubber', Q @ T((-.014, .112, .028)) @ Matrix.Rotation(rad(-16), 4, 'Z'), (.034, .072, .024), ch=.006); box('thighL', 'steel', Q @ T((.013, .088, .028)), (.010, .030, .020), ch=.002)
    box('thighL', 'web', Q @ T((0, .046, .047)), (.054, .016, .006), ch=.0015); box('thighL', 'web', Q @ T((0, .115, .004)), (.034, .110, .006), ch=.0015)
right(holster)
def cargo():
    Q = TH.frame(82, .50, .006); box('thighL', 'pants', Q @ T((0, 0, .010)), (.105, .150, .026), ch=.007, taper=(.93, .95), bulge=.010); box('thighL', 'pants', Q @ T((0, .058, .016)), (.110, .046, .030), ch=.005, taper=(.95, .92), bulge=.004)
    [bolt('thighL', Q @ T((x, .046, .032)), .005, .002, 'rubber') for x in (-.034, .034)]; TH.band('thighL', 'web', .25, .026, off=.004, th=.005, tilt=.01); pouch('thighL', TH.frame(38, .30, .010), .046, .064, .020)
left(cargo)
# knees: a hard plate on his right, a stitched canvas pad on his left
kf = ball(KNEE + V((0, .004, -.012)), .073, (1, 1, 1.12), 0)
def hardknee():
    patch('shinL', 'rubber', kf, [(-56, -46), (56, -46), (50, 44), (-50, 44)], 5, 5, off=.010, th=.016, ch=.001, tex=.5); patch('shinL', 'armor', kf, [(-34, -46), (34, -46), (48, 8), (-48, 8)], 6, 4, off=.019, th=.012, ch=.004, tex=1.3); patch('shinL', 'armor', kf, [(-48, 9.5), (48, 9.5), (30, 42), (-30, 42)], 6, 3, off=.019, th=.012, ch=.004, tex=1.3)
    patch('shinL', 'paint', kf, [(-24, -30), (24, -30), (32, 2), (-32, 2)], 4, 2, off=.024, th=.007, ch=.0025); patch('shinL', 'orange', kf, [(-30, 15), (30, 15), (25, 27), (-25, 27)], 4, 1, off=.0202, th=.003, ch=.0006, tex=1.2)
    [bolt('shinL', look(kf(a, e, .019), kf(a, e, .1) - kf(a, e, 0)), .0055, .004) for a, e in ((-27, -38), (27, -38), (-37, 4), (37, 4), (0, 36))]
def softknee():
    patch('shinL', 'pouch', kf, [(-46, -44), (46, -44), (42, 40), (-42, 40)], 5, 5, off=.012, th=.018, ch=.006); [patch('shinL', 'web', kf, [(-34, e), (34, e), (34, e + 15), (-34, e + 15)], 4, 1, off=.0175, th=.010, ch=.0035) for e in (-33, -12, 9)]
right(hardknee); left(softknee)
for t in (.215,): SN.band('shinL', 'web', t, .022, off=.004, th=.004, tilt=-.01)
buckle('shinL', SN.frame(72, .215, .010), .022, .022)
# boot shaft: strips of cloth wound round and round
R = []; n, m = 11, 9
for j in range(m + 1):
    row = []
    for i in range(n):
        a = i / n; t = j / m; w = (t * 3 + a) % 1; z = .305 - .225 * t; r = .0545 - .006 * t + .0060 * (1 - w) ** .7 + .002 * noise.noise(V((a * 6, t * 9, 3))); c = V((ANK.x - .0015, ANK.y + .003, 0)); row.append(c + V((r * math.sin(TAU * a), -r * 1.08 * math.cos(TAU * a), z)))
    R.append(row)
r = R[-1]; c = sum(r, V()) / n; R += [[c + (p - c) * k + V((0, 0, -.052 * h)) for p in r] for k, h in ((.92, .4), (.68, .75), (.35, .95))]
loft('shinL', 'wrap', R, ang=50, tex=1.1)
SK = lambda z, u, off: V((ANK.x, ANK.y + .003, 0)) + V((math.sin(rad(u)), -1.08 * math.cos(rad(u)), 0)) * (.0555 + off) + V((0, 0, z))
for z in (.178, .238): loft('shinL', 'leather', [[SK(z + b, 360 * i / 14, o) for b, o in ((-.010, -.004), (-.009, .005), (.009, .005), (.010, -.004))] for i in range(15)], caps=(0, 0), ang=95); buckle('shinL', look(SK(z, 55, .006), (math.sin(rad(55)), -math.cos(rad(55)), 0)), .024, .020)
# boot
TOE = Matrix.Translation(V((ANK.x, 0, 0))) @ Matrix.Rotation(rad(6), 4, 'Z')
S = [(.090, .022, .036, .088, 2.2), (.080, .037, .022, .122, 2.5), (.048, .0445, .020, .146, 2.6), (.008, .0465, .020, .152, 2.5), (-.034, .0470, .020, .138, 2.5), (-.066, .0485, .020, .112, 2.6), (-.100, .0515, .020, .090, 2.7), (-.108, .0525, .020, .087, 2.7), (-.114, .0545, .020, .089, 2.8), (-.150, .0545, .020, .079, 2.7), (-.182, .0480, .021, .068, 2.5), (-.206, .0350, .024, .056, 2.3), (-.217, .0180, .030, .046, 2.1)]
loft('footL', ['boot'] * 8 + ['leather'] * 4, [[TOE @ V((q, y + .004 * math.sin(p * 50) * (y > -.10), (z0 + z1) / 2 + p + (.003 * math.sin(y * 210 + q * 30) if p > 0 and -.10 < y < .06 else 0))) for q, p in sq(w, (z1 - z0) / 2, 12, e)] for y, w, z0, z1, e in S], ang=48, tex=1.1)
def outline(k, zig=0):
    P = []; half = [(-.224, .010), (-.216, .027), (-.196, .044), (-.165, .056), (-.125, .059), (-.085, .055), (-.045, .049), (-.005, .048), (.035, .049), (.070, .043), (.092, .026), (.098, .008)]
    H_ = [(half[i][0] + (half[i + 1][0] - half[i][0]) * f, half[i][1] + (half[i + 1][1] - half[i][1]) * f) for i in range(len(half) - 1) for f in (0,)] + [half[-1]]
    for i, (y, w) in enumerate(H_ + [(y, -w) for y, w in H_[::-1]]): q = k - zig * (i % 2); P.append((w * q, -.06 + (y + .06) * q))
    return P
loft('footL', 'rubber', [[TOE @ V((x, y, z + max(0, -y - .17) * .25 * (z < .02))) for x, y in outline(k, g)] for z, k, g in ((.0, .97, .08), (.012, 1.0, .08), (.031, .975, 0), (.036, .93, 0))], ang=30)
for y, z, w, tl in ((-.052, .127, .100, .62), (-.086, .102, .108, .45)): ribbon('footL', 'leather', [TOE @ V(p) for p in ((-.050, y + .012, .035), (-.0480, y + .006, z - .046), (-.032, y, z - .014), (0, y - .004, z - .002), (.032, y, z - .014), (.0480, y + .006, z - .046), (.050, y + .012, .035))], lambda p, y=y: p - TOE @ V((0, y + .03, .05)), .021, .005, steps=10)
for i in range(5):                                                                                          # laces, toe cap, heel
    y, z = .010 - .022 * i, .1500 - .0085 * i - .0011 * i * i; box('footL', 'web', TOE @ T((0, y - .012, z - .004)) @ Matrix.Rotation(rad(24), 4, 'X') @ Matrix.Rotation(rad(12 if i % 2 else -12), 4, 'Z'), (.052, .007, .006), ch=0, tex=.8)
buckle('footL', TOE @ look((.0445, -.049, .092), (.88, -.1, .4)), .022, .022); buckle('footL', TOE @ look((.0445, -.083, .067), (.88, -.1, .4)), .020, .020)
log('modelled', len(PARTS), 'parts')

# ================================================================ MATERIALS (procedural; the bake flattens them to textures)
def lin(h):
    f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f((h >> s & 255) / 255) for s in (16, 8, 0)) + (1,)
#           colour, second colour (blotches), how much, roughness, fold depth in mm, fold frequency, how worn
SOFT = dict(jacket=(0x474d36, 0x2d3124, .55, .93, 8, (13, 13, 30), .8), pants=(0x6b5d40, 0x43412b, .60, .95, 9, (12, 12, 24), 1), web=(0x33322a, 0x2c2a20, .5, .92, .8, (30, 30, 60), 1), pouch=(0x4d4a36, 0x35331f, .6, .94, 2, (26, 26, 40), 1),
            leather=(0x3c2a1c, 0x271b12, .6, .68, 1.2, (30, 30, 30), 1), scarf=(0x8f7a59, 0x4f3f2b, .62, .97, 5.5, (22, 22, 50), .8), glove=(0x745a36, 0x47351f, .6, .85, 3.5, (34, 34, 60), 1), boot=(0x7c6141, 0x54402a, .6, .84, 4, (28, 28, 40), 1),
            wrap=(0x7d6a49, 0x57482f, .6, .95, 5, (20, 20, 90), .8), sash=(0x3a1d17, 0x24130f, .6, .95, 4, (12, 12, 55), .6))
#           colour, roughness, metal, wear, bare layer, bare layer is metal
HARD = dict(helm=(0x4a4e33, .60, 0, 2.7, 0x7f7e76, .8), paint=(0x43472f, .66, 0, 1, 0x85837a, .7), sand=(0x7a6c4e, .7, 0, .9, 0x6f6b60, .6), armor=(0x99937f, .62, 0, .9, 0x4b463b, .2), orange=(0xb9501a, .62, 0, 1.1, 0x5a5146, .3),
            plate=(0x24272a, .56, .25, .8, 0x6d7072, .8), frame=(0x2b2d2d, .55, .35, .8, 0x777a79, .8), steel=(0x6a6a66, .42, .85, .4, 0xa09f98, .9), rubber=(0x161615, .82, 0, 0, 0, 0), hose=(0x1c1c1b, .7, 0, 0, 0, 0), pad=(0x25231f, .75, 0, .5, 0x4a443a, 0), glass=(0x06080a, .13, 0, 0, 0, 0))
MAT = {}
def shader(name):
    soft = name in SOFT; m = MAT[name] = bpy.data.materials.new('src_' + name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links.new; b = N['Principled BSDF']
    def n(t, **k):
        x = N.new(t)
        for a, v in k.items():
            if a in x.inputs: x.inputs[a].default_value = v
            else: setattr(x, a, v)
        return x
    def op(o, a, b_=0.0, clamp=False):
        x = n('ShaderNodeMath', operation=o, use_clamp=clamp)
        for i, q in enumerate((a, b_)):
            if isinstance(q, (int, float)): x.inputs[i].default_value = q
            else: L(q, x.inputs[i])
        return x.outputs[0]
    def mul(*a): return a[0] if len(a) == 1 else op('MULTIPLY', mul(*a[:-1]), a[-1])
    add_ = lambda a, q: op('ADD', a, q)
    def mix(f, a, b_):
        x = n('ShaderNodeMix', data_type='RGBA')
        for i, q in ((0, f), (6, a), (7, b_)):
            if isinstance(q, (tuple, int, float)): x.inputs[i].default_value = q
            else: L(q, x.inputs[i])
        return x.outputs[2]
    def ramp(v, a, b_, lo=0.0, hi=1.0):
        x = n('ShaderNodeMapRange', clamp=True); L(v, x.inputs[0])
        for i, q in enumerate((a, b_, lo, hi)): x.inputs[i + 1].default_value = q
        return x.outputs[0]
    geo = n('ShaderNodeNewGeometry'); pos = n('ShaderNodeAttribute', attribute_name='wpos').outputs['Vector']
    def noi(scale, detail=4.0, rough=.55, turn=None, distort=0.0):
        t = n('ShaderNodeTexNoise', Scale=1.0, Detail=detail, Roughness=rough, Distortion=distort); src = pos
        if turn: r = n('ShaderNodeMapping'); r.inputs['Rotation'].default_value = turn; L(src, r.inputs[0]); src = r.outputs[0]
        q = n('ShaderNodeMapping'); q.inputs['Scale'].default_value = scale if isinstance(scale, tuple) else (scale,) * 3; L(src, q.inputs[0]); L(q.outputs[0], t.inputs['Vector']); return t.outputs[0]
    fold = lambda v: op('SUBTRACT', 1.0, mul(op('ABSOLUTE', op('SUBTRACT', v, .5)), 5.0), True)          # noise turned into creases
    nz = n('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], nz.inputs[0]); nz = nz.outputs[2]; hz = n('ShaderNodeSeparateXYZ'); L(pos, hz.inputs[0]); hz = hz.outputs[2]
    big, mid, fine = noi(5), noi(26, 5, .6), noi(120, 5, .65)
    ao = n('ShaderNodeAmbientOcclusion', samples=12, Distance=.045, only_local=True).outputs['AO']; buried = ramp(ao, .10, .02); crev = mul(ramp(ao, .92, .35), op('SUBTRACT', 1.0, buried)); ao = op('MAXIMUM', ao, buried)
    bev = n('ShaderNodeBevel', samples=6, Radius=.0035); d = n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L(bev.outputs[0], d.inputs[0]); L(geo.outputs['Normal'], d.inputs[1]); edge = ramp(d.outputs['Value'], .99, .90)
    c = (SOFT if soft else HARD)[name][0]; k = lin(c)[:3]; grey = sum(k) / 3; tint = lambda f, ds=0: tuple(min(1, (x * (1 - ds) + grey * ds) * f) for x in k) + (1,)
    col = mix(ramp(big, .32, .68), tint(.78), tint(1.18)); col = mix(mul(ramp(mid, .35, .7), .45), col, tint(1.35, .25))
    if soft:
        _, c2, blot, ro, mm, fr, worn = SOFT[name]
        v1, v2 = noi(tuple(.62 * q for q in fr), 2, .45, (.25, .1, 0), .5), noi(tuple(1.25 * q for q in fr), 2, .5, (-.4, .2, 0), .4); line = lambda v, c, w: op('SUBTRACT', 1.0, mul(op('ABSOLUTE', op('SUBTRACT', v, c)), w), True)
        m1, m2 = ramp(noi(9, 2), .36, .54, .35, 1), ramp(noi(13, 2), .42, .58, .15, 1); f1, f2 = mul(line(v1, .5, 7.0), m1), mul(line(v2, .5, 8.0), m2); g1, g2 = mul(line(v1, .415, 7.5), m1), mul(line(v2, .415, 7.5), m2); valley = op('MAXIMUM', g1, mul(g2, .75)); peak = op('MAXIMUM', f1, mul(f2, .7)); weave = noi(420, 2, .6)
        h = add_(mul(f1, .55), add_(mul(f2, .30), add_(mul(fine, .10), mul(valley, -.35))))
        col = mix(mul(ramp(noi((11, 11, 15), 4, .6), .47, .55), blot), col, lin(c2)); col = mix(mul(ramp(noi((38, 38, 30), 3, .6), .55, .60), blot * .5), col, lin(c2))
        col = mix(mul(valley, .34 + .50 * worn), col, mix(.80, col, (0.004, .0035, .003, 1)))                                                                   # grime down in the folds
        col = mix(mul(peak, ramp(fine, .30, .60, .4, 1), .42 * worn), col, tint(1.9, .25))                                                                       # rubbed pale on top of them
        col = mix(mul(ramp(add_(mul(edge, .6), mul(fine, .9)), .62, .82), .55 * worn), col, tint(2.4, .35))                                          # frayed edges
        col = mix(mul(ramp(weave, .4, .65), .22), col, tint(.45)); rough = add_(ro, ramp(mid, .3, .7, -.06, .03)); metal = 0.0
        stain = mul(ramp(noi(9, 5, .65, (.4, .9, .1)), .57, .66), ramp(mid, .3, .6)); col = mix(mul(stain, .72), col, lin(0x1b1611)); rough = add_(rough, mul(stain, -.18))
        bump = n('ShaderNodeBump', Distance=mm / 1000 * 2.6, Strength=1.0); L(h, bump.inputs['Height']); L(bump.outputs[0], b.inputs['Normal'])
        soil = .50
    else:
        _, ro, me, wear, under, um = HARD[name]; rough = add_(ro, ramp(mid, .3, .7, -.10, .12)); metal = me; soil = dict(glass=.10, plate=.28, frame=.30).get(name, .50)
        if wear:
            zone = ramp(add_(mul(big, .4), mul(mid, .6)), .43, .53); chip = mul(ramp(add_(mul(edge, .62), mul(fine, .9)), .575 - .06 * max(0, wear - 1), .645 - .06 * max(0, wear - 1)), zone)
            knock = mul(ramp(fine, .57, .60), ramp(mid, .50, .58)); s1 = mul(ramp(noi((9, 9, 620), 2, .5, (.5, .35, 0)), .60, .64), ramp(noi(11, 3), .50, .60)); s2 = mul(ramp(noi((8, 8, 700), 2, .5, (-.9, .2, 0)), .61, .65), ramp(noi(14, 3), .51, .60))
            bare = mul(op('MAXIMUM', chip, mul(knock, .9), True), min(1, wear)); rim = mul(ramp(add_(mul(edge, .62), mul(fine, .9)), .49, .60), zone, .7 * min(1, wear))
            col = mix(rim, col, lin(0x211d18)); col = mix(mul(op('MAXIMUM', s1, s2), .6 * min(1, wear)), col, tint(2.2, .45)); col = mix(bare, col, lin(under)); rust = mul(bare, ramp(noi(45, 4), .50, .62), .6); col = mix(rust, col, lin(0x553220))
            metal = add_(me, mul(bare, op('SUBTRACT', 1.0, rust), max(0, um - me))); rough = add_(add_(rough, mul(bare, -.12)), mul(rust, .3))
            run = mul(ramp(noi((85, 85, 5), 4, .55), .50, .66), ramp(op('ABSOLUTE', nz), .85, .4)); col = mix(mul(run, .55), col, lin(0x2a241a))
    # soot and grease in the corners, dust on what faces up, dried mud from the boots upwards
    col = mix(mul(crev, ramp(mid, .25, .6, .65, 1.0), .80), col, lin(0x120f0c)); col = mix(ramp(ao, 1, .3, 0, .30), col, (0, 0, 0, 1))
    dust = mul(ramp(nz, .2, .95), ramp(add_(mul(mid, .6), mul(fine, .4)), .38, .62, .25, 1), .40 * soil / .5); splash = mul(ramp(add_(hz, mul(add_(mid, mul(fine, .4)), -.9)), .05, -.62), ramp(fine, .36, .6, .35, 1), .62)
    patchy = mul(ramp(noi(7, 5, .65, (1, 0, .4)), .52, .64), ramp(fine, .38, .6), (.22 if soft else .38)); so = mul(op('MAXIMUM', op('MAXIMUM', dust, splash), patchy, True), dict(rubber=.45, glass=.3).get(name, 1.0)); col = mix(so, col, lin(0x776447)); rough = add_(rough, mul(so, .25))
    L(col, b.inputs['Base Color']); L(op('MINIMUM', op('MAXIMUM', rough, .14 if name == 'glass' else .28), .98), b.inputs['Roughness']); L(op('ADD', mul(op('SUBTRACT', 1.0, so), metal), 0.0, True), b.inputs['Metallic'])
for k in (*SOFT, *HARD): shader(k)
GLOW = dict(glow=(0x62b8ff, 2.0), amber=(0xff6a10, 1.3))
for k, (c, s) in GLOW.items():
    m = MAT[k] = bpy.data.materials.new('src_' + k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(c)[:3] + (1,); b.inputs['Emission Color'].default_value = lin(c); b.inputs['Emission Strength'].default_value = s
MN = list(MAT)

# ================================================================ ASSEMBLY
SEGS = list(J); AP = V((0, 0, 0))
def cull():
    """Drop faces that can never be seen because the same rigid segment covers them (saves triangles and texture)."""
    dirs = []
    for i in range(22): z = (i + .5) / 22; a = i * 2.399963; q = math.sqrt(1 - z * z); dirs.append(V((q * math.cos(a), q * math.sin(a), z)))
    lost = 0
    for seg in SEGS:
        own = [p for p in PARTS if p['seg'] == seg]; lefty = seg[:-1] + 'L' if seg[-1] == 'R' else None
        mir = [dict(V=[V((-v.x, v.y, v.z)) for v in p['V']], F=p['F']) for p in PARTS if p['seg'] == lefty and p['shared']] if lefty else []
        for shared in (True, False):
            todo = [p for p in own if p['shared'] == shared]
            if not todo: continue
            vs, fs = [], []
            for p in (todo if shared else own + mir): q = len(vs); vs += p['V']; fs += [tuple(i + q for i in f) for f, _, _ in p['F']]
            tr = BVHTree.FromPolygons(vs, fs)
            for p in todo:
                keep = []; need = 1 if seg == 'head' else 5
                for f in p['F']:
                    pts = [p['V'][i] for i in f[0]]; c = sum(pts, V()) / len(pts); nn = V()
                    for i in range(1, len(pts) - 1): nn += (pts[i] - pts[0]).cross(pts[i + 1] - pts[0])
                    if nn.length < 1e-10: lost += 1; continue
                    M3 = nn.normalized().to_track_quat('Z', 'Y').to_matrix(); w = [M3 @ d for d in dirs]; nn.normalize(); see = 0
                    for o in [c] + [c + (q - c) * .82 for q in pts]:
                        o = o + nn * .003
                        see += sum(tr.ray_cast(o, d, 1.5)[0] is None for d in w)
                        if see > need: break
                    if see > need: keep.append(f)
                    else: lost += 1
                p['F'] = keep
    log('hidden faces dropped', lost)
cull()
SHARE = dict(root=.80, chest=1.2, head=1.35, upper=1.0, fore=.95, hand=1.0, thigh=.76, shin=.74, foot=.70)
def tx(p): return 0.02 if p['F'] and p['F'][0][1] in GLOW and len({m for _, m, _ in p['F']}) == 1 else p['tex'] * SHARE[p['seg'].rstrip('LR')] * (.55 if p['seg'] == 'chest' and min(v.y for v in p['V']) > .11 else 1)
def build(parts, name, shift=None, mats=None, mirror=False):
    """Join parts into one object. shift(seg) moves segments apart for the bake; 'wpos' keeps the true position."""
    vs, fs, mi, uvs, seg, shr, tex, has, wp, sharp = [], [], [], [], [], [], [], [], [], set()
    for p in parts:
        q = len(vs); o = shift(p) if shift else V()
        for v in p['V']: vs.append(v + o); wp.append(v)
        for f, m, u in p['F']: fs.append(tuple(i + q for i in f)); mi.append(MN.index(m)); uvs += [tuple(c * tx(p)) for c in u] if u else [(0, 0)] * len(f); seg.append(SEGS.index(p['seg'])); shr.append(p['shared']); tex.append(tx(p)); has.append(bool(u))
        sharp |= {(a + q, b + q) for a, b in p['sharp']}
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); ob = bpy.data.objects.new(name, me); SC.collection.objects.link(ob)
    for k in MN: me.materials.append(MAT[k])
    me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', [True] * len(fs)); l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', [c for u in uvs for c in u])
    a = me.attributes.new('wpos', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', [c for v in wp for c in v])
    for nm, d, t in (('seg', seg, 'INT'), ('shr', shr, 'INT'), ('has', has, 'INT'), ('tex', tex, 'FLOAT')): a = me.attributes.new(nm, t, 'FACE'); a.data.foreach_set('value', [int(x) if t == 'INT' else x for x in d])
    s = me.attributes.new('sharp_edge', 'BOOLEAN', 'EDGE'); s.data.foreach_set('value', [tuple(sorted(e.vertices)) in sharp for e in me.edges]); me.update(); return ob
def clean(ob):
    """Merge nothing, drop loose points, then weight normals so flats stay flat and chamfers carry the highlight."""
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(ob.data); bm.free()
    m = ob.modifiers.new('w', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60
def split(BIG, plain):
    """Cut the big mesh into the rigid segments (mirroring shared limb pieces to the right) and hang them on the empties."""
    E = {}
    for k, (par, p) in J.items():
        e = E[k] = bpy.data.objects.new('p_' + k, None); e.empty_display_size = .05; SC.collection.objects.link(e)
        if par: e.parent = E[par]; e.location = p - J[par][1]
        else: e.location = p
    out = []; src = BIG.data
    for i, k in enumerate(SEGS):
        bm = bmesh.new()
        for flip in (False, True):
            want = i if not flip else (SEGS.index(k[:-1] + 'L') if k[-1] == 'R' and k != 'root' else None)
            if want is None: continue
            t = bmesh.new(); t.from_mesh(src); sg, sh = t.faces.layers.int['seg'], t.faces.layers.int['shr']; w = t.verts.layers.float_vector['wpos']
            bmesh.ops.delete(t, geom=[f for f in t.faces if f[sg] != want or (flip and not f[sh])], context='FACES')
            for v in t.verts: v.co = v[w]
            if flip:
                for v in t.verts: v.co.x *= -1
                bmesh.ops.reverse_faces(t, faces=t.faces)
            tm = bpy.data.meshes.new('t'); t.to_mesh(tm); t.free(); bm.from_mesh(tm); bpy.data.meshes.remove(tm)
        w = bm.verts.layers.float_vector['wpos']
        for v in bm.verts: v[w] = v.co; v.co = v.co - J[k][1]
        me = bpy.data.meshes.new('m_' + k); bm.to_mesh(me); bm.free()
        for m in src.materials: me.materials.append(m)
        ob = bpy.data.objects.new('m_' + k, me); SC.collection.objects.link(ob); ob.parent = E[k]; m = ob.modifiers.new('w', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60; out.append(ob)
    return E, out

# ================================================================ CAMERA, LIGHT, POSES
SC.render.engine = 'CYCLES'; cy = SC.cycles; pr = bpy.context.preferences.addons['cycles'].preferences
for dev in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = dev; pr.get_devices()
        if any(d.type == dev for d in pr.devices):
            for d in pr.devices: d.use = d.type == dev
            cy.device = 'GPU'; break
    except TypeError: pass
SEAT = {'thighL': (-90, 4, 0), 'thighR': (-90, -4, 0), 'shinL': (90, 0, 0), 'shinR': (90, 0, 0), 'upperL': (-22, 0, 0), 'upperR': (-22, 0, 0), 'foreL': (-68, 0, 0), 'foreR': (-68, 0, 0), 'chest': (4, 0, 0)}
HANG = {'thighL': (-62, -8, 0), 'thighR': (18, 14, 0), 'shinL': (98, 0, 0), 'shinR': (62, 0, 0), 'footL': (28, 0, 0), 'footR': (34, 0, 0), 'upperL': (-70, -62, 0), 'upperR': (-18, 88, 0), 'foreL': (-100, 0, 0), 'foreR': (-74, 0, 0), 'handL': (12, 0, 0), 'chest': (-8, 0, 7), 'head': (18, 0, -16)}
def studio():
    w = SC.world or bpy.data.worlds.new('w'); SC.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.42, .47, .52, 1); bg.inputs[1].default_value = .42; SC.render.film_transparent = False; SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Medium High Contrast'
    me = bpy.data.meshes.new('floor'); me.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); fl = bpy.data.objects.new('floor', me); SC.collection.objects.link(fl); m = bpy.data.materials.new('floor'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.05, .052, .055, 1); me.materials.append(m)
    for loc, e, sz, c in (((-1.9, -2.6, 3.1), 120, 1.0, (1, .92, .8)), ((2.6, -1.4, 1.6), 34, 1.5, (.72, .86, 1)), ((1.4, 2.8, 2.6), 130, .9, (1, .84, .66)), ((-2.2, 2.2, 1.7), 70, .9, (.8, .9, 1))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = sz; l.color = c; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (V((0, 0, 1.1)) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); SC.collection.objects.link(o)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); SC.collection.objects.link(cam); SC.camera = cam; cam.data.lens = 60; cam.data.clip_start = .01; return cam
def shot(cam, name, az, el, dist, at=(0, 0, .92), res=(620, 1000), spp=40):
    a, e = rad(az), rad(el); at = V(at); p = at + V((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam.location = p; cam.rotation_euler = (at - p).to_track_quat('-Z', 'Y').to_euler(); SC.render.resolution_x, SC.render.resolution_y = res; cy.samples = spp; cy.use_denoising = True; SC.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
def pose(E, d):
    for k in SEGS: E[k].rotation_euler = [rad(a) for a in d.get(k, (0, 0, 0))]
def album(E, cam, tag, which):
    if 'full' in which: shot(cam, tag + 'front', 0, 3, 3.45); shot(cam, tag + 'quarter', 38, 6, 3.45)
    if 'back' in which: shot(cam, tag + 'back', 158, 8, 3.45)
    if 'side' in which: shot(cam, tag + 'side', -72, 5, 3.45)
    if 'head' in which: shot(cam, tag + 'helmet', -26, 4, .95, (0, -.02, 1.63), (820, 820), 56)
    if 'headb' in which: shot(cam, tag + 'helmet_side', 88, 3, .95, (0, 0, 1.63), (700, 700), 40); shot(cam, tag + 'helmet_quarter', 38, 16, .95, (0, 0, 1.63), (700, 700), 48); shot(cam, tag + 'helmet_front', 0, 0, .95, (0, -.02, 1.63), (700, 700), 48); shot(cam, tag + 'helmet_back', 140, 12, 1.05, (0, 0, 1.6), (700, 700), 40)
    if 'chest' in which: shot(cam, tag + 'chest', 14, 5, 1.45, (0, -.02, 1.36), (900, 900), 56)
    if 'legs' in which: shot(cam, tag + 'legs', -22, 8, 2.1, (0, 0, .5), (760, 1000), 40)
    if 'hand' in which: shot(cam, tag + 'hand', 60, 5, .9, (.27, -.02, .87), (640, 800), 40); shot(cam, tag + 'boot', 35, 18, 1.0, (.05, -.05, .14), (800, 560), 40)
    if 'seat' in which: pose(E, SEAT); shot(cam, tag + 'seated', 42, 10, 3.4, (0, -.2, 1.0), (820, 900)); pose(E, {})
    if 'hang' in which: pose(E, HANG); E['root'].location.z += .5; shot(cam, tag + 'hanging', 24, 2, 4.2, (0, -.1, 1.55), (900, 1000)); shot(cam, tag + 'hanging2', -48, 8, 4.2, (0, -.1, 1.55), (900, 1000)); E['root'].location.z -= .5; pose(E, {})

if mode == 'preview':
    BIG = build(PARTS, 'BIG'); clean(BIG); BIG.hide_render = True; E, OB = split(BIG, False); bpy.data.objects.remove(BIG); log('triangles', {o.name[2:]: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in OB}, sum(len(p.vertices) - 2 for o in OB for p in o.data.polygons))
    album(E, studio(), 'p_', os.environ.get('VIEWS', 'full,back,head,headb,chest').split(',')); log('done')

# ================================================================ BAKE AND EXPORT
def pack_glb(path, tex):
    """Blender writes plain floats; repack with 16-bit positions, byte normals and 16-bit UVs (KHR_mesh_quantization, read natively
    by three.js), merge vertices that became equal, and put in the baked pictures. Less than half the size. The scale back to
    metres sits on the mesh nodes (m_...), never on the p_ empties."""
    d = open(path, 'rb').read(); n = struct.unpack_from('<I', d, 12)[0]; g = json.loads(d[20:20 + n]); raw = d[28 + n:]; S16 = lambda x: max(-32767, min(32767, round(x * 32767)))
    def read(i): a = g['accessors'][i]; o = g['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); c = a['count']; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; f = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}[a['componentType']]; q = struct.unpack_from(f'<{c * w}{f}', raw, o); return q if w == 1 else [q[j:j + w] for j in range(0, c * w, w)]
    data = [bytearray() for _ in range(4)]; acc = []                                                # indices, positions, normals, uvs
    def put(k, b, **a): acc.append(dict(bufferView=k, byteOffset=len(data[k]), **a)); data[k].extend(b); return len(acc) - 1
    for nd in g['nodes']:
        if 'mesh' not in nd: continue
        prims = g['meshes'][nd['mesh']]['primitives']; got = [{k: read(p['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')} for p in prims]
        every = [v for q in got for v in q['POSITION']]; lo, hi = [min(v[j] for v in every) for j in range(3)], [max(v[j] for v in every) for j in range(3)]; mid = [(a + b) / 2 for a, b in zip(lo, hi)]; S = max(b - a for a, b in zip(lo, hi)) / 2; nd['translation'] = mid; nd['scale'] = [S] * 3
        for p, q in zip(prims, got):
            seen, remap = {}, []
            for a, b, c in zip(q['POSITION'], q['NORMAL'], q['TEXCOORD_0']):
                key = (*(S16((a[j] - mid[j]) / S) for j in range(3)), *(max(-127, min(127, round(x * 127))) for x in b), *(max(0, min(65535, round(x * 65535))) for x in c)); remap.append(seen.setdefault(key, len(seen)))
            ix = [remap[i] for i in read(p['indices'])]; ix = [i for t in zip(ix[::3], ix[1::3], ix[2::3]) if len(set(t)) == 3 for i in t]; K = list(seen); m = len(K)
            while len(data[0]) % 4: data[0].append(0)
            p['indices'] = put(0, struct.pack(f'<{len(ix)}H', *ix), componentType=5123, count=len(ix), type='SCALAR')
            p['attributes'] = dict(POSITION=put(1, b''.join(struct.pack('<hhhxx', *k[:3]) for k in K), componentType=5122, normalized=True, count=m, type='VEC3', min=[min(k[j] for k in K) for j in range(3)], max=[max(k[j] for k in K) for j in range(3)]),
                NORMAL=put(2, b''.join(struct.pack('<bbbx', *k[3:6]) for k in K), componentType=5120, normalized=True, count=m, type='VEC3'), TEXCOORD_0=put(3, b''.join(struct.pack('<HH', *k[6:]) for k in K), componentType=5123, normalized=True, count=m, type='VEC2'))
    out = bytearray(); views = []
    def view(b, **k):
        while len(out) % 4: out.append(0)
        views.append(dict(buffer=0, byteOffset=len(out), byteLength=len(b), **k)); out.extend(b); return len(views) - 1
    view(data[0], target=34963); [view(data[i], byteStride=s, target=34962) for i, s in ((1, 8), (2, 4), (3, 4))]
    names = list(tex); g['images'] = [{'bufferView': view(open(tex[k], 'rb').read()), 'mimeType': 'image/png' if tex[k].endswith('png') else 'image/jpeg', 'name': k} for k in names]; g['samplers'] = [{'magFilter': 9729, 'minFilter': 9987}]; g['textures'] = [{'source': i, 'sampler': 0} for i in range(len(names))]
    ti = lambda k: {'index': names.index(k)}
    for m in g['materials']:
        nm = m['name']; m.clear(); m['name'] = nm
        if nm == 'pilot': m.update(pbrMetallicRoughness={'baseColorTexture': ti('pilot_color'), 'metallicRoughnessTexture': ti('pilot_orm')}, normalTexture={**ti('pilot_normal'), 'scale': 1.0})
        else: m.update(pbrMetallicRoughness={'baseColorFactor': [.02, .02, .02, 1], 'metallicFactor': 0, 'roughnessFactor': .4}, emissiveFactor=[1, 1, 1], emissiveTexture=ti('pilot_glow'), extensions={'KHR_materials_emissive_strength': {'emissiveStrength': 1.0}})
    while len(out) % 4: out.append(0)
    g.update(accessors=acc, bufferViews=views, buffers=[{'byteLength': len(out)}], extensionsUsed=['KHR_mesh_quantization', 'KHR_materials_emissive_strength'], extensionsRequired=['KHR_mesh_quantization'])
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + bytes(out))

if mode == 'final':
    SIZE = 1024
    far = {k: V(((i % 4) * 5.0, (i // 4) * 5.0, 0)) for i, k in enumerate(SEGS)}                  # segments apart, so no joint gets a shadow it would lose when bent
    BIG = build(PARTS, 'BIG', shift=lambda p: far[p['seg']] + (V((0, 0, 0)) if p['shared'] else V((0, 0, 0)))); clean(BIG); bpy.context.view_layer.objects.active = BIG; BIG.select_set(True); bpy.ops.object.modifier_apply(modifier='w'); me = BIG.data
    nl = len(me.loops); uv = [0.0] * (nl * 2); me.uv_layers[0].data.foreach_get('uv', uv); has = [a.value for a in me.attributes['has'].data]; tex = [a.value for a in me.attributes['tex'].data]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=rad(60), island_margin=.001); bpy.ops.object.mode_set(mode='OBJECT')
    lay = me.uv_layers[0].data; new = [0.0] * (nl * 2); lay.foreach_get('uv', new)
    tri = lambda q: sum(abs((q[i].x - q[0].x) * (q[i + 1].y - q[0].y) - (q[i + 1].x - q[0].x) * (q[i].y - q[0].y)) / 2 for i in range(1, len(q) - 1))
    A3 = A2 = 0
    for p in me.polygons:
        if not has[p.index]: A3 += p.area; A2 += tri([V((new[2 * l], new[2 * l + 1])) for l in p.loop_indices])
    k = math.sqrt(A3 / A2)                                                                          # smart-projected pieces brought to metres like the unrolled ones
    for p in me.polygons:
        for l in p.loop_indices:
            if has[p.index]: new[2 * l], new[2 * l + 1] = uv[2 * l] + 3 + p.index * 0, uv[2 * l + 1] + 3
            else: new[2 * l] *= k * tex[p.index]; new[2 * l + 1] *= k * tex[p.index]
    lay.foreach_set('uv', new)
    glowing = {i for i, n in enumerate(MN) if n in GLOW}
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0018, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    lay = me.uv_layers[0].data; q = [0.0] * (nl * 2); lay.foreach_get('uv', q); log('uv packed, used', round(sum(tri([V((q[2 * l], q[2 * l + 1])) for l in p.loop_indices]) for p in me.polygons), 3), 'range', round(min(q), 3), round(max(q), 3))
    b = SC.render.bake; b.margin = 6; b.use_clear = True; cy.use_denoising = False; imgs = {}
    def target(im):
        for m in MAT.values(): t = m.node_tree.nodes.get('bake') or m.node_tree.nodes.new('ShaderNodeTexImage'); t.name = 'bake'; t.image = im; m.node_tree.nodes.active = t
    def image(k, col=False): im = imgs[k] = bpy.data.images.new('pilot_' + k, SIZE, SIZE); im.colorspace_settings.name = 'sRGB' if col else 'Non-Color'; target(im); return im
    image('normal'); cy.samples = 8; b.normal_space = 'TANGENT'; bpy.ops.object.bake(type='NORMAL'); log('baked normal')
    for kind, spp in (('color', 40), ('orm', 12)):
        image(kind, kind == 'color'); cy.samples = spp
        for m in MAT.values():
            nt = m.node_tree; p = nt.nodes['Principled BSDF']; em = nt.nodes.get('em') or nt.nodes.new('ShaderNodeEmission'); em.name = 'em'; sock = lambda s: p.inputs[s].links[0].from_socket if p.inputs[s].links else None
            if kind == 'color':
                if sock('Base Color'): nt.links.new(sock('Base Color'), em.inputs[0])
            else:
                c = nt.nodes.new('ShaderNodeCombineColor'); c.inputs[0].default_value = 1
                for s, i in (('Roughness', 1), ('Metallic', 2)):
                    if sock(s): nt.links.new(sock(s), c.inputs[i])
                nt.links.new(c.outputs[0], em.inputs[0])
            nt.links.new(em.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs[0])
        bpy.ops.object.bake(type='EMIT'); log('baked', kind)
    import numpy as np
    im = imgs['color']; a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4); s = a[..., :3]; blur = (s + np.roll(s, 1, 0) + np.roll(s, -1, 0) + np.roll(s, 1, 1) + np.roll(s, -1, 1)) / 5; a[..., :3] = np.clip(s + (s - blur) * 1.1, 0, 1); im.pixels.foreach_set(a.ravel()); im.update()
    TEXF = {}
    for k, s, ql in (('color', 1024, 73), ('orm', 512, 45), ('normal', 768, 58)):
        im = imgs[k]; im.filepath_raw = os.path.join(OUT, f'pilot_{k}.png'); im.file_format = 'PNG'; im.save()
        if s != SIZE: im.scale(s, s)
        f = TEXF['pilot_' + k] = os.path.join(OUT, f'pilot_{k}.jpg'); im.file_format = 'JPEG'; im.save(filepath=f, quality=ql, save_copy=True); log(k, os.path.getsize(f) // 1024, 'KB')
    im = bpy.data.images.new('glow', 8, 4); im.pixels = [c for y in range(4) for x in range(8) for c in [*(lambda h: [(h >> s & 255) / 255 for s in (16, 8, 0)])(GLOW['glow' if x < 4 else 'amber'][0]), 1]]; im.filepath_raw = TEXF['pilot_glow'] = os.path.join(OUT, 'pilot_glow.png'); im.file_format = 'PNG'; im.save()
    # two materials: everything painted, and the lights (their colour comes from a tiny picture: left blue, right amber)
    for p in me.polygons:
        n = MN[p.material_index]
        if n in GLOW:
            for l in p.loop_indices: lay[l].uv = (.25 if n == 'glow' else .75, .5)
    mi = [1 if p.material_index in glowing else 0 for p in me.polygons]; me.materials.clear()
    for n in ('pilot', 'pilot_glow'): me.materials.append(bpy.data.materials.new(n))
    me.polygons.foreach_set('material_index', mi)
    if 'custom_normal' in me.attributes: me.attributes.remove(me.attributes['custom_normal'])
    E, OB = split(BIG, True); bpy.data.objects.remove(BIG)
    for ob in OB:
        used = {p.material_index for p in ob.data.polygons}
        if 1 not in used: ob.data.materials.pop(index=1)
        for a in ('wpos', 'seg', 'shr', 'has', 'tex'): ob.data.attributes.remove(ob.data.attributes[a])
    for o in bpy.data.objects: o.select_set(o in OB or o in E.values())
    path = os.path.join(HERE, 'pilot.glb'); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_attributes=False, export_animations=False, export_skins=False, export_image_format='NONE'); pack_glb(path, TEXF)
    tris = sum(len(p.vertices) - 2 for o in OB for p in o.data.polygons); log('exported', tris, 'triangles', os.path.getsize(path) // 1024, 'KB')
if mode == 'check':
    # proof, in a fresh Blender: load the finished file and look at it straight, seated and hanging
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'pilot.glb'))
    for o in bpy.data.objects: o.rotation_mode = 'XYZ'
    E = {k: bpy.data.objects['p_' + k] for k in SEGS}; bpy.context.view_layer.update(); ms = [o for o in bpy.data.objects if o.type == 'MESH']
    pts = [o.matrix_world @ v.co for o in ms for v in o.data.vertices]; r3 = lambda v: (round(v.x, 3), round(v.z, 3), round(-v.y, 3))
    log('triangles', sum(len(o.data.polygons) for o in ms), 'meshes', len(ms), 'materials', sorted({m.name for o in ms for m in o.data.materials}), 'file x', *(f'{min(q):.3f}..{max(q):.3f}' for q in zip(*map(r3, pts))))
    for k in SEGS: p = E[k]; log('p_' + k, '<', p.parent and p.parent.name, 'world', r3(p.matrix_world.translation), 'local', r3(p.location), 'turned', max(abs(a) for a in p.rotation_euler) > 1e-4)
    album(E, studio(), 'g_', os.environ.get('VIEWS', 'full,back,head,headb,chest,legs,hand,seat,hang').split(',')); log('done')

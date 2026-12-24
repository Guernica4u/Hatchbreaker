# Builds our brawler mech from scratch. Run:
#   blender -b --factory-startup --python mech/mech_blend.py -- preview|final
# Metres, Z up, faces -Y (so +Z in Three.js). About 6.6 m tall. +X is the mech's own left.
# Every moving part hangs off a named joint (empty), so the game can turn arms, fingers and legs.
import bpy, bmesh, math, os, sys
from mathutils import Vector as V, Matrix as M
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
SC = bpy.context.scene
JOINTS, PARTS = {}, []
CUR = ['root']

def joint(name, pivot, parent=None):
    e = bpy.data.objects.new(name, None); e.empty_display_size = .2; SC.collection.objects.link(e)
    JOINTS[name] = (e, V(pivot), parent); CUR[0] = name
def on(name): CUR[0] = name

def emit(bm, mat, bevel=.015, seg=1, smooth=False):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(28)]
        bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(32 if smooth else 12))      # flat armour stays crisp, pistons stay smooth
    o = bpy.data.objects.new('p', me); SC.collection.objects.link(o); me.materials.append(MAT[mat])
    PARTS.append((o, CUR[0])); return o

def rot(rx=0, ry=0, rz=0): return (M.Rotation(math.radians(rz), 4, 'Z') @ M.Rotation(math.radians(ry), 4, 'Y') @ M.Rotation(math.radians(rx), 4, 'X'))
def box(mat, size, loc, r=(0, 0, 0), bevel=.015, taper=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); m = M.Translation(loc) @ rot(*r)
    for v in bm.verts:
        k = taper if v.co.z < 0 else 1
        v.co = m @ V((v.co.x * size[0] * k, v.co.y * size[1] * k, v.co.z * size[2]))
    return emit(bm, mat, bevel)
def rod(mat, a, b, r, r2=None, seg=14, bevel=.008, smooth=True):
    a, b = V(a), V(b); bm = bmesh.new(); d = b - a
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length,
                          matrix=M.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    return emit(bm, mat, bevel, 1, smooth)
def ring(mat, c, axis, r, r_in, w, seg=20, bevel=.01):
    c, axis = V(c), V(axis).normalized(); q = axis.to_track_quat('Z', 'Y').to_matrix().to_4x4(); m = M.Translation(c) @ q; bm = bmesh.new(); L = []
    for i in range(seg):
        a = 2 * math.pi * i / seg; ca, sa = math.cos(a), math.sin(a)
        L.append([bm.verts.new(m @ V((ca * R, sa * R, z))) for R, z in ((r, -w / 2), (r, w / 2), (r_in, w / 2), (r_in, -w / 2))])
    for i in range(seg):
        a, b = L[i], L[(i + 1) % seg]
        for k in range(4): bm.faces.new((a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]))
    return emit(bm, mat, bevel, 1, True)
def hose(mat, pts, r, seg=8):
    cu = bpy.data.curves.new('h', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; cu.resolution_u = 6
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for b, p in zip(s.bezier_points, pts): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    t = bpy.data.objects.new('h', cu); SC.collection.objects.link(t); me = bpy.data.meshes.new_from_object(t); bpy.data.objects.remove(t)
    me.materials.clear(); me.materials.append(MAT[mat])
    o = bpy.data.objects.new('p', me); SC.collection.objects.link(o); PARTS.append((o, CUR[0]))
    for p in me.polygons: p.use_smooth = True

BOLT = .017                                                                # size of the bolts on armour plates
class Loft:
    """Closed body through a list of rings; its faces can then be plated with .plate()."""
    def __init__(s, mat, rings, bevel=.03, make=True):
        s.r = [[V(p) for p in r] for r in rings]; n = s.n = len(rings[0]); s.c = sum((p for r in s.r for p in r), V()) / (n * len(rings))
        if not make: return
        bm = bmesh.new(); vs = [[bm.verts.new(p) for p in r] for r in s.r]
        for a, b in zip(vs, vs[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(vs[0]); bm.faces.new(vs[-1][::-1]); s.o = emit(bm, mat, bevel)
    def at(s, k, i, u, v):
        a, b, c, d = s.r[k][i], s.r[k][(i + 1) % s.n], s.r[k + 1][(i + 1) % s.n], s.r[k + 1][i]
        return a.lerp(b, u).lerp(d.lerp(c, u), v)
    def nrm(s, k, i):
        a, b, c, d = s.r[k][i], s.r[k][(i + 1) % s.n], s.r[k + 1][(i + 1) % s.n], s.r[k + 1][i]
        n = (c - a).cross(d - b).normalized(); return n if n.dot((a + b + c + d) / 4 - s.c) > 0 else -n
    def plate(s, mat, k, i, u=(.08, .92), v=(.08, .92), t=.05, ch=.03, bolts=0, cut=0, lift=0, bevel=.008):
        """Armour plate on face (k, i). cut = clipped corners (0..0.5)."""
        n = s.nrm(k, i); u0, u1 = u; v0, v1 = v
        if cut: P = [(u0 + cut, v0), (u1 - cut, v0), (u1, v0 + cut), (u1, v1 - cut), (u1 - cut, v1), (u0 + cut, v1), (u0, v1 - cut), (u0, v0 + cut)]
        else: P = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        base = [s.at(k, i, *p) + n * lift for p in P]; slab(mat, base, n, t, ch, bevel)
        if bolts:
            c = sum(base, V()) / len(base)
            for p in ([s.at(k, i, a, b) + n * lift for a in u for b in v] if not cut else base[::2]):
                q = p.lerp(c, .16) + n * t; rod('steel', q - n * .01, q + n * .009, BOLT, seg=6, bevel=0, smooth=False)
        return n
    def pt(s, k, i, u, v, h=0): return s.at(k, i, u, v) + s.nrm(k, i) * h
def slab(mat, base, n, t, ch, bevel=.008):
    c = sum(base, V()) / len(base); bm = bmesh.new()
    lo = [bm.verts.new(p - n * .03) for p in base]; hi0 = [bm.verts.new(p + n * max(t - ch, t * .4)) for p in base]
    hi = [bm.verts.new(p + n * t + (c - p).normalized() * ch) for p in base]; m = len(base)
    for A, B in ((lo, hi0), (hi0, hi)):
        for i in range(m): bm.faces.new((A[i], A[(i + 1) % m], B[(i + 1) % m], B[i]))
    bm.faces.new(lo); bm.faces.new(hi); return emit(bm, mat, bevel)
def vent(L, k, i, u, v, n=5, t=.05, mat='steel'):
    L.plate('frame', k, i, u, v, t * .6, .01)
    for j in range(n):
        a = v[0] + (v[1] - v[0]) * (j + .25) / n; L.plate(mat, k, i, (u[0] + .03, u[1] - .03), (a, a + (v[1] - v[0]) * .45 / n), t, .012, bevel=0)
def octo(cx, cy, z, hw, hd, c=.3, tilt=0):
    a, b = hw * c, hd * c
    P = [(-hw + a, -hd), (hw - a, -hd), (hw, -hd + b), (hw, hd - b), (hw - a, hd), (-hw + a, hd), (-hw, hd - b), (-hw, -hd + b)]
    return [(cx + x, cy + y, z + y * tilt) for x, y in P]          # faces: 0 front, 1 front-left(+x), 2 left(+x), 3, 4 back, 5, 6 right(-x), 7
def arc(mat, c, r, t, a0, a1, x0, x1, seg=9, flare=0, bevel=.02):
    """Curved plate around the X axis (angles from the front over the top)."""
    bm = bmesh.new(); L = []
    for i in range(seg + 1):
        a = math.radians(a0 + (a1 - a0) * i / seg); y, z = -math.cos(a), math.sin(a)
        L.append([bm.verts.new((x, c[1] + y * R, c[2] + z * R)) for x, R in ((x0, r), (x1, r - flare), (x1, r - flare - t), (x0, r - t))])
    for a, b in zip(L, L[1:]):
        for k in range(4): bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(L[0]); bm.faces.new(L[-1]); return emit(bm, mat, bevel)
def bolts(pts, n, r=.02):
    n = V(n).normalized()
    for p in pts: rod('steel', V(p) - n * .02, V(p) + n * .012, r, seg=6, bevel=0, smooth=False)
def label(txt, mat, L, k, i, u, v, size, h, spin=0):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.extrude = .003; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 2
    t = bpy.data.objects.new('t', cu); SC.collection.objects.link(t); me = bpy.data.meshes.new_from_object(t); bpy.data.objects.remove(t)
    n = L.nrm(k, i); up = (L.at(k, i, .5, 1) - L.at(k, i, .5, 0)); up = (up - n * up.dot(n)).normalized(); x = up.cross(n)
    m = M((x, up, n)).transposed().to_4x4(); m.translation = L.pt(k, i, u, v, h); me.transform(m @ M.Rotation(math.radians(spin), 4, 'Z'))
    me.materials.clear(); me.materials.append(MAT[mat]); o = bpy.data.objects.new('p', me); SC.collection.objects.link(o); PARTS.append((o, CUR[0]))
def handle(a, b, out, r=.018):
    a, b, out = V(a), V(b), V(out); rod('steel', a, a + out, r, seg=8); rod('steel', b, b + out, r, seg=8); rod('steel', a + out - (b - a).normalized() * r, b + out + (b - a).normalized() * r, r, seg=8)
def hook(p, spin):
    p = V(p); box('frame', (.16, .1, .12), p, (0, 0, spin), .015); ring('steel', p + V((0, -.1, -.05)), (1, 0, 0), .09, .05, .045, 14)
def pouch(c, s, rz):
    """Canvas pack with a flap, two straps and buckles, on the hull at c, turned rz degrees."""
    m = M.Translation(c) @ rot(0, 0, -rz); w, d, h = s
    def b(mat, size, loc, bevel, rx=0):
        o = box(mat, size, (0, 0, 0), (rx, 0, 0), bevel); o.data.transform(m @ M.Translation(loc))
    b('canvas', (w, d, h), (0, 0, 0), .05); b('canvas', (w * 1.04, d * .5, h * .4), (0, -d * .32, h * .32), .035, 6); b('canvas', (w * .8, d * .3, h * .34), (0, -d * .5, -h * .26), .03)
    for x in (-w * .28, w * .28): b('rubber', (w * .1, d * 1.2, h * 1.03), (x, -d * .02, 0), .008); b('steel', (w * .16, .025, .05), (x, -d * .63, -h * .02), .006)
def mirror_from(start, ren):
    """Copy every part made since index `start` to the other side."""
    for o, j in PARTS[start:]:
        me = o.data.copy(); me.transform(M.Scale(-1, 4, (1, 0, 0))); me.flip_normals()
        c = bpy.data.objects.new('p', me); SC.collection.objects.link(c); PARTS.append((c, ren(j)))

import random
RND = random.Random(7)
def octpoly(cx, cy, rx, rf, rb, ch=.26):
    c = min(rx, rf, rb) * ch; return [(cx - rx + c, cy - rf), (cx + rx - c, cy - rf), (cx + rx, cy - rf + c), (cx + rx, cy + rb - c), (cx + rx - c, cy + rb), (cx - rx + c, cy + rb), (cx - rx, cy + rb - c), (cx - rx, cy - rf + c)]
class Shell:
    """Flat-sided armoured body. Rows are (z, eight outline points). Armour is laid on its flat faces:
    u = degrees round it (0 front, 90 the mech's left, 180 back), v = 0 bottom to 1 top. bands = where the four corners start and end."""
    def __init__(s, rows, bands=(38, 52, 128, 142)):
        s.k = [(r[0], r[1] if isinstance(r[1], list) else octpoly(*r[1:6])) for r in rows]; a, b, c, d = bands
        s.e = [(-a, a, 0, 1), (a, b, 1, 2), (b, c, 2, 3), (c, d, 3, 4), (d, 360 - d, 4, 5), (360 - d, 360 - c, 5, 6), (360 - c, 360 - b, 6, 7), (360 - b, 360 - a, 7, 0)]
    def face(s, u):
        u = (u + s.e[0][1]) % 360 - s.e[0][1]
        return u, next(e for e in s.e if e[0] <= u <= e[1] + 1e-6)
    def base(s, u, v, e=None):
        if e is None: u, e = s.face(u)
        f = (u - e[0]) / (e[1] - e[0]); q = min(max(v, 0), 1) * (len(s.k) - 1); i = min(int(q), len(s.k) - 2); g = q - i; P = []
        for z, o in (s.k[i], s.k[i + 1]): a, b = o[e[2]], o[e[3]]; P.append(V((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, z)))
        return P[0].lerp(P[1], g)
    def nrm(s, u, v, e=None):
        if e is None: u, e = s.face(u)
        n = len(s.k) - 1; i = min(int(min(max(v, 0), 1) * n + 1e-6), n - 1); a, b = (i + .02) / n, (i + .98) / n
        return (s.base(e[1], a, e) - s.base(e[0], a, e)).cross(s.base(u, b, e) - s.base(u, a, e)).normalized()
    def at(s, u, v, h=0, e=None): return s.base(u, v, e) + s.nrm(u, v, e) * h
    def frame(s, u, v, h=0):
        n = s.nrm(u, v); up = V((0, 0, 1)); up = (up - n * up.dot(n)).normalized(); m = M((up.cross(n), up, n)).transposed().to_4x4(); m.translation = s.at(u, v, h); return m
    def patch(s, mat, u0, u1, v0, v1, h=0, t=.06, cut=.0, bevel=.006, c=.1):
        if u1 - u0 > 120:                                    # wraps several faces: one flat piece per face
            for e in s.e:
                for k in (0, 360):
                    a, b = max(u0, e[0] + k), min(u1, e[1] + k)
                    if b - a > 1: s.patch(mat, a, b, v0, v1, h, t, 0, 0)
            return
        mid, e = s.face((u0 + u1) / 2); sh = mid - (u0 + u1) / 2; u0, u1 = max(u0 + sh, e[0] + .4), min(u1 + sh, e[1] - .4)
        n = len(s.k) - 1; vs_ = lambda a, b: [a] + [i / n for i in range(1, n) if a + .01 < i / n < b - .01] + [b]; bm = bmesh.new(); G = [[], []]
        us = [0, c, 1 - c, 1] if cut else [0, 1]
        for g, d in ((0, h), (1, h + t)):
            for f in us:
                k = cut * .6 if cut and f in (0, 1) else 0; vv = vs_(v0, v1); vv[0] += (v1 - v0) * k; vv[-1] -= (v1 - v0) * k; vv = [min(max(x, vv[0]), vv[-1]) for x in vv]
                G[g].append([bm.verts.new(s.at(u0 + (u1 - u0) * f, x, d, e)) for x in vv])
        nu, nv = len(us) - 1, len(G[0][0]) - 1; F = lambda *q: bm.faces.new(q)
        for i in range(nu):
            for j in range(nv):
                for g in G: F(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])
            for j in (0, nv): F(G[0][i][j], G[0][i + 1][j], G[1][i + 1][j], G[1][i][j])
        for i in (0, nu):
            for j in range(nv): F(G[0][i][j], G[0][i][j + 1], G[1][i][j + 1], G[1][i][j])
        return emit(bm, mat, bevel)
    def size(s, u0, u1, v0, v1): u, e = s.face((u0 + u1) / 2); d = (u1 - u0) / 2; return (s.base(u + d, (v0 + v1) / 2, e) - s.base(u - d, (v0 + v1) / 2, e)).length, (s.base(u, v1, e) - s.base(u, v0, e)).length
    def armor(s, mat, u0, u1, v0, v1, h=0, t=.06, cut=.12, inset=1, bolt=1):
        """Main plate, then broken up into small bolted sub-panels at slightly different heights."""
        mid, e = s.face((u0 + u1) / 2); sh = mid - (u0 + u1) / 2; u0, u1 = max(u0 + sh, e[0] + .4), min(u1 + sh, e[1] - .4)
        s.patch(mat, u0, u1, v0, v1, h, t, cut); du, dv = u1 - u0, v1 - v0
        if inset: s.split(mat, u0 + du * .07, u1 - du * .07, v0 + dv * (.09 + cut * .4), v1 - dv * (.09 + cut * .4), h + t, 1)
        if bolt:
            for a in (.035, .965):
                for b in (.28, .5, .72): s.dot('steel', u0 + du * a, v0 + dv * b, h + t, .011, .008)
    def split(s, mat, u0, u1, v0, v1, h, depth):
        w, l = s.size(u0, u1, v0, v1)
        if depth and max(w, l) > .26 and (depth > 1 or RND.random() < .6):
            k = RND.uniform(.3, .7); g = .016
            if w > l * RND.uniform(.75, 1.3): m = u0 + (u1 - u0) * k; g *= (u1 - u0) / w; s.split(mat, u0, m - g / 2, v0, v1, h, depth - 1); s.split(mat, m + g / 2, u1, v0, v1, h, depth - 1)
            else: m = v0 + (v1 - v0) * k; g *= (v1 - v0) / l; s.split(mat, u0, u1, v0, m - g / 2, h, depth - 1); s.split(mat, u0, u1, m + g / 2, v1, h, depth - 1)
            return
        r = RND.random(); d = RND.choice((.008, .014, .022)); du, dv = u1 - u0, v1 - v0
        if min(w, l) < .05: return
        if r < .1 and l > .09: return s.vent(u0, u1, v0, v1, h, max(2, int(l / .045)))
        s.patch('sand' if r > .965 else 'primer' if r > .91 else mat, u0, u1, v0, v1, h - .004, d, .16 if min(w, l) > .12 and r < .6 else 0, .004)
        if min(w, l) > .09:
            for a in (.1, .9):
                for b in (.12, .88): s.dot('steel', u0 + du * a, v0 + dv * b, h + d - .004, .008, .006)
        if r < .3: s.box('frame', (w * .35, .03, .02), u0 + du * .5, v0 + dv * .3, h + d, .004)
        elif r < .42: s.dot('frame', u0 + du * .5, v0 + dv * .5, h + d - .004, min(w, l) * .17, .012)
        elif r < .5 and w > .16: s.grab(u0 + du * .5, v0 + dv * .5, w * .5, h + d)
        elif r < .58:
            for q in (.3, .42, .54): s.box('sand', (w * .1, l * .3, .003), u0 + du * q, v0 + dv * .5, h + d - .003, 0, 20)
    def dot(s, mat, u, v, h, r, l):
        m = s.frame(u, v, h); return rod(mat, m @ V((0, 0, -.01)), m @ V((0, 0, l)), r, seg=5 if r < .03 else 8, bevel=0, smooth=False)
    def box(s, mat, size, u, v, h=0, bevel=.012, spin=0):
        o = box(mat, size, (0, 0, 0), (0, 0, spin), bevel); o.data.transform(s.frame(u, v, h)); return o
    def vent(s, u0, u1, v0, v1, h, n=5):
        s.patch('frame', u0, u1, v0, v1, h - .004, .012, 0, 0); w = (u1 - u0) * .07
        for j in range(n): a = v0 + (v1 - v0) * (j + .22) / n; s.patch('steel', u0 + w, u1 - w, a, a + (v1 - v0) * .45 / n, h, .032, 0, 0)
    def grab(s, u, v, w=.3, h=0, spin=0):
        m = s.frame(u, v, h) @ M.Rotation(math.radians(spin), 4, 'Z'); f = lambda x, z: m @ V((x, 0, z))
        for a, b in (((-w / 2, -.02), (-w / 2, .055)), ((w / 2, -.02), (w / 2, .055)), ((-w / 2 - .01, .055), (w / 2 + .01, .055))): rod('steel', f(*a), f(*b), .011, seg=6, bevel=0)
    def text(s, txt, mat, u, v, size, h, spin=0):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.extrude = .003; cu.align_x = cu.align_y = 'CENTER'; cu.resolution_u = 2
        t = bpy.data.objects.new('t', cu); SC.collection.objects.link(t); me = bpy.data.meshes.new_from_object(t); bpy.data.objects.remove(t); me.transform(s.frame(u, v, h) @ M.Rotation(math.radians(spin), 4, 'Z'))
        me.materials.clear(); me.materials.append(MAT[mat]); o = bpy.data.objects.new('p', me); SC.collection.objects.link(o); PARTS.append((o, CUR[0]))
def skin(mat, prof, x0, x1, t, gap=.012, flare=0, sub=None):
    """Bent plate made of flat strips: prof is a list of (y, z) points, spanning x0..x1."""
    c = sum((V((0, *p)) for p in prof), V()) / len(prof)
    for k, (a, b) in enumerate(zip(prof, prof[1:])):
        a, b = V((0, *a)), V((0, *b)); d = (b - a).normalized() * gap; a, b = a + d, b - d; n = V((1, 0, 0)).cross(b - a).normalized(); n = n if n.dot((a + b) / 2 - c) > 0 else -n
        q = lambda x0, x1, f0, f1, h: [a.lerp(b, f0) + V((x0, 0, 0)) + n * h, a.lerp(b, f0) + V((x1, 0, 0)) + n * h, a.lerp(b, f1) + V((x1, 0, 0)) + n * h, a.lerp(b, f1) + V((x0, 0, 0)) + n * h]
        slab(mat, q(x0, x1, 0, 1, 0), n, t, .012, .005); w = x1 - x0
        for i, (f0, f1) in enumerate(((.08, .5), (.55, .92)) if (b - a).length > .3 else ((.1, .9),)):
            m = x0 + w * RND.uniform(.35, .65)
            for g0, g1 in ((x0 + w * .07, m - .008), (m + .008, x1 - w * .07)): slab(RND.choice((mat, mat, mat, mat, 'primer', 'sand')), q(g0, g1, f0, f1, t), n, RND.choice((.01, .018, .026)), .008, .003)
        bolts([a.lerp(b, f) + V((x, 0, 0)) + n * t for f in (.06, .94) for x in (x0 + .03, x1 - .03)], n, .011)

KIND = os.environ.get('MECH', '')                                       # '' is the first mech, 'light' the light one: its parts are in mech_light.py
from mech_look import make_materials, NEW, SPEC
MAT = make_materials(NEW, .5) if KIND else make_materials()
def run(f): exec(compile(open(os.path.join(HERE, f), encoding='utf-8').read(), f, 'exec'), globals())
NAME = 'mech_' + KIND if KIND else 'mech'
run(NAME + '.py' if KIND else 'mech_parts.py')

# ---------- proportions: longer shins and thighs, everything above moves up ----------
def stretch(z): return z + .56 * min(1, max(0, (z - 1.05) / .5)) + .44 * min(1, max(0, (z - 2.62) / .5))
LEG = ('hip', 'knee', 'ankle'); ARM = ('shoulder', 'elbow', 'wrist', 'finger', 'thumb', 'ram')   # arms sit .35 higher on the tall torso
for o, j in PARTS if not KIND else ():
    wide = -.03 if j.startswith(LEG) else -.16 if j.startswith(ARM) else 0; side = 1 if j.endswith('L') else -1      # broader hips and shoulders
    for v in o.data.vertices: v.co.x += wide * side; v.co.z = stretch(v.co.z) if j.startswith(LEG) else v.co.z + (1.28 if j.startswith(ARM) else 1.0)
for k, (e, p, par) in list(JOINTS.items()):
    if k != 'root' and not KIND: JOINTS[k] = (e, V((p.x + (-.03 if k.startswith(LEG) else -.16 if k.startswith(ARM) else 0) * (1 if k.endswith('L') else -1), p.y, stretch(p.z) if k.startswith(LEG) else p.z + (1.28 if k.startswith(ARM) else 1.0))), par)

# ---------- join parts per joint, hang them on the joints ----------
for name, (e, piv, par) in JOINTS.items():
    objs = [o for o, j in PARTS if j == name]
    for o in objs: o.data.transform(M.Translation(-piv))
    e.location = piv - (JOINTS[par][1] if par else V())
    if par: e.parent = JOINTS[par][0]
    if not objs: continue
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, object=objs[0]): bpy.ops.object.join()
    objs[0].name = objs[0].data.name = 'mesh_' + name.replace('.', '_'); objs[0].parent = e
MESHES = [o for o in bpy.data.objects if o.type == 'MESH']
print('MECH tris', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in MESHES), 'meshes', len(MESHES))
mode = (sys.argv + ['preview'])[sys.argv.index('--') + 1] if '--' in sys.argv else 'preview'
exec(compile(open(os.path.join(HERE, 'mech_output.py')).read(), 'mech_output.py', 'exec'))

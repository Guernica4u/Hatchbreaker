# The light mech: a long smooth-nosed head with an upright slit eye on a bent-rubber waist, lift jets behind, framed round shoulders, thin girder limbs with a big drum at
# every joint, and four-part legs (short thigh, shank going back, long lower leg) on dark sprung skids. Built at its real size and place.
run('mech_shared.py')
import json
same = lambda j: j; swap = lambda j: j.replace('.L', '.R')
BACK = .17                                                                 # how far the upper body sits behind the hips
STAND = {'torso': (2, 0, -4), 'shoulder.L': (-5, -5, 0), 'elbow.L': (-9, 0, 0), 'shoulder.R': (9, 5, 0), 'elbow.R': (-16, 0, 0), 'hip.L': (8, -3, 5), 'knee.L': (-4, 0, 0), 'hock.L': (4, 0, 0), 'ankle.L': (-8, 3, 0), 'hip.R': (-20, 5, -8), 'knee.R': (12, 0, 0), 'hock.R': (6, 0, 0), 'ankle.R': (2, -5, 0)}
# ---------- helpers
BOLT = .0095; GR = random.Random(5)
BIG = 1.14                                                                 # how thick the limb armour is
def cover(L, mat, ks, sides, t=.07, gap=.03, h=0, bevel=.007, cut=0):
    """One bent armour plate laid over several faces of a body, with a clean seam all round. cut = clipped corners, metres."""
    n = L.n; a, b = ks; P = [[L.r[k][(i) % n].copy() for i in range(sides[0], sides[1] + 2)] for k in range(a, b + 2)]; F = [[L.nrm(k, i % n) for i in range(sides[0], sides[1] + 1)] for k in range(a, b + 1)]
    R_, C = len(P), len(P[0]); N = [[sum((F[r][c] for r in (y - 1, y) for c in (x - 1, x) if 0 <= r < R_ - 1 and 0 <= c < C - 1), V()).normalized() for x in range(C)] for y in range(R_)]
    Q = [[p.copy() for p in r] for r in P]; pull = lambda p, q, m: p + (q - p) * min(.45, m / max((q - p).length, 1e-4))
    for y in range(R_): Q[y][0] = pull(P[y][0], P[y][1], gap); Q[y][-1] = pull(P[y][-1], P[y][-2], gap)
    U = [[p.copy() for p in r] for r in Q]
    for x in range(C): Q[0][x] = pull(U[0][x], U[1][x], gap + (cut if x in (0, C - 1) else 0)); Q[-1][x] = pull(U[-1][x], U[-2][x], gap + (cut if x in (0, C - 1) else 0))
    bm = bmesh.new(); G = [[[bm.verts.new(Q[y][x] + N[y][x] * d) for x in range(C)] for y in range(R_)] for d in (h - .02, h + t)]
    for g in G:
        for y in range(R_ - 1):
            for x in range(C - 1): bm.faces.new((g[y][x], g[y][x + 1], g[y + 1][x + 1], g[y + 1][x]))
    e = [(0, x) for x in range(C)] + [(y, C - 1) for y in range(1, R_)] + [(R_ - 1, x) for x in range(C - 2, -1, -1)] + [(y, 0) for y in range(R_ - 2, 0, -1)]
    for p, q in zip(e, e[1:] + e[:1]): bm.faces.new((G[0][p[0]][p[1]], G[0][q[0]][q[1]], G[1][q[0]][q[1]], G[1][p[0]][p[1]]))
    return emit(bm, mat, bevel)
def frame_at(a, b):
    a, b = V(a), V(b); z = (b - a).normalized(); x = (V((1, 0, 0)) - z * z.x).normalized(); y = z.cross(x); y = y if y.y > 0 else -y; return a, b, x, y, z
def at(a, b, t, x=0, y=0): a, b, X, Y_, Z_ = frame_at(a, b); return a.lerp(b, t) + X * x + Y_ * y
def beam(mat, a, b, prof, c=.28, bevel=.016):
    """Eight-sided body along a bone. prof = (how far along, half width, half depth[, shift out, shift back])."""
    a, b, X, Y_, Z_ = frame_at(a, b); l = (b - a).length
    return Loft(mat, [[a + Z_ * (q[0] * l) + X * (p[0] + (q[3] if len(q) > 3 else 0)) + Y_ * (p[1] + (q[4] if len(q) > 4 else 0)) for p in octo(0, 0, 0, q[1] * BIG, q[2] * BIG, c)] for q in prof], bevel)
def hub(p, r, w, out=1, mat='paint'):
    """Hard-edged joint: eight-sided housing with a stepped face, bolts and a square key."""
    x, y, z = p; f = x + out * w / 2; o = lambda m, a, b, R1, R2=None, n=8: rod(m, (a, y, z), (b, y, z), R1, R2, seg=n, bevel=.01, smooth=False)
    o('frame', x - w / 2, x + w / 2, r * .9); o(mat, x - w * .36, x + w * .36, r); o(mat, f - out * .015, f + out * .03, r * .86, r * .8); o('primer', f, f + out * .042, r * .62); o('frame', f, f + out * .055, r * .4, None, 6)
    box('steel', (.03, r * .3, r * .3), (f + out * .06, y, z), (45, 0, 0), .006); bolts([(f + out * .03, y + math.cos(q) * r * .71, z + math.sin(q) * r * .71) for q in (i * math.pi / 4 for i in range(8))], (out, 0, 0), .012)
    o('primer', x - out * w / 2, x - out * (w / 2 + .03), r * .7)
def rail(pts, r=.018, mat='steel'):
    pts = [V(p) for p in pts]
    for a, b in zip(pts, pts[1:]): d = (b - a).normalized() * r * .6; rod(mat, a - d, b + d, r, seg=8, bevel=0)
def skinned(L, ks, sides, mat='paint', depth=1, **kw):
    for k in ks:
        for i in sides: dress(L, k, i, mat, depth=depth, **kw)
def fine(L, k, i, u=(.05, .95), v=(.05, .95), h=0, mat='paint', depth=3, least=.13):
    """Breaks a face into small uneven panels at slightly different heights and works some of them up: louvres, latches, slots, rivets, stencils."""
    W = (L.at(k, i, 1, .5) - L.at(k, i, 0, .5)).length; D = (L.at(k, i, .5, 1) - L.at(k, i, .5, 0)).length; n = L.nrm(k, i); g = .0075
    def put(m, uu, vv, t, lift, **kw): return L.plate(m, k, i, uu, vv, t, min(.003, t * .4), lift=h + lift, bevel=.0015 if t > .005 and m not in ('steel', 'frame') else 0, **kw)
    def cell(a, b, c, d, q):
        w, l = (b - a) * W, (d - c) * D
        if q and max(w, l) > least * 1.6:
            f = GR.uniform(.28, .72)
            if w > l * GR.uniform(.7, 1.3): m_ = a + (b - a) * f; cell(a, m_ - g / W / 2, c, d, q - 1); cell(m_ + g / W / 2, b, c, d, q - 1)
            else: m_ = c + (d - c) * f; cell(a, b, c, m_ - g / D / 2, q - 1); cell(a, b, m_ + g / D / 2, d, q - 1)
            return
        if min(w, l) < .045: return
        r = GR.random() * (1 if min(w, l) > .1 else 2.2); t = GR.choice((.006, .009, .013)); put('sand' if .93 < r < 1 else 'primer' if .89 < r < .93 else mat, (a, b), (c, d), t, 0); P = lambda x, y: L.at(k, i, a + (b - a) * x, c + (d - c) * y) + n * (h + t); U = lambda x0, x1: (a + (b - a) * x0, a + (b - a) * x1); Q = lambda y0, y1: (c + (d - c) * y0, c + (d - c) * y1)
        if min(w, l) > .055: bolts([P(x, y) for x in (.1, .9) for y in (.12, .88)], n, .0065)
        if r < .13 and min(w, l) > .1:
            c_ = max(3, int(l * .6 / .022)); put('frame', U(.16, .84), Q(.2, .8), .004, t)
            for j in range(c_): put('steel', U(.2, .8), Q(.22 + .56 * j / c_, .22 + .56 * (j + .45) / c_), .013, t)
        elif r < .19: box('frame', (.05, .012, .02), P(.5, .5), (0, 0, 0), .002)
        elif r < .27 and min(w, l) > .06: put(mat, U(.22, .78), Q(.24, .76), .012, t, cut=.12 * min(b - a, d - c))
        elif r < .46:
            for x in (.3, .5, .7): rod('steel', P(x, .5) - n * .004, P(x, .5) + n * .006, .008, seg=6, bevel=0)
        elif r < .54 and l > .1: put('oxide', U(.12, .88), Q(.08, .16), .003, t)
    cell(u[0], u[1], v[0], v[1], depth)
def stripe(L, k, i, u, v, h, mat='oxide'): L.plate(mat, k, i, u, v, .008, .002, lift=h, bevel=.001)
def chevrons(L, k, i, u, v, h, n=5):
    w = (u[1] - u[0]) / n
    for j in range(n):
        n_ = L.nrm(k, i); P = [L.at(k, i, u[0] + w * (j + a), v[0] + (v[1] - v[0]) * b) + n_ * h for a, b in ((0, 0), (.45, 0), (.95, 1), (.5, 1))]; slab('oxide' if j % 2 == 0 else 'primer', P, n_, .006, .001, 0)

# ---------- helpers for this body
HC = V((0, -.1, 6.3))
def norm_(P):
    n = V()
    for a, b in zip(P, P[1:] + P[:1]): n += (a - HC).cross(b - HC)
    return n.normalized()
def pan(mat, pts, t=.05, gap=.012, mid=None, bev=.007, lift=0):
    """One flat armour plate through any corner points, pulled in a little so a seam shows. mid = a point it must face away from."""
    P = [V(p) for p in pts]; c = sum(P, V()) / len(P); n = norm_(P); n = n if n.dot(c - (HC if mid is None else V(mid))) > 0 else -n
    Q = [p + ((P[i - 1] - p).normalized() + (P[(i + 1) % len(P)] - p).normalized()) * gap * .8 + n * lift for i, p in enumerate(P)]; slab(mat, Q, n, t, min(.012, t * .4), bev if t > .012 else 0); return Q, n
def sheet(mat, rows, t=.05, gap=.012, bev=.007):
    """One bent plate down several rows of (left, right) points, with no seam across it."""
    R_ = [[V(p) for p in r] for r in rows]; F = [norm_([a[0], a[1], b[1], b[0]]) for a, b in zip(R_, R_[1:])]; F = [n if n.dot(sum(a + b, V()) / 4 - HC) > 0 else -n for n, a, b in zip(F, R_, R_[1:])]
    N_ = [(F[max(0, i - 1)] + F[min(len(F) - 1, i)]).normalized() for i in range(len(R_))]; Q = []
    for i, (a, b) in enumerate(R_):
        w = (b - a).normalized() * gap; e = (R_[1][0] - R_[0][0]).normalized() * gap if i == 0 else (R_[-2][0] - R_[-1][0]).normalized() * gap if i == len(R_) - 1 else V(); Q.append((a + w + e, b - w + e))
    bm = bmesh.new(); G = [[[bm.verts.new(p + N_[i] * d) for p in r] for i, r in enumerate(Q)] for d in (-.03, t)]; m = len(Q) - 1
    for g in G:
        for i in range(m): bm.faces.new((g[i][0], g[i][1], g[i + 1][1], g[i + 1][0]))
    for i in range(m):
        for j in (0, 1): bm.faces.new((G[0][i][j], G[0][i + 1][j], G[1][i + 1][j], G[1][i][j]))
    for i in (0, m): bm.faces.new((G[0][i][0], G[0][i][1], G[1][i][1], G[1][i][0]))
    emit(bm, mat, bev); return Q, F
def grow(i0, i1, c, k):
    """Scale parts i0 to i1 evenly about a point."""
    for o, _ in PARTS[i0:i1]: o.data.transform(M.Translation(c) @ M.Scale(k, 4) @ M.Translation(-V(c)))
def fatten(i0, a, b, k):
    """Thicken every part made since i0 round the line of its bone, leaving lengths alone."""
    a, b = V(a), V(b); z = (b - a).normalized()
    for o, _ in PARTS[i0:]:
        for v in o.data.vertices: p = a + z * (v.co - a).dot(z); v.co = p + (v.co - p) * k
def quad(a, b, c, d):
    """Point finder on a four-cornered face: u from a to b, v from a to d."""
    a, b, c, d = V(a), V(b), V(c), V(d); return lambda u, v: a.lerp(b, u).lerp(d.lerp(c, u), v)
def rivets(a, b, n, out, r=.009):
    a, b = V(a), V(b); bolts([a.lerp(b, (i + .5) / n) for i in range(n)], out, r)
def both_(f): f(lambda x, y, z: V((x, y, z)), 1); f(lambda x, y, z: V((-x, y, z)), -1)
def on_plate(mat, q, uv, n, h, t=.008): slab(mat, [q(*p) + n * h for p in uv], n, t, .002, 0)
def drum(p, r, w, face='mid', fr=.72, out=1, ribs=3, body='frame'):
    """Big joint: a dark drum with a flat dial sunk in its outer end."""
    x, y, z = p; f = x + out * w / 2; o = lambda m, a, b, R1, R2=None, n=28, sm=True: rod(m, (a, y, z), (b, y, z), R1, R2, seg=n, bevel=.008, smooth=sm)
    o(body, x - w / 2, x + w / 2, r * .93)
    for q in range(ribs): ring('primer', (x + out * (-.36 + q * .22) * w, y, z), (1, 0, 0), r, r * .85, w * .14, 28, .006)
    ring('primer', (f - out * .02, y, z), (1, 0, 0), r, r * .8, .07, 28, .01); ring('steel', (f + out * .006, y, z), (1, 0, 0), r * .82, r * .77, .02, 28, .003); o(face, f - out * .04, f + out * .012, r * fr)
    if face == 'mid':
        ring('frame', (f + out * .013, y, z), (1, 0, 0), r * .5, r * .44, .008, 28, 0); o('frame', f, f + out * .03, r * .16, None, 6, False); bolts([(f + out * .012, y + math.cos(q) * r * .6, z + math.sin(q) * r * .6) for q in (i * math.pi / 4 for i in range(8))], (out, 0, 0), .01)
    else: ring('primer', (f + out * .014, y, z), (1, 0, 0), r * fr * .72, r * fr * .64, .008, 28, 0); bolts([(f + out * .012, y + math.cos(q) * r * fr * .86, z + math.sin(q) * r * fr * .86) for q in (.8, 2.4, 3.9, 5.5)], (out, 0, 0), .012)
    o('primer', x - out * w / 2, x - out * (w / 2 + .03), r * .6)
def strip(mat, a, b, t0, t1, x, y, w, d, taper=.8, c=.3, m=.1):
    m = (t1 - t0) * m; return beam(mat, a, b, [(t0, w * taper, d * taper, x, y), (t0 + m, w, d, x, y), (t1 - m, w, d, x, y), (t1, w * taper, d * taper, x, y)], c, .007)
def bones(a, b, w, d, r=.03, t0=.04, t1=.96):
    beam('frame', a, b, [(t0, w * .7, d * .7), (t1, w * .65, d * .65)], bevel=.008)
    for s in (-1, 1): rod('frame', at(a, b, t0, s * w, d * .5), at(a, b, t1, s * w * .9, d * .4), r, seg=8, bevel=0)
def truss(L, k, i, n=5, m=.12, h=0):
    """A sunk channel down one face with cross bars in it, like the inside of a pressed girder."""
    L.plate('frame', k, i, (.28, .72), (m, 1 - m), .006, .001, bevel=0)
    for j in range(1, n + 1): v = m + (1 - 2 * m) * j / (n + 1); L.plate('primer', k, i, (.26, .74), (v - .012, v + .012), .014, .002, bevel=0)
def cross_box(L, k, i, u=(.14, .86), v=(.2, .8), h=.0):
    N_ = L.nrm(k, i); L.plate('paint', k, i, u, v, .022, .006, lift=h, bevel=.003); p = lambda a, b: L.at(k, i, u[0] + (u[1] - u[0]) * a, v[0] + (v[1] - v[0]) * b) + N_ * (h + .024)
    L.plate('sand', k, i, (u[0] + .12, u[1] - .12), (v[0] + .1, v[1] - .1), .008, .002, lift=h + .022, bevel=.001)
    bolts([p(a, b) for a in (.1, .9) for b in (.08, .92)], N_, .009)
def dots(mat, m, w, h, t=.03, r=None):
    """Small plate with four dark round studs, laid on the frame m (x across, y up, z out)."""
    P = [m @ V(p) for p in ((-w * .8, -h, 0), (w * .8, -h, 0), (w, -h * .7, 0), (w, h * .8, 0), (w * .8, h, 0), (-w * .8, h, 0), (-w, h * .8, 0), (-w, -h * .7, 0))]; n = (m.to_3x3() @ V((0, 0, 1))).normalized(); slab(mat, P, n, t, .008, .005); r = r or min(w, h) * .26
    c = sum(P, V()) / len(P); slab('sand', [c + (p - c) * .7 + n * t for p in P], n, .01, .003, .002); bolts([m @ V((a * w, b * h, t)) for a in (-.8, .8) for b in (-.7, .7)], n, .009)
def facing(p, n, up=(0, 0, 1)):
    n = V(n).normalized(); u = V(up); u = (u - n * u.dot(n)).normalized(); m = M((u.cross(n), u, n)).transposed().to_4x4(); m.translation = V(p); return m
def hazard(q, n, h, k=6, mat='yellow', u=(.05, .95), v=(.2, .8)):
    for j in range(k): a = u[0] + (u[1] - u[0]) * j / k; w = (u[1] - u[0]) / k; on_plate(mat, q, [(a, v[0]), (a + w * .45, v[0]), (a + w * .95, v[1]), (a + w * .5, v[1])], n, h, .004)
def say(txt, mat, p, n, size, up=(0, 0, 1)):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.extrude = .003; cu.align_x = cu.align_y = 'CENTER'; cu.resolution_u = 2; t = bpy.data.objects.new('t', cu); SC.collection.objects.link(t); me = bpy.data.meshes.new_from_object(t); bpy.data.objects.remove(t)
    me.transform(facing(p, n, up)); me.materials.clear(); me.materials.append(MAT[mat]); o = bpy.data.objects.new('p', me); SC.collection.objects.link(o); PARTS.append((o, CUR[0]))

# ===== pelvis: a white turntable on a dark bucket, with a tow loop hanging under it
joint('root', (0, 0, 0)); joint('pelvis', (0, 0, 4.42), 'root')
rod('paint', (0, .06, 4.62), (0, .06, 4.72), .55, seg=32, bevel=.015); rod('steel', (0, .06, 4.72), (0, .06, 4.745), .5, seg=32, bevel=.006); rod('primer', (0, .06, 4.74), (0, .06, 4.77), .43, seg=32, bevel=.006); rod('frame', (0, .06, 4.52), (0, .06, 4.63), .46, seg=32, bevel=.01)
for a in range(0, 360, 45): q = math.radians(a + 20); box('primer', (.09, .03, .035), (math.cos(q) * .55, .06 + math.sin(q) * .55, 4.67), (0, 0, a + 110), .004)
PB = Loft('frame', [octo(0, .0, 3.88, .17, .2), octo(0, .0, 4.1, .34, .36), octo(0, .02, 4.4, .4, .42), octo(0, .04, 4.56, .36, .38)], .014)
for i in range(8): PB.plate('primer', 1, i, (.06, .94), (.05, .95), .035, .01, bolts=1); PB.plate('primer', 0, i, (.08, .92), (.1, .92), .025, .008)
PB.plate('primer', 1, 0, (.12, .88), (.12, .86), .065, .012, cut=.14, bolts=1); PB.plate('frame', 1, 0, (.3, .7), (.5, .78), .075, .008); PB.plate('yellow', 0, 0, (.35, .65), (.55, .62), .03, .002, bevel=0)
rod('steel', (-.74, .02, 4.36), (.74, .02, 4.36), .14, seg=16); rod('rubber', (-.52, .02, 4.36), (.52, .02, 4.36), .2, seg=16)
for s in (-1, 1): rail([(s * .16, -.2, 3.98), (s * .15, -.26, 3.75), (s * .07, -.26, 3.52)], .017)
rod('primer', (-.1, -.26, 3.5), (.1, -.26, 3.5), .05, seg=12, bevel=.008); box('primer', (.5, .12, .34), (0, .44, 4.34), (-8, 0, 0), .02); rail([(-.3, .5, 4.3), (-.26, .72, 4.34), (.26, .72, 4.34), (.3, .5, 4.3)], .02)
st = len(PARTS); hose('rubber', [(.3, .3, 4.56), (.56, .42, 4.46), (.6, .2, 4.3)], .028); hose('oxide', [(.24, .36, 4.56), (.48, .5, 4.42), (.58, .28, 4.28)], .015); rod('primer', (.36, -.22, 4.36), (.56, -.2, 4.36), .07, seg=12); mirror_from(st, same)

# ===== waist: a stack of bent rubber blocks
joint('torso', (0, .04, 4.76), 'pelvis')
Loft('frame', [octo(0, .08, 4.74, .24, .26), octo(0, .08, 5.2, .27, .3)], .01)
for i in range(6):
    z = 4.82 + i * .072; w = .3 + .012 * i; pris('rubber', [(-w, z), (-w * .45, z), (0, z - .07), (w * .45, z), (w, z), (w, z + .05), (w * .45, z + .05), (0, z - .02), (-w * .45, z + .05), (-w, z + .05)], -.24, .4, .012, 'y', .005)
st = len(PARTS); ram((.38, .3, 5.2), (.36, .28, 4.74), .05); hose('oxide', [(.34, .4, 5.2), (.46, .44, 4.98), (.38, .38, 4.74)], .016); hose('rubber', [(.38, .04, 5.2), (.46, .06, 4.96), (.38, .08, 4.74)], .026); mirror_from(st, same)

HULL0 = len(PARTS)
# ===== head: a long smooth-nosed hull. Curved armour sweeps down from a flat roof to a narrow face, a bent louvre frame closes each cheek, a red
# slash runs from the back of the roof down under the louvre and through a separate jaw. The eye is one upright slit in a square armoured block.
class Flat(Loft):
    """Lets the panel tools work on one loose plate."""
    def __init__(s, Q, n): s.q = quad(*Q); s.n_ = n
    def at(s, k, i, u, v): return s.q(u, v)
    def nrm(s, k, i): return s.n_
def curve(P, n=11):
    """Smooth line through a few points, sampled n times."""
    P = [V(p) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for i in range(n):
        t = i / (n - 1) * (len(P) - 3); k = min(int(t), len(P) - 4); t -= k; a, b, c, d = P[k:k + 4]; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out
def bent(P, n=11):
    """Like curve(), but straight between the points, for a hard kink."""
    P = [V(p) for p in P]; m = len(P) - 1; return [P[min(int(i / (n - 1) * m), m - 1)].lerp(P[min(int(i / (n - 1) * m), m - 1) + 1], i / (n - 1) * m - min(int(i / (n - 1) * m), m - 1)) for i in range(n)]
class Skin:
    """Curved armour between two lines: u from the first line to the second, v along them."""
    def __init__(s, a, b): s.a, s.b = a, b
    def at(s, u, v): m = len(s.a) - 1; t = min(max(v, 0), 1) * m; k = min(int(t), m - 1); t -= k; return s.a[k].lerp(s.a[k + 1], t).lerp(s.b[k].lerp(s.b[k + 1], t), u)
    def nrm(s, u, v):
        n = (s.at(1, v) - s.at(0, v)).cross(s.at(u, min(1, v + .04)) - s.at(u, max(0, v - .04))).normalized(); return n if n.dot(s.at(u, v) - HC) > 0 else -n
    def lay(s, mat, u0, u1, v0, v1, h=0, t=.05, gap=.009, n=10, bev=.006):
        """A plate on it. u0 and u1 may change with v."""
        f = lambda q, v: q(v) if callable(q) else q; R_ = [v0 + (v1 - v0) * i / (n - 1) for i in range(n)]; G = [[], []]; bm = bmesh.new()
        for i, v in enumerate(R_):
            a, b = f(u0, v), f(u1, v); pa, pb = s.at(a, v), s.at(b, v); w = (pb - pa); w = w.normalized() * min(gap, w.length * .4); e = V() if 0 < i < n - 1 else (s.at(a, R_[1]) - s.at(a, R_[0])).normalized() * gap * (1 if i == 0 else -1); m = [pa.lerp(pb, q) for q in (0, .33, .67, 1)]; m[0] += w; m[-1] -= w
            for g, d in zip(G, (h - .03, h + t)): g.append([bm.verts.new(p + e + s.nrm(a + (b - a) * q, v) * d) for p, q in zip(m, (0, .33, .67, 1))])
        for g in G:
            for i in range(n - 1):
                for j in range(3): bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
        for i in range(n - 1):
            for j in (0, 3): bm.faces.new((G[0][i][j], G[0][i + 1][j], G[1][i + 1][j], G[1][i][j]))
        for i in (0, n - 1):
            for j in range(3): bm.faces.new((G[0][i][j], G[0][i][j + 1], G[1][i][j + 1], G[1][i][j]))
        emit(bm, mat, bev, 1, True)
    def studs(s, u, v0, v1, n, h, r=.008):
        for i in range(n): v = v0 + (v1 - v0) * i / (n - 1); a = u(v) if callable(u) else u; bolts([s.at(a, v) + s.nrm(a, v) * h], s.nrm(a, v), r)
half = lambda z, H: [(x, y, z) for x, y in H] + [(-x, y, z) for x, y in H[::-1]]
CA = [(.21, -.52, 7.43), (.21, -1.0, 7.3), (.21, -1.36, 7.02), (.2, -1.54, 6.66), (.2, -1.5, 6.34), (.19, -1.36, 6.08)]
CB = [(.42, -.44, 7.42), (.48, -.88, 7.28), (.53, -1.14, 7.0), (.55, -1.27, 6.65), (.52, -1.22, 6.34), (.46, -1.1, 6.08)]
CC = [(.64, .12, 7.4), (.79, -.14, 7.2), (.89, -.44, 6.88), (.95, -.74, 6.56), (.92, -.6, 6.32), (.85, -.44, 6.08)]
CD = [(.72, .46, 7.4), (.87, .2, 7.2), (.98, -.1, 6.88), (1.05, -.4, 6.56), (1.0, -.22, 6.32)]
CE = [(.72, 1.02, 7.38), (.9, 1.02, 7.16), (.99, 1.02, 6.88), (1.03, .98, 6.6)]
# the whole face, louvres and front of the roof are one door, hinged on the roof; the front of the jaw folds down as a step
joint('hatch_top', (0, .2, 7.42), 'torso')
def side_(m, s):
    a, b, c, d, e = (f_([m(*p) for p in k]) for f_, k in ((curve, CA), (curve, CB), (bent, CC), (bent, CD), (curve, CE))); T = .05; on('hatch_top')
    # inner strip from the roof to the seam, then the big cheek plate with a raised riveted panel in it
    N1 = Skin(a, b); N1.lay('primer', 0, 1, 0, 1, -.07, .03, .012); N1.lay('paint', 0, 1, 0, .56, 0, T); N1.lay('paint', 0, 1, .56, 1, 0, T); N1.studs(.88, .06, .5, 7, T); N1.studs(.88, .62, .95, 4, T); N1.lay('sand', .2, .74, .82, .9, T, .006, 0, 4, .002)
    CK = Skin(b, c); CK.lay('primer', 0, 1, 0, 1, -.07, .03, .012); CK.lay('paint', 0, 1, 0, .2, 0, T); CK.lay('paint', 0, 1, .2, 1, 0, T); lo = lambda v: .17 + .5 * (2 * abs(v - .48)) ** 2.4
    CK.lay('frame', lambda v: lo(v) - .012, .885, .26, .7, T, .003, 0, 14, 0); CK.lay('paint', lo, .87, .268, .692, T, .012, 0, 14, .003); CK.studs(lambda v: lo(v) + .05, .29, .67, 11, T + .012); CK.studs(.83, .29, .67, 7, T + .012); CK.studs(.06, .24, .96, 11, T); CK.studs(.95, .24, .8, 8, T); CK.studs(.5, .03, .16, 3, T)
    for v, u in ((.36, .62), (.52, .62)): CK.lay('frame', u, u + .1, v, v + .035, T + .012, .016, 0, 3, .002); CK.lay('steel', u + .02, u + .08, v + .01, v + .022, T + .026, .008, 0, 2, 0)
    CK.lay('primer', .3, .46, .57, .65, T + .012, .008, 0, 4, .002); CK.lay('oxide', lambda v: max(.02, 1 - (v - .7) / .2 * .97), .985, .705, .985, T, .008, 0, 8, .001)
    # louvre: a thick bent frame standing proud, ribs running down the dark channel in it
    LV = Skin(c, bent([m(*p) for p in CD] + [m(.96, -.06, 6.12)])); LV.lay('primer', 0, 1, .08, .96, -.07, .03, .012); LV.lay('paint', 0, 1, .07, .97, .0, .13, .004, 15, .01); LV.lay('frame', .27, .9, .12, .92, .13, .004, 0, 14, 0)
    for u in (.31, .46, .61, .76): LV.lay('rubber', u, u + .09, .135, .905, .13, .03, 0, 14, .003)
    LV.studs(.12, .12, .92, 8, .13)
    pan('paint', [c[0], d[0], d[1], c[1]], T); on('torso')
    # flank: red, with a pale wedge laid in its top corner and two hairlines; the slash runs up over the roof edge
    FL_ = Skin(d[3:], e[3:] if len(e) == len(d) else e); dd = curve([m(*p) for p in CD[1:4]]); ee = curve([m(*p) for p in CE[1:4]]); FK = Skin(dd, ee); FK.lay('primer', 0, 1, 0, 1, -.07, .03, .012); FK.lay('oxide', 0, 1, 0, 1, 0, T); FK.lay('paint', .01, lambda v: max(.03, .62 - v * .82), .015, .72, T, .009, 0, 9, .002)
    FK.lay('oxide', .03, lambda v: max(.04, .5 - v * .9), .12, .15, T + .009, .003, 0, 3, 0); FK.lay('oxide', lambda v: max(.03, .46 - v * .82), lambda v: max(.045, .49 - v * .82), .05, .54, T + .009, .003, 0, 6, 0)
    FK.studs(.96, .08, .9, 6, T); FK.lay('primer', .7, .92, .38, .8, T, .014, 0, 5, .003); FK.studs(.73, .43, .75, 2, T + .014); FK.studs(.89, .43, .75, 2, T + .014)
    for i in range(9): u = .2 + i * .055; bolts([FK.at(u, .93) + FK.nrm(u, .93) * T], FK.nrm(u, .93), .008)
    RS = Skin(curve([m(*p) for p in CD[:2]], 3), curve([m(*p) for p in CE[:2]], 3)); RS.lay('paint', 0, 1, 0, 1, 0, T, n=3); RS.lay('oxide', lambda v: .95 - .33 * v, .985, .03, .97, T, .009, 0, 3, .002); RS.lay('primer', .12, .24, .25, .75, T, .014, 0, 3, .003); RS.lay('sand', .3, .5, .2, .8, T, .008, 0, 3, .002)
    pan('primer', [m(1.03, -.2, 6.54), m(1.03, .98, 6.56), m(.98, .98, 6.42), m(.98, -.1, 6.4)], .03)
both_(side_)
on('hatch_top')
# centre strip: brow window, narrow bridge, and the eye block, square to the front
cs = curve(CA); CS = Skin([V((-p.x, p.y, p.z)) for p in cs], cs); CS.lay('primer', 0, 1, 0, 1, -.07, .03, 0); CS.lay('paint', 0, 1, 0, .4, 0, .05); CS.lay('paint', 0, 1, .4, 1, 0, .05); CS.lay('frame', .12, .88, .06, .36, .05, .006, 0, 7, .002); CS.lay('glass', .17, .83, .08, .34, .056, .006, 0, 7, 0)
CS.lay('oxide', .34, .66, .93, .965, .05, .006, 0, 3, .001); CS.studs(.1, .84, .96, 2, .05); CS.studs(.9, .84, .96, 2, .05)
joint('eye', (0, -1.56, 6.62), 'hatch_top')
xz = lambda mat, x0, x1, z0, z1, y0, y1, c=.02, ch=.006, bv=.004: pris(mat, [(x0 + c, z0), (x1 - c, z0), (x1, z0 + c), (x1, z1 - c), (x1 - c, z1), (x0 + c, z1), (x0, z1 - c), (x0, z0 + c)], y0, y1, ch, 'y', bv)
xz('primer', -.185, .185, 6.3, 6.95, -1.6, -1.24, .05, .025, .008); xz('frame', -.14, .14, 6.36, 6.89, -1.625, -1.56, .035, .008, .004)
for x in (-1, 1): xz('primer', *sorted((x * .062, x * .118)), 6.4, 6.85, -1.655, -1.6, .012, .008, .004); bolts([(x * .09, -1.655, z) for z in (6.44, 6.81)], (0, -1, 0), .009)
xz('glass', -.058, .058, 6.41, 6.84, -1.632, -1.6, .012, .002, 0); xz('glow', -.021, .021, 6.46, 6.79, -1.638, -1.62, .006, .001, 0)
for z in (6.545, 6.625, 6.705): box('frame', (.05, .01, .008), (0, -1.64, z), bevel=0)
xz('primer', -.13, .13, 6.93, 7.0, -1.5, -1.2, .015, .008, .004); bolts([(x, -1.602, z) for x in (-.16, .16) for z in (6.38, 6.62, 6.87)], (0, -1, 0), .009)
on('torso')
# ===== jaw: hangs under the seam and tucks back. Slash across it, dark keel beneath
JW = Loft('frame', [half(5.0, [(.18, -.68), (.34, -.55), (.46, -.12), (.44, .58)]), half(5.38, [(.19, -1.0), (.43, -.8), (.7, -.24), (.7, .66)]), half(6.03, [(.2, -1.22), (.47, -.99), (.84, -.38), (.82, .74)])], .01, False)
Loft('frame', [list(r) for r in JW.r[:2]], .01); joint('hatch_low', (0, -.88, 5.4), 'torso'); on('torso'); FRONT = (7, 0, 6)
for i in range(8): n = JW.nrm(1, i); on('hatch_low' if i in FRONT else 'torso'); slab('primer', [JW.at(1, i, u, v) - n * .06 for u, v in ((.01, .03), (.99, .03), (.99, .98), (.01, .98))], n, .05, .006, .004)
on('torso')
for i in range(8): JW.plate('primer', 0, i, (.03, .97), (.06, .96), .03, .01, bolts=1)
on('hatch_low'); JW.plate('paint', 1, 7, (.02, .98), (.03, .97), .045, .01, bolts=1); JW.plate('oxide', 1, 7, (.12, .24), (.14, .7), .052, .002, bevel=0); JW.plate('primer', 1, 7, (.4, .86), (.2, .56), .06, .008, cut=.1, bevel=.003)
for i, fl in ((0, 0), (1, 0), (6, 1), (5, 1)):
    on('hatch_low' if i in FRONT else 'torso'); n = JW.nrm(1, i); JW.plate('sand' if i in (1, 5) else 'paint', 1, i, (.02, .98), (.03, .97), .045, .01, bolts=1); w = lambda P: [JW.at(1, i, 1 - u if fl else u, v) + n * .046 for u, v in P]
    if i in (0, 6): slab('oxide', w([(.06, .06), (.94, .06), (.94, .5), (.4, .06 + .0)][:3]), n, .008, .001, 0)
    else: slab('oxide', w([(.03, .1), (.03, .56), (.3, .96), (.74, .96)]), n, .008, .001, 0); JW.plate('frame', 1, i, (.56, .84) if not fl else (.16, .44), (.16, .46), .05, .003, bevel=.001); JW.plate('sand', 1, i, (.58, .82) if not fl else (.18, .42), (.18, .44), .056, .003, bevel=.001, bolts=0)
on('torso')
for i in (2, 3, 4): JW.plate('primer', 1, i, (.03, .97), (.04, .96), .04, .012, bolts=1)
on('hatch_low')
for s in (-1, 1):                                                              # armoured boxes on the front corners, one low bumper under the chin
    m = facing((s * .44, -1.12, 5.6), (s * .6, -1, -.12)); P = [m @ V((x * s, y, 0)) for x, y in ((-.14, -.28), (.12, -.28), (.15, -.24), (.15, .1), (.07, .25), (-.07, .25), (-.07, .0), (-.14, -.07))]; n = V((s * .6, -1, -.12)).normalized(); slab('primer', P, n, .08, .014, .007); c = sum(P, V()) / 8; slab('frame', [c + (p - c) * .7 + n * .08 for p in P], n, .008, .002, .001); slab('frame', [p - n * .06 for p in P], n, .06, .01, .004)
on('torso'); rail([(-.44, -.5, 5.1), (-.4, -.98, 5.02), (-.24, -1.14, 5.0), (.24, -1.14, 5.0), (.4, -.98, 5.02), (.44, -.5, 5.1)], .03, 'primer')
# a raised lip behind every seam, so nothing shows of the cockpit while the doors are shut
for i in range(8):
    n = JW.nrm(1, i); n = V((n.x, n.y, 0)).normalized(); on('hatch_low' if i in FRONT else 'torso'); a, b = JW.at(1, i, -.01, .8) - n * .1, JW.at(1, i, 1.01, .8) - n * .1; lip0, lip1 = JW.at(1, i, -.01, 1) - n * .115, JW.at(1, i, 1.01, 1) - n * .115
    slab('primer', [a, b, V((lip1.x, lip1.y, 6.26)), V((lip0.x, lip0.y, 6.26))], n, .02, .003, 0)
on('torso')
for s in (-1, 1): slab('primer', [V((s * .8, -.62, 5.95)), V((s * .84, .3, 5.95)), V((s * .86, .3, 7.0)), V((s * .7, -.5, 7.0))], V((s, -.05, 0)).normalized(), .02, .003, 0)      # and a bulkhead beside each louvre
for s in (-1, 1): Loft('frame', [[(s * a, y0, z), (s * b, y0, z), (s * b, y1, z), (s * a, y1, z)] for z, a, b, y0, y1 in ((5.36, .57, .66, -.2, .66), (6.0, .66, .8, -.3, .72), (6.5, .7, .92, -.3, .74))], .008)
box('frame', (1.24, .08, 1.96), (0, .7, 6.38), bevel=.01); box('frame', (1.2, .5, .05), (0, .5, 7.38), bevel=.008)
WED = lambda p: V(p); SK0 = len(PARTS)
# rear underside and the shoulder sockets
Yb, Zb = .16, 6.02
for s in (-1, 1):
    o = lambda m, a, b, r, r2=None, n=28, sm=True: rod(m, (s * a, Yb, Zb), (s * b, Yb, Zb), r, r2, seg=n, bevel=.012, smooth=sm)
    o('primer', .6, .99, .48); ring('primer', (s * .99, Yb, Zb), (1, 0, 0), .5, .38, .12, 28, .015); o('frame', .9, 1.04, .37); o('primer', .98, 1.1, .34); ring('oxide', (s * 1.06, Yb, Zb), (1, 0, 0), .345, .3, .012, 28, 0)
    for i in range(6): o('rubber', 1.1 + i * .05, 1.138 + i * .05, .3); o('frame', 1.1 + i * .05, 1.15 + i * .05, .265)
    o('steel', 1.2, 1.62, .15)
    box('primer', (.2, .26, .2), (s * .92, .62, 6.5), (0, 0, 0), .015); box('primer', (.16, .2, .16), (s * .94, .64, 6.8), (0, 0, 0), .015); rod('olive', (s * .98, .6, 6.82), (s * 1.05, .6, 6.82), .07, seg=14)
    for q, (m_, r) in enumerate((('rubber', .034), ('oxide', .015))): hose(m_, [(s * .8, .66, 6.4 - q * .06), (s * 1.0, .74 + q * .04, 6.0), (s * .7, .7, 5.5 - q * .04)], r)

for o, _ in PARTS[SK0:]:
    for v in o.data.vertices: v.co.x += .12 if v.co.x > .55 else -.12 if v.co.x < -.55 else 0
BK0 = len(PARTS)
# ===== back: two radiators one over the other on the right, a tall grille on the left, a white box between, a red tank and two tube bumpers
BK = Loft('primer', [rbox(.68, .6, 1.0, 6.3, .05), rbox(.72, .62, 1.06, 6.38, .05), rbox(.72, .62, 1.06, 7.2, .05), rbox(.66, .6, 1.0, 7.32, .05)], .01)
bq = lambda x0, x1, z0, z1, y, mat, t=.05: box(mat, (abs(x1 - x0), t, z1 - z0), ((x0 + x1) / 2, y + t / 2, (z0 + z1) / 2), bevel=.008)
for z0, z1 in ((6.42, 6.76), (6.8, 7.14)):
    bq(-.68, -.1, z0, z1, 1.06, 'frame', .07); bq(-.66, -.12, z0 + .03, z1 - .03, 1.12, 'rubber', .02)
    for j in range(8): box('steel', (.52, .03, .014), (-.39, 1.15, z0 + .05 + j * (z1 - z0 - .1) / 7), (30, 0, 0), .002)
bq(.4, .7, 6.4, 7.24, 1.04, 'primer', .14); bq(.45, .65, 6.5, 7.14, 1.17, 'rubber', .02)
for j in range(14): box('steel', (.19, .03, .014), (.55, 1.2, 6.53 + j * .045), (30, 0, 0), .002)
bq(-.06, .36, 6.92, 7.24, 1.04, 'paint', .16); bolts([(x, 1.2, z) for x in (-.02, .32) for z in (6.96, 7.2)], (0, 1, 0), .011); bq(.0, .1, 7.0, 7.16, 1.2, 'primer', .01); bq(-.04, .34, 6.42, 6.88, 1.02, 'frame', .08); rod('primer', (.16, 1.08, 6.66), (.16, 1.16, 6.66), .16, seg=20); rod('frame', (.16, 1.14, 6.66), (.16, 1.18, 6.66), .1, seg=16)
for s in (-1, 1): bq(s * .74 - .05, s * .74 + .05, 6.9, 7.26, .9, 'paint', .16)
rod('primer', (-.62, .96, 6.02), (.62, .96, 6.02), .2, seg=24, bevel=.02); rod('oxide', (-.46, .96, 6.02), (.3, .96, 6.02), .225, seg=24, bevel=.012); ring('yellow', (-.34, .96, 6.02), (1, 0, 0), .23, .2, .05, 24, .003); ring('steel', (.3, .96, 6.02), (1, 0, 0), .235, .2, .04, 24, .004); say('FUEL', 'frame', (-.0, 1.186, 6.05), (0, 1, .0), .06); box('primer', (.6, .1, .06), (-.05, .98, 6.28), bevel=.01)
hose('oxide', [(.4, 1.0, 6.34), (.56, 1.16, 6.1), (.46, 1.1, 5.86), (.36, .9, 5.7)], .02); hose('oxide', [(.34, 1.0, 6.34), (.5, 1.2, 6.06), (.4, 1.12, 5.82), (.3, .9, 5.7)], .016)
TR = Loft('primer', [[(-.52, .7, 5.42), (.44, .7, 5.42), (.44, 1.1, 5.46), (-.52, 1.1, 5.46)], [(-.52, .7, 5.68), (.44, .7, 5.68), (.44, 1.14, 5.68), (-.52, 1.14, 5.68)]], .012); hq = quad(TR.at(0, 2, .1, .1), TR.at(0, 2, .9, .1), TR.at(0, 2, .9, .9), TR.at(0, 2, .1, .9)); hazard(hq, TR.nrm(0, 2), .003, 5, u=(.0, .36), v=(.3, .7)); hazard(hq, TR.nrm(0, 2), .003, 5, u=(.6, .96), v=(.3, .7))
for z, y in ((5.76, 1.3), (5.36, 1.24)): rail([(.6, .7, z - .02), (.62, .9, z - .02), (.44, y, z), (-.5, y, z), (-.66, .9, z - .02), (-.62, .7, z - .02)], .032)
box('primer', (.24, .2, .2), (.62, .84, 5.68), bevel=.015); box('frame', (.5, .5, .5), (0, .5, 5.4), bevel=.02)
for x in (-.34, -.06): rail([(x - .04, .84, 5.42), (x - .04, 1.0, 5.08)], .014); rail([(x + .04, .84, 5.42), (x + .04, 1.0, 5.08)], .014); box('primer', (.13, .12, .1), (x, 1.01, 5.05), (-25, 0, 0), .01)

for o, _ in PARTS[BK0:]:
    for v in o.data.vertices: v.co.x *= 1.1; v.co.y += .16
RF0 = len(PARTS)
# ===== roof: flat and tidy. A flush crew hatch, one low sensor box, a grab rail each side, a pair of lift jets at the back
for jn, rf in (('hatch_top', [(.21, -.52), (.42, -.44), (.64, .12), (.66, .19)]), ('torso', [(.66, .21), (.72, .46), (.72, 1.02)])):
    on(jn); P = [V((x, y, 7.43)) for x, y in rf] + [V((-x, y, 7.43)) for x, y in rf[::-1]]; pan('paint', P, .03); slab('primer', [p - V((0, 0, .05)) for p in P], V((0, 0, 1)), .02, .004, 0)
for s in (-1, 1):
    for y0, y1, x0, x1 in ((.5, .96, .4, .68),): Q = [V((s * x0, y0, 7.46)), V((s * x1, y0, 7.46)), V((s * x1, y1, 7.46)), V((s * x0, y1, 7.46))]; fine(Flat(Q, V((0, 0, 1))), 0, 0, (0, 1), (0, 1), 0, 'paint', 1, .16)
    rail([(s * .37, .3, 7.45), (s * .37, .36, 7.53), (s * .37, .86, 7.53), (s * .37, .92, 7.45)], .016, 'primer')
RH = len(PARTS); pris('primer', [(-.26, -.02), (.26, -.02), (.32, .06), (.32, .5), (.26, .58), (-.26, .58), (-.32, .5), (-.32, .06)], 7.45, 7.495, .012, 'z', .006); pris('paint', [(-.21, .03), (.21, .03), (.26, .09), (.26, .47), (.21, .53), (-.21, .53), (-.26, .47), (-.26, .09)], 7.485, 7.515, .01, 'z', .005); bolts([(x, y, 7.515) for x in (-.19, 0, .19) for y in (.07, .49)], (0, 0, 1), .009)
for s in (-1, 1): box('frame', (.045, .18, .01), (s * .15, .28, 7.517), bevel=.002); rod('steel', (s * .15, .2, 7.53), (s * .15, .36, 7.53), .008, seg=8, bevel=0)
for o, _ in PARTS[RH:]: o.data.transform(M.Translation((0, .33, 0)))
on('hatch_top')
SB = Loft('primer', [[(-.36, -.42, 7.44), (-.1, -.42, 7.44), (-.1, -.1, 7.44), (-.36, -.1, 7.44)], [(-.34, -.4, 7.56), (-.12, -.4, 7.56), (-.12, -.16, 7.58), (-.34, -.16, 7.58)]], .01); SB.plate('paint', 0, 1, (.08, .92), (.15, .9), .014, .004, bevel=.002); SB.plate('paint', 0, 3, (.08, .92), (.15, .9), .014, .004, bevel=.002); pris('paint', [(-.44, 7.56), (-.14, 7.585), (-.14, 7.605), (-.45, 7.58)], -.35, -.11, .006, 'x', .003); xz('frame', -.32, -.14, 7.465, 7.55, -.43, -.4, .012, .003, .002); xz('glass', -.305, -.23, 7.475, 7.54, -.436, -.42, .01, .001, 0); xz('glass', -.21, -.155, 7.485, 7.53, -.436, -.42, .008, .001, 0)
on('torso')
def tail(m, s):
    # lift jet: eight-sided nacelle with a bell nozzle, pointing down and back
    a, b = m(.98, 1.08, 7.12), m(1.04, 1.36, 6.62); NC = strip('paint', a, b, 0, .72, 0, 0, .2, .2, .8, .3, .16); vent(NC, 1, 0, (.15, .85), (.2, .8), 5, .02)
    for i in (2, 4, 6): NC.plate('primer' if i == 4 else 'paint', 1, i, (.14, .86), (.12, .88), .014, .004, bevel=.002, bolts=1)
    NC.plate('oxide', 1, 2, (.0, 1), (.0, .07), .006, .001, bevel=0)
    z = (b - a).normalized(); c = a.lerp(b, .72); rod('frame', c, c + z * .07, .15, seg=24); rod('steel', c + z * .06, c + z * .22, .13, .175, 24, .006); rod('rubber', c + z * .2, c + z * .224, .145, .15, 24, 0); ring('primer', c + z * .1, z, .165, .12, .025, 24, .003); rod('primer', a - z * .06, a + z * .03, .1, .13, 8, .01, False)
    rod('primer', m(.74, 1.02, 7.0), m(1.0, 1.16, 6.96), .06, seg=12); box('primer', (.14, .16, .2), tuple(m(.8, 1.05, 6.96)), bevel=.012)
both_(tail)

# ===== cockpit: the same one the first mech has, set in behind the doors
on('torso'); from mech_look import SPEC; CP0 = len(PARTS); run('mech_cockpit.py')
for o, _ in PARTS[CP0:]: o.data.transform(M.Translation((0, 0, 1)))
# ===== arms
BIG = 1
S1, E1, W1 = (1.74, .16, 6.02), (1.86, .26, 4.78), (1.9, .04, 3.54)
for t, s in (('.L', 1), ('.R', -1)): joint('shoulder' + t, (s * S1[0], *S1[1:]), 'torso'); joint('elbow' + t, (s * E1[0], *E1[1:]), 'shoulder' + t); joint('wrist' + t, (s * W1[0], *W1[1:]), 'elbow' + t)
start = len(PARTS); on('shoulder.L'); x, y, z = S1
rod('primer', (x - .18, y, z), (x + .1, y, z), .33, seg=28, bevel=.015); rod('frame', (x - .2, y, z), (x - .16, y, z), .28, seg=28)
# the shoulder shield: an eight-sided dark plate in a bright tube frame that runs on down the arm like a racket handle
SX = x + .16; F8 = [(-.2, -.42), (-.4, -.2), (-.42, .14), (-.24, .38), (.1, .43), (.36, .26), (.42, -.06), (.22, -.4)]; F8 = [(y + a, z + b) for a, b in F8]
pris('primer', F8, x + .06, SX, .02); pris('frame', offset(F8, .05), SX - .01, SX + .02, .008)
hb = lambda t, w: (E1[1] * t + S1[1] * (1 - t) + w, E1[2] * t + S1[2] * (1 - t))
H0, H1_, H2, H3 = F8[0], hb(.93, -.13), hb(.95, .15), F8[7]; ax = lambda p, d=0: (SX + .005 + d + max(0, (S1[2] - .4 - p[1])) * .16, *p)
loop = [ax(H0)] + [ax(p) for p in F8[1:]]; rail(loop, .032); rail([ax(H0), ax(H1_), ax(H2), ax(H3)], .03)
Q, n = pan('primer', [ax(H0, -.04), ax(H3, -.04), ax(H2, -.04), ax(H1_, -.04)], .03, .0, mid=(0, .2, 5.4)); q = quad(*Q); pass; on_plate('oxide', q, [(.08, .62), (.92, .62), (.92, .645), (.08, .645)], n, .046, .006); on_plate('oxide', q, [(.08, .67), (.92, .67), (.92, .685), (.08, .685)], n, .046, .006); hazard(q, n, .046, 6, u=(.14, .86), v=(.8, .9)); pass
rod('paint', (SX, y, z), (SX + .045, y, z), .25, seg=32, bevel=.008); ring('frame', (SX + .047, y, z), (1, 0, 0), .168, .148, .012, 32, 0); bolts([(SX + .045, y + a, z + b) for a, b in ((-.13, .16), (.13, -.16))], (1, 0, 0), .018); st_num = len(PARTS)
# upper arm: a dark sleeve with bands
g0 = len(PARTS); bones(S1, E1, .1, .12, .03, .2, .95); UA = beam('primer', S1, E1, [(.3, .12, .16, -.1), (.36, .14, .19, -.1), (.56, .135, .18, -.1), (.6, .13, .165, -.09), (.8, .125, .165, -.07), (.86, .11, .12, -.02)], c=.4, bevel=.008)
for t, m_, r in ((.58, 'oxide', .185), (.62, 'frame', .205), (.7, 'primer', .21), (.78, 'frame', .2)): ring(m_, at(S1, E1, t, -.085), V(E1) - V(S1), r * .9, .11, .02 if m_ == 'oxide' else .07, 24, .008)
for i in (0, 2, 4, 6): UA.plate('frame', 1, i, (.2, .8), (.2, .8), .016, .004, bevel=.002)
rail([at(S1, E1, .2, -.1, .3), at(S1, E1, .4, -.12, .33), at(S1, E1, .62, -.12, .26), at(S1, E1, .85, -.1, .24)], .026)
fatten(g0, S1, E1, 1.4)
# finned pod standing behind the shoulder
PM = M.Translation((x + .0, y + .56, z + .46)) @ rot(-14, 10, 0); pb = lambda mat, size, loc, r=(0, 0, 0), bv=.01: box(mat, size, (0, 0, 0), r, bv).data.transform(PM @ M.Translation(loc))
pb('primer', (.36, .26, .78), (0, 0, 0), bv=.02); pb('paint', (.375, .08, .74), (0, .06, 0)); pb('frame', (.26, .1, .68), (0, .14, 0))
for j in range(11): pb('steel', (.24, .07, .022), (0, .19, -.29 + j * .058), bv=.003)
for s in (-1, 1): pb('olive', (.07, .05, .5), (s * .19, .19, -.02)); pb('olive', (.07, .05, .26), (s * .24, .19, -.02)); pb('frame', (.02, .04, .2), (s * .185, -.06, .1), bv=.003)
pb('steel', (.3, .16, .03), (0, .06, .41)); pb('olive', (.16, .04, .12), (0, .17, -.46)); pb('frame', (.12, .3, .12), (0, -.2, -.2))
on('elbow.L'); g0 = len(PARTS); drum(E1, .235, .34, 'primer', .62); bx = (E1[0], E1[1] + .26, E1[2] + .02); box('primer', (.1, .16, .1), (E1[0], E1[1] + .2, E1[2] + .02), bevel=.008); dots('paint', facing(bx, (0, 1, .12)), .11, .16, .05)
# forearm: white box with a cross panel, a narrow girder, a small blue screen, a tube loop round the wrist
grow(g0, None, E1, 1.32); g0 = len(PARTS); bones(E1, W1, .09, .1, .026, .1, .98); FA = strip('paint', E1, W1, .17, .46, .0, -.0, .15, .165, .86, .22, .1); fine(FA, 1, 2, (.06, .94), (.2, .95), 0, 'paint', 2, .1); FA.plate('sand', 1, 0, (.14, .86), (.1, .9), .012, .004, bolts=1, bevel=.002); vent(FA, 1, 4, (.2, .8), (.2, .8), 6, .025); FA.plate('primer', 1, 6, (.15, .85), (.12, .88), .014, .004, bevel=.002)
for sx in (-1, 1): strip('paint', E1, W1, .45, .92, sx * .115, 0, .026, .11, .8)
beam('primer', E1, W1, [(.46, .08, .09), (.75, .075, .085)], bevel=.006); FB = strip('paint', E1, W1, .74, .9, 0, 0, .13, .13, .9, .2, .1)
for u in (-.05, .0, .05): rod('steel', at(E1, W1, .47, u, -.1), at(E1, W1, .75, u, -.09), .014, seg=8, bevel=0)
hazard(quad(FA.at(1, 2, .1, .02), FA.at(1, 2, .9, .02), FA.at(1, 2, .9, .16), FA.at(1, 2, .1, .16)), FA.nrm(1, 2), .003, 4); FB.plate('frame', 1, 2, (.12, .88), (.15, .7), .012, .003, bevel=.001); FB.plate('glow', 1, 2, (.2, .8), (.25, .6), .016, .001, bevel=0); FB.plate('oxide', 1, 0, (.1, .9), (.3, .6), .008, .001, bevel=0)
rail([at(E1, W1, .8, .13, -.14), at(E1, W1, .86, .2, -.16), at(E1, W1, 1.04, .2, -.16), at(E1, W1, 1.05, .2, .14), at(E1, W1, .86, .2, .15), at(E1, W1, .8, .13, .13)], .019)
hose('rubber', [at(S1, E1, .8, -.14, .14), (E1[0] - .24, E1[1] + .2, E1[2] - .04), at(E1, W1, .22, -.12, .14)], .028); hose('oxide', [at(S1, E1, .82, -.1, .16), (E1[0] - .22, E1[1] + .26, E1[2] - .06), at(E1, W1, .22, -.08, .17)], .014)
fatten(g0, E1, W1, 1.55)
AX = 1.72; h0 = len(PARTS); K0 = set(JOINTS)
for f in range(4): fy = -.29 + f * .19; joint(f'finger{f}a.L', (AX + .12, fy, 2.0), 'wrist.L'); joint(f'finger{f}b.L', (AX + .12, fy, 1.7), f'finger{f}a.L')
joint('thumba.L', (AX - .12, -.42, 2.3), 'wrist.L'); joint('thumbb.L', (AX - .17, -.6, 2.02), 'thumba.L'); on('wrist.L'); run('mech_hand.py')
HM = M.Translation(W1) @ M.Diagonal((1.16, 1.12, 1.08, 1)) @ M.Translation((-AX, .02, -2.62))
for o, j in PARTS[h0:]:
    o.data.transform(HM)
    if o.data.materials[0] == MAT['paint'] and not (j.startswith('finger') and 'a.' in j): o.data.materials[0] = MAT['primer']              # dark hands, white knuckles
for k in [k for k in JOINTS if k not in K0]: e, p, par = JOINTS[k]; JOINTS[k] = (e, HM @ p, par); q = JOINTS[k][1]; joint(swap(k), (-q.x, q.y, q.z), swap(par))
mirror_from(start, swap)

# ===== legs
H1, K1, B1, A1 = (.9, .02, 4.36), (1.02, -.4, 3.3), (1.06, .42, 2.36), (1.1, .06, .62)
for t, s in (('.L', 1), ('.R', -1)):
    for n, p, par in (('hip', H1, 'pelvis'), ('knee', K1, 'hip' + t), ('hock', B1, 'knee' + t), ('ankle', A1, 'hock' + t)): joint(n + t, (s * p[0], *p[1:]), par)
start = len(PARTS); on('hip.L'); x, y, z = H1; drum((x + .06, y, z), .37, .42, 'paint', .72); g0 = len(PARTS); bones(H1, K1, .12, .13, .032, .1, .95)
# thigh: a white slab that hooks over the hip, red bands at its hem, a dark sleeve and a girder under it
TO = [(y + a, z + b) for a, b in ((.1, .42), (-.2, .44), (-.42, .26), (-.5, -.05), (-.62, -.44), (-.4, -.5), (-.34, -.1), (-.3, .14), (-.14, .3), (.12, .33))]; pris('paint', TO, x - .16, x + .2, .02, 'x', .008)
fq = quad((x - .13, TO[2][0], TO[2][1]), (x + .17, TO[2][0], TO[2][1]), (x + .17, TO[3][0], TO[3][1]), (x - .13, TO[3][0], TO[3][1])); fn = V((0, -.97, .25)).normalized()
gq = quad((x - .13, TO[3][0], TO[3][1]), (x + .17, TO[3][0], TO[3][1]), (x + .17, TO[4][0], TO[4][1]), (x - .13, TO[4][0], TO[4][1])); gn = V((0, -.956, .294)).normalized()
on_plate('oxide', gq, [(-.07, .7), (1.07, .7), (1.07, .8), (-.07, .8)], gn, 0, .006); on_plate('oxide', gq, [(-.07, .84), (1.07, .84), (1.07, .87), (-.07, .87)], gn, 0, .006); fine(Flat([gq(*p) for p in ((0, 0), (1, 0), (1, 1), (0, 1))], gn), 0, 0, (.04, .96), (.04, .64), .0, 'paint', 2, .1); fine(Flat([fq(*p) for p in ((0, 0), (1, 0), (1, 1), (0, 1))], fn), 0, 0, (.04, .96), (.05, .95), .0, 'paint', 2, .12)
for sx, o_ in ((x + .2, 1), (x - .16, -1)):
    sq = quad((sx, TO[3][0], TO[3][1]), (sx, TO[6][0], TO[6][1]), (sx, TO[5][0], TO[5][1]), (sx, TO[4][0], TO[4][1])); on_plate('oxide', sq, [(.0, .72), (1, .72), (1, .82), (0, .82)], V((o_, 0, 0)), 0, .005); fine(Flat([sq(*p) for p in ((0, 0), (1, 0), (1, 1), (0, 1))], V((o_, 0, 0))), 0, 0, (.06, .94), (.06, .66), 0, 'paint', 1, .1)
TS = strip('primer', H1, K1, .42, .86, -.02, -.1, .13, .1, .9, .2); TS.plate('frame', 1, 0, (.12, .88), (.08, .92), .012, .003, bevel=.002)
TG = strip('paint', H1, K1, .3, .84, .02, .11, .14, .085, .85, .22); truss(TG, 1, 2, 5); truss(TG, 1, 4, 5); truss(TG, 1, 6, 5)
rail([(x + .0, y - .1, z + .47), (x + .16, y + .02, z + .52), (x + .16, y + .28, z + .46), (x + .0, y + .34, z + .34)], .024, 'primer'); pris('paint', [(y + .1, z + .44), (y + .34, z + .4), (y + .44, z + .26), (y + .4, z + .24), (y + .3, z + .34), (y + .1, z + .38)], x - .1, x + .14, .01)
hose('rubber', [at(H1, K1, .05, -.17, .2), at(H1, K1, .5, -.22, .24), at(H1, K1, .95, -.16, .12)], .026)
fatten(g0, H1, K1, 1.2)
# knee: big drum, ribbed grey pad in front, a white studded plate under the pad
on('knee.L'); g0 = len(PARTS); x, y, z = K1; drum(K1, .32, .4)
for j in range(4): arc('mid', K1, .43, .06, -32, 52, x - .17 + j * .088, x - .17 + j * .088 + .072, 5, 0, .006)
arc('primer', K1, .39, .05, -38, 60, x - .18, x + .18, 6, 0, .006); box('primer', (.42, .2, .03), (x, y - .3, z + .36), (18, 0, 0), .006)
dots('paint', facing((x, y - .32, z - .33), (0, -1, -.38)), .17, .14, .045, .036); box('primer', (.12, .2, .1), (x, y - .22, z - .28), bevel=.01)
# shank: a white waisted girder with a red cuff
grow(g0, None, K1, 1.16); g0 = len(PARTS); bones(K1, B1, .1, .11, .03, .08, .92); SK = beam('paint', K1, B1, [(.2, .16, .15, .01, -.02), (.32, .15, .14, .01, -.03), (.5, .115, .1, .01, -.03), (.68, .13, .12, .01, -.03), (.76, .17, .16, .01, -.02)], .22, .008)
for k in (0, 1, 2):
    for i in (2, 6, 0): truss(SK, k, i, 2, .1)
for i in (0, 1, 2, 6, 7): SK.plate('oxide', 3, i, (.0, 1), (.2, .55), .006, .001, bevel=0)
for q in (-.08, .1): ram(at(K1, B1, .16, q, .17), at(K1, B1, .92, q, .14), .036)
hose('rubber', [at(K1, B1, .1, -.17, .1), at(K1, B1, .5, -.19, .14), at(K1, B1, .92, -.15, .06)], .024)
fatten(g0, K1, B1, 1.3)
# hock: same drum, a white cuff over its front and a curved guard held off its back
on('hock.L'); g0 = len(PARTS); x, y, z = B1; drum(B1, .3, .38); arc('paint', B1, .37, .045, 52, 118, x - .17, x + .19, 5, 0, .007)
arc('paint', B1, .46, .04, 150, 214, x - .11, x + .12, 5, 0, .007); arc('primer', B1, .5, .035, 112, 156, x - .09, x + .1, 4, 0, .006)
for q in (-.07, .08): rod('primer', (x + q, y + .2, z + .1), (x + q, y + .43, z + .08), .028, seg=8); rod('primer', (x + q, y + .2, z - .1), (x + q, y + .42, z - .12), .028, seg=8)
# long lower leg: studded head with a round boss, a cross box and a slim girder down to the ankle
grow(g0, None, B1, 1.16); g0 = len(PARTS); bones(B1, A1, .1, .11, .03, .08, .96); LA = strip('paint', B1, A1, .15, .42, .0, -.02, .165, .155, .86, .24, .12); fine(LA, 1, 0, (.06, .94), (.4, .95), 0, 'paint', 2, .1); LA.plate('frame', 1, 0, (.1, .9), (.05, .34), .014, .004, bevel=.002); LA.plate('primer', 1, 4, (.15, .85), (.1, .9), .02, .006, bevel=.003)
for i in (2, 6): c_ = LA.at(1, i, .5, .55); n = LA.nrm(1, i); rod('paint', c_ - n * .01, c_ + n * .035, .13, seg=8, bevel=.006, smooth=False); rod('olive', c_ + n * .03, c_ + n * .045, .085, seg=20, bevel=.002); bolts([LA.at(1, i, a, b) for a in (.14, .86) for b in (.1, .9)], n, .012)
LB = beam('paint', B1, A1, [(.42, .12, .11, 0, -.01), (.5, .105, .1, 0, -.01), (.78, .1, .095, 0, -.01), (.86, .14, .13, 0, 0), (.92, .13, .12, 0, 0)], .22, .008); truss(LB, 1, 2, 5); truss(LB, 1, 6, 5); LB.plate('oxide', 0, 0, (.2, .8), (.2, .8), .012, .003, bevel=.001)
for u in (.25, .55): LB.plate('frame', 1, 0, (u, u + .14), (.06, .94), .005, .001, bevel=0)
LB.plate('oxide', 2, 0, (.25, .75), (.3, .7), .008, .001, bevel=0); ram(at(B1, A1, .18, 0, .2), at(B1, A1, .9, 0, .15), .038); rail([at(B1, A1, .16, .16, .14), at(B1, A1, .22, .2, .22), at(B1, A1, .42, .18, .22), at(B1, A1, .46, .1, .12)], .016, 'primer')
hose('rubber', [at(B1, A1, .1, -.12, .16), at(B1, A1, .5, -.13, .18), at(B1, A1, .9, -.1, .12)], .02)
[fine(LB, 1, i_, (.06, .94), (.04, .96), 0, 'paint', 2, .09) for i_ in (1, 7)]; [fine(SK, 1, i_, (.06, .94), (.04, .96), 0, 'paint', 1, .1) for i_ in ()]; fatten(g0, B1, A1, 1.3)
# foot: a skid. Ankle drum, a sprung arm forward to a hinged toe with an upturned lip, bare tubes across it and behind the heel
on('ankle.L'); g0 = len(PARTS); x, y, z = A1; drum((x, y + .06, z - .24), .24, .42, 'primer', .7); drum(A1, .16, .32, 'primer', .6, ribs=2); ring('paint', (x + .212, y + .06, z - .24), (1, 0, 0), .15, .1, .02, 24, .003)
for q in (-1, 1): yz('primer', x + q * .1, x + q * .16, [(y - .14, z + .1), (y + .12, z + .1), (y + .2, z - .3), (y - .1, z - .4), (y - .22, z - .2)], .01)
sh = lambda P, a, b, m_, bv=.01: pris(m_, [(y + p, r) for p, r in P], x + a, x + b, .012, 'x', bv)
for q in (-1, 1):
    a, b = sorted((q * .05, q * .17)); sh([(-.02, .5), (-.24, .5), (-.5, .27), (-.56, .13), (-.4, .1), (-.1, .24)], a, b, 'primer')
    a, b = sorted((q * .03, q * .2)); sh([(-.46, .03), (-.9, .03), (-.98, .1), (-.9, .15), (-.66, .2), (-.5, .22)], a, b, 'frame'); sh([(-.54, .2), (-.84, .15), (-.85, .19), (-.56, .25)], a + .015, b - .015, 'primer', .006); sh([(-.9, .02), (-1.02, .08), (-1.06, .3), (-1.02, .31), (-.97, .13), (-.88, .1)], a + .03, b - .05, 'steel', .005)
    ram((x + q * .11, y - .06, z - .02), (x + q * .11, y - .48, .24), .036); bolts([(x + q * .175, y - .3, .36), (x + q * .175, y - .44, .22)], (q, 0, 0), .02)
rod('primer', (x - .24, y - .5, .16), (x + .24, y - .5, .16), .07, seg=14); rod('steel', (x - .34, y - .36, .47), (x + .34, y - .36, .47), .024, seg=10)
rail([(x - .23, y - .5, .16), (x - .33, y - .62, .14), (x - .33, y - .86, .12)], .02); rail([(x + .23, y - .5, .16), (x + .33, y - .62, .14), (x + .33, y - .86, .12)], .02)
rail([(x - .2, y + .06, z - .2), (x - .28, y + .3, z - .2), (x - .22, y + .44, z - .24), (x + .22, y + .44, z - .24), (x + .28, y + .3, z - .2), (x + .2, y + .06, z - .2)], .026)
sh([(-.1, .03), (.3, .03), (.34, .1), (.22, .3), (-.06, .22)], -.13, .13, 'frame'); box('rubber', (.3, .34, .04), (x, y + .1, .025), bevel=.006)
hose('rubber', [(x - .12, y - .08, z + .1), (x - .2, y - .3, .5), (x - .14, y - .5, .26)], .018)
bulk(g0, x, y, 1.2, 1.2)
mirror_from(start, swap)
for t, s in (('.L', 1), ('.R', -1)): on('shoulder' + t); say('02', 'frame', (s * (S1[0] + .206), S1[1], S1[2] + .01), (s, 0, 0), .09)

UPPER = ('shoulder', 'elbow', 'wrist', 'finger', 'thumb', 'eye', 'hatch')
for i, (o, j) in enumerate(PARTS):
    if j.startswith(UPPER) or j == 'torso' and i >= HULL0: o.data.transform(M.Translation((0, BACK, 0)))
for k, (e, p, par) in list(JOINTS.items()):
    if k.startswith(UPPER): JOINTS[k] = (e, p + V((0, BACK, 0)), par)

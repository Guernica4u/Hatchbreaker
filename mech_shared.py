# Shape helpers every mech uses: chamfered blocks, armour plates broken into small panels, pistons, claws. Run before the parts.
def bulk(start, cx, cy, kx, ky, cz=0, kz=1):
    """Thicken every part made since `start` about an upright axis."""
    for o, _ in PARTS[start:]:
        for v in o.data.vertices: v.co.x = cx + (v.co.x - cx) * kx; v.co.y = cy + (v.co.y - cy) * ky; v.co.z = cz + (v.co.z - cz) * kz
def offset(P, d):
    """Move a 2D outline inwards by d."""
    n = len(P); A = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)); s = 1 if A > 0 else -1; out = []
    for i in range(n):
        p, q, r = P[i - 1], P[i], P[(i + 1) % n]; a = math.hypot(q[0] - p[0], q[1] - p[1]); b = math.hypot(r[0] - q[0], r[1] - q[1])
        n1 = (-(q[1] - p[1]) / a * s, (q[0] - p[0]) / a * s); n2 = (-(r[1] - q[1]) / b * s, (r[0] - q[0]) / b * s); m = (n1[0] + n2[0], n1[1] + n2[1]); k = max(.45, (m[0] ** 2 + m[1] ** 2) / 2)
        out.append((q[0] + m[0] / k * d, q[1] + m[1] / k * d))
    return out
def pris(mat, P, a, b, ch=.05, ax='x', bevel=.014, d=None):
    """Chamfered block: a 2D outline pushed from a to b along an axis. x takes (y,z), y takes (x,z), z takes (x,y)."""
    f = {'x': lambda p, t: (t, p[0], p[1]), 'y': lambda p, t: (p[0], t, p[1]), 'z': lambda p, t: (p[0], p[1], t)}[ax]; Q = offset(P, ch if d is None else d); g = ch if b > a else -ch
    return Loft(mat, [[f(p, t) for p in o] for o, t in ((Q, a), (P, a + g), (P, b - g), (Q, b))], bevel)
def inlay(mat, P, x, t, d, ax='x', bevel=.006):
    """Raised panel following an outline, d in from its edge, sitting on the face at x and t thick (sign = side)."""
    return pris(mat, offset(P, d), x - t * .5, x + t, min(.012, abs(t) * .4), ax, bevel)
def rbox(hw, yf, yb, z, c=.1): return [(-hw + c, yf, z), (hw - c, yf, z), (hw, yf + c, z), (hw, yb - c, z), (hw - c, yb, z), (-hw + c, yb, z), (-hw, yb - c, z), (-hw, yf + c, z)]
def grille(x0, x1, y, z0, z1, n, t=.04):
    box('rubber', (x1 - x0, .04, z1 - z0), ((x0 + x1) / 2, y, (z0 + z1) / 2), bevel=0)
    for i in range(n): box('steel', ((x1 - x0) / n * .42, t, z1 - z0), (x0 + (x1 - x0) * (i + .5) / n, y - t * .6, (z0 + z1) / 2), bevel=.004)
def ram(a, b, r, k=.55):
    a, b = V(a), V(b); m = a.lerp(b, k); rod('frame', a, m, r, seg=12); rod('steel', m, b, r * .6, seg=10); rod('steel', a.lerp(b, k - .06), m, r * 1.15, seg=12)
def dress(L, k, i, mat='paint', u=(.05, .95), v=(.05, .95), t=.035, depth=2):
    """Armour plate on one face, broken into small bolted panels like the ones on the arms and legs."""
    L.plate(mat, k, i, u, v, t, .012, bolts=1)
    a, b, c, d = (L.at(k, i, *p) for p in ((0, .5), (1, .5), (.5, 0), (.5, 1))); W, D = (b - a).length, (d - c).length
    def cell(u0, u1, v0, v1, n):
        w, l = (u1 - u0) * W, (v1 - v0) * D
        if n and max(w, l) > .2:
            f = RND.uniform(.32, .68); g = .014
            if w > l * RND.uniform(.8, 1.25): m = u0 + (u1 - u0) * f; cell(u0, m - g / W / 2, v0, v1, n - 1); cell(m + g / W / 2, u1, v0, v1, n - 1)
            else: m = v0 + (v1 - v0) * f; cell(u0, u1, v0, m - g / D / 2, n - 1); cell(u0, u1, m + g / D / 2, v1, n - 1)
            return
        if min(w, l) < .045: return
        r = RND.random(); h = RND.choice((.008, .014, .02))
        if r < .14 and min(w, l) > .1: return vent(L, k, i, (u0, u1), (v0, v1), max(3, int(l / .05)), t + .03)
        L.plate('sand' if r > .93 else 'primer' if r > .84 else mat, k, i, (u0, u1), (v0, v1), h, .005, lift=t, bevel=.004, cut=.12 if r < .5 and min(w, l) > .12 else 0)
        n_ = L.nrm(k, i); q = L.at(k, i, (u0 + u1) / 2, (v0 + v1) / 2) + n_ * (t + h)
        if min(w, l) > .1:
            for x in (.12, .88):
                for y in (.12, .88): p = L.at(k, i, u0 + (u1 - u0) * x, v0 + (v1 - v0) * y) + n_ * (t + h); rod('steel', p - n_ * .01, p + n_ * .007, .01, seg=6, bevel=0, smooth=False)
        if .5 < r < .68: rod('frame', q - n_ * .01, q + n_ * .012, min(w, l) * .2, seg=6, bevel=0, smooth=False)
    mu, mv = (u[1] - u[0]) * .07, (v[1] - v[0]) * .08; cell(u[0] + mu, u[1] - mu, v[0] + mv, v[1] - mv, depth)
def yz(mat, x0, x1, prof, bevel=.012):                       # flat plate: outline in (y, z), thickness along x
    return Loft(mat, [[(x0, y, z) for y, z in prof], [(x1, y, z) for y, z in prof]], bevel)
def claw(x, y, yaw, L, w, mat='sand', cx=None):
    """Hinged toe: knuckle pin, jointed upper plates, steel tip, grip pad. Points along local -y from its hinge."""
    m = M.Translation(((FX if cx is None else cx) + x, y, 0)) @ rot(0, 0, yaw); P = lambda *p: tuple(m @ V(p)); q = lambda *r: [P(*p) for p in r]; N = m.to_3x3()
    rod('steel', P(-w * 1.15, 0, .23), P(w * 1.15, 0, .23), .075, seg=10, bevel=.006)
    for s in (-1, 1): box('frame', (.05, .2, .2), P(s * w * 1.02, .03, .22), (0, 0, yaw), .01); rod('steel', P(s * w * 1.12, 0, .23), P(s * w * 1.32, 0, .23), .04, seg=6, bevel=0, smooth=False)
    Loft('frame', [q((-w * .8, -L, .05), (w * .8, -L, .05), (w * .85, .08, .05), (-w * .85, .08, .05)), q((-w * .7, -L * .9, .13), (w * .7, -L * .9, .13), (w * .8, .06, .27), (-w * .8, .06, .27))], .01)
    # two armour segments with a gap, stepped like overlapping plates
    k = L * .46
    A = Loft(mat, [q((-w, -k, .09), (w, -k, .09), (w * 1.02, -.09, .1), (-w * 1.02, -.09, .1)), q((-w, -k, .22), (w, -k, .22), (w * 1.02, -.09, .3), (-w * 1.02, -.09, .3)), q((-w * .7, -k + .03, .275), (w * .7, -k + .03, .275), (w * .72, -.12, .375), (-w * .72, -.12, .375))], .01)
    B = Loft(mat, [q((-w * .86, -L * .93, .07), (w * .86, -L * .93, .07), (w * .96, -k - .025, .07), (-w * .96, -k - .025, .07)), q((-w * .8, -L * .93, .13), (w * .8, -L * .93, .13), (w * .94, -k - .025, .2), (-w * .94, -k - .025, .2)), q((-w * .55, -L * .86, .155), (w * .55, -L * .86, .155), (w * .66, -k - .05, .245), (-w * .66, -k - .05, .245))], .01)
    for Lf in (A, B):
        for i in (1, 3): Lf.plate('frame', 0, i, (.12, .88), (.2, .8), .012, .004)
    n = (N @ V((0, -.27, 1))).normalized(); slab('paint', [m @ V(p) for p in ((-w * .5, -k + .06, .288), (w * .5, -k + .06, .288), (w * .52, -.15, .372), (-w * .52, -.15, .372))], n, .03, .01, .004)
    n2 = (N @ V((0, -.24, 1))).normalized(); slab('primer', [V(p) for p in q((-w * .4, -L * .8, .168), (w * .4, -L * .8, .168), (w * .46, -k - .08, .24), (-w * .46, -k - .08, .24))], n2, .018, .006, .003)
    bolts([P(a * w * .84, b, c) for a in (-1, 1) for b, c in ((-k + .06, .262), (-.14, .335))], n, .012)
    Loft('steel', [q((-w * .72, -L - .07, .02), (w * .72, -L - .07, .02), (w * .82, -L * .9, .02), (-w * .82, -L * .9, .02)), q((-w * .68, -L - .045, .08), (w * .68, -L - .045, .08), (w * .76, -L * .88, .15), (-w * .76, -L * .88, .15))], .008)   # bite edge
    for i in range(3): box('rubber', (w * 1.7, L * .16, .05), P(0, -L * (.18 + i * .26), .045), (0, 0, yaw), .006)
    # damper from the chassis to the toe
    rod('frame', P(0, .16, .5), P(0, -.02, .43), .045, seg=8, bevel=.004); rod('steel', P(0, 0, .436), P(0, -k * .62, .33), .026, seg=8, bevel=0); box('frame', (.1, .08, .06), P(0, -k * .62, .335), (0, 0, yaw), .006)
def along(a, b):
    a, b = V(a), V(b); z = (a - b).normalized(); x = (V((1, 0, 0)) - z * z.x).normalized(); m = M((x, z.cross(x), z)).transposed().to_4x4(); m.translation = a; return m, (b - a).length
def tb(m, mat, size, loc, bevel=.005, r=(0, 0, 0)): box(mat, size, loc, r, bevel).data.transform(m)

# The hangar as a real model: built here, painted with the mechs' own worn paint (mech_look.py), its light baked, saved as hangar.glb.
#   blender -b --factory-startup -P hangar_blend.py -- [quick]        quick = small textures, for a look at the shapes
# Everything is written in the game's own directions: x right, y up, z towards the viewer. game_hangar.js moves what moves and puts the people in.
import bpy, bmesh, math, os, sys, random, time
from contextlib import contextmanager
from mathutils import Vector as V, Matrix as M, Euler
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('HANGAR_OUT', HERE); QUICK = 'quick' in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else False
T0 = time.time(); say = lambda *a: print('HANGAR', *a, round(time.time() - T0), 's', flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; RND = random.Random(7); PI = math.pi
exec(open(os.path.join(HERE, 'mech_look.py'), encoding='utf-8').read())
#               colour    rough metal wear  what shows under it
PAINTS = dict(clad=(0x5f655f, .62, .1, .8, 0x7d7f7a), clad2=(0x51585a, .6, .1, .9, 0x7d7f7a), conc=(0x6c6963, .92, 0, 0, 0), girder=(0x3b4346, .55, .25, 1, 0x8b8c88), dark=(0x23282a, .58, .4, .7, 0x74797b),
              plate=(0x4b5153, .5, .55, .9, 0x969894), yellow=(0x7d6233, .6, .05, 1, 0x4a4b48), black=(0x1c1e1e, .7, .05, .8, 0x55585a), red=(0x4f2822, .6, .05, 1, 0x7a766e), olive=(0x474c38, .7, 0, .9, 0x6f706a),
              navy=(0x34424c, .62, .05, 1, 0x7a7c7a), bone=(0x8f8b7c, .66, 0, .9, 0x74726a), wood=(0x6a553b, .92, 0, 0, 0), brass=(0x8a6c36, .35, .85, .3, 0xb09a62), line=(0x9c9684, .8, 0, 1, 0x57554f), lineY=(0x8d6a28, .8, 0, 1, 0x57554f))
MAT = make_materials(PAINTS, .6); STEEL = dict(deckp=(0x33383a, .46, .7, 1, 0x9a9c97)); MAT['deckp'] = make_materials(STEEL, .12)['deckp']; PAINTS.update(STEEL)      # the plates under the machines are walked on all day: no dust on them
GLOW = dict(cool=(0xe2eef6, 9), warm=(0xffc98a, 7), amber=(0xff8a24, 5), room=(0xb98a52, .55))
# ---------- shapes. They go into buckets: one mesh for each group and paint ----------
LAMPS = []; BUCKET = {}; GROUP = ['hall']; FR = [M()]
@contextmanager
def at(x=0, y=0, z=0, ry=0, rx=0, rz=0): FR.append(FR[-1] @ M.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4()); yield; FR.pop()
@contextmanager
def group(n): GROUP.append(n); yield; GROUP.pop()
def put(mat, vs, fs, m=None):
    m = FR[-1] @ m if m else FR[-1]; b = BUCKET.setdefault((GROUP[-1], mat), ([], [])); o = len(b[0]); b[0].extend(m @ V(v) for v in vs); b[1].extend([i + o for i in f] for f in fs)
def orient(x, y, z, ry=0, rx=0, rz=0): return M.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4()
def cb(sx, sy, sz, c):                                    # a box with every edge broken
    h = (sx / 2, sy / 2, sz / 2); c = min(c, min(h) * .6); vs = []; ix = {}
    if min(h) < .024: return [(a * h[0], b * h[1], d * h[2]) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)], [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]   # too thin for anyone to see its edge
    for a in (-1, 1):
        for b in (-1, 1):
            for d in (-1, 1):
                for k in range(3): ix[a, b, d, k] = len(vs); vs.append(tuple(s * (h[i] - (0 if i == k else c)) for i, s in enumerate((a, b, d))))
    fs = []
    for k in range(3):
        i, j = (k + 1) % 3, (k + 2) % 3
        for s in (-1, 1):
            f = []
            for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1)): t = [0] * 3; t[k] = s; t[i] = p; t[j] = q; f.append(ix[(*t, k)])
            fs.append(f if s > 0 else f[::-1])
        for p in (-1, 1):                                 # the edges that run along axis k
            for q in (-1, 1):
                def g(e, w): t = [0] * 3; t[k] = e; t[i] = p; t[j] = q; return ix[(*t, w)]
                f = [g(-1, i), g(1, i), g(1, j), g(-1, j)]; fs.append(f if p * q < 0 else f[::-1])
    for a in (-1, 1):
        for b in (-1, 1):
            for d in (-1, 1): f = [ix[a, b, d, 0], ix[a, b, d, 1], ix[a, b, d, 2]]; fs.append(f if a * b * d > 0 else f[::-1])
    return vs, fs
def box(mat, sx, sy, sz, x=0, y=0, z=0, ry=0, rx=0, rz=0, c=.018): put(mat, *cb(sx, sy, sz, c), orient(x, y, z, ry, rx, rz))
def bar(mat, a, b, w=.1, h=None, c=.012, up=(0, 1, 0)):
    a, b = V(a), V(b); d = b - a; z = d.normalized(); x = V(up).cross(z); x = x.normalized() if x.length > .01 else V((1, 0, 0)); y = z.cross(x); m = M((x, y, z)).transposed().to_4x4(); m.translation = (a + b) / 2; put(mat, *cb(w, h or w, d.length, c), m)
def ell(mat, a, b, w=.12, t=.02, up=(0, 1, 0), sx=1, sy=1):   # angle iron
    a, b = V(a), V(b); z = (b - a).normalized(); x = V(up).cross(z); x = x.normalized() if x.length > .01 else V((1, 0, 0)); y = z.cross(x); bar(mat, a + x * sx * w / 2, b + x * sx * w / 2, w, t, .004, up); bar(mat, a + y * sy * w / 2, b + y * sy * w / 2, t, w, .004, up)
def turn(mat, prof, x=0, y=0, z=0, axis='y', n=16, ry=0, rx=0, rz=0):   # turned part: (radius, height) from bottom to top
    vs = []; fs = []; k = len(prof)
    for r, h in prof:
        for i in range(n): a = i * 2 * PI / n; vs.append({'y': (r * math.cos(a), h, -r * math.sin(a)), 'z': (r * math.cos(a), r * math.sin(a), h), 'x': (h, r * math.cos(a), r * math.sin(a))}[axis])
    for j in range(k - 1): fs += [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for i in range(n)]
    fs += [list(range(n))[::-1], [(k - 1) * n + i for i in range(n)]]; put(mat, vs, fs, orient(x, y, z, ry, rx, rz))
def cyl(mat, r, h, x=0, y=0, z=0, axis='y', n=16, c=.012, **k): c = min(c, r * .4, h * .4); turn(mat, [(r - c, -h / 2), (r, -h / 2 + c), (r, h / 2 - c), (r - c, h / 2)], x, y, z, axis, n, **k)
def bolt(mat, x, y, z, axis='z', r=.025, h=.022):
    if r <= .02 and GROUP[-1] == 'hall': return            # smaller than a dot on the screen from down there
    n = 6; f = {'z': lambda a, t: (r * math.cos(a), r * math.sin(a), t), 'y': lambda a, t: (r * math.cos(a), t, -r * math.sin(a)), 'x': lambda a, t: (t, r * math.cos(a), r * math.sin(a))}[axis]
    vs = [f(i * PI / 3, 0) for i in range(n)] + [f(i * PI / 3, h) for i in range(n)]; put(mat, vs, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n, 2 * n))], M.Translation((x, y, z)))
def pipe(mat, pts, r, n=8, step=.16):                      # a hose or pipe through the points, evenly bent
    P = [V(p) for p in pts]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; L = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; k = max(2, min(14, int((c - b).length / step)))
        for j in range(k): t = j / k; L.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    L.append(P[-1]); vs = []; up = None
    for i, p in enumerate(L):
        d = (L[min(i + 1, len(L) - 1)] - L[max(i - 1, 0)]).normalized(); x = (up - d * up.dot(d)) if up else (V((0, 1, 0)).cross(d) if abs(d.y) < .9 else V((1, 0, 0)).cross(d)); x.normalize(); up = x; y = d.cross(x); vs += [p + (x * math.cos(a) + y * math.sin(a)) * r for a in (q * 2 * PI / n for q in range(n))]
    put(mat, vs, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(L) - 1) for i in range(n)] + [list(range(n))[::-1], [(len(L) - 1) * n + i for i in range(n)]])
def ring(mat, R, r, x, y, z, axis='z', n=20): c = [(R + r * math.cos(a), r * math.sin(a)) for a in (i * PI / 3 for i in range(6))]; vs = []; \
    [vs.append({'z': (p * math.cos(b), p * math.sin(b), q), 'x': (q, p * math.cos(b), p * math.sin(b)), 'y': (p * math.cos(b), q, -p * math.sin(b))}[axis]) for b in (i * 2 * PI / n for i in range(n)) for p, q in c]; \
    put(mat, vs, [[i * 6 + j, ((i + 1) % n) * 6 + j, ((i + 1) % n) * 6 + (j + 1) % 6, i * 6 + (j + 1) % 6] for i in range(n) for j in range(6)], M.Translation((x, y, z)))
def quad(mat, w, h, x, y, z, ry=0, rx=0): put(mat, [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [[0, 1, 2, 3]], orient(x, y, z, ry, rx))
# Bahnschrift, the font of the menus, draws letters from overlapping shapes, and Blender leaves holes where they overlap
FONT = next((bpy.data.fonts.load(f) for f in ('C:/Windows/Fonts/ARIALNB.TTF', 'C:/Windows/Fonts/framd.ttf', 'C:/Windows/Fonts/arialbd.ttf') if os.path.exists(f)), None)
def text(mat, s, h, x, y, z, ry=0, rx=0, w=None):          # stencil letters, painted on: h = height of the capitals
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.size = h * 1.4; c.resolution_u = 2
    if FONT: c.font = FONT
    o = bpy.data.objects.new('t', c); SC.collection.objects.link(o); bpy.context.view_layer.update(); me = o.to_mesh(); k = min(1, w / max(.01, max(v.co.x for v in me.vertices) * 2)) if w else 1
    P = [v.co.copy() for v in me.vertices]; F = {}
    for p in me.polygons:                                  # each piece once, and all facing forward
        q = list(p.vertices); area = sum(P[q[i - 1]].x * P[q[i]].y - P[q[i]].x * P[q[i - 1]].y for i in range(len(q))); F[frozenset(q)] = q if area > 0 else q[::-1]
    put(mat, [(c.x * k, c.y, 0) for c in P], list(F.values()), orient(x, y, z, ry, rx)); o.to_mesh_clear(); bpy.data.objects.remove(o)
def stripes(w, h, x, y, z, ry=0, rx=0, step=None):         # hazard stripes, black and yellow side by side
    s = step or h * .8; m = orient(x, y, z, ry, rx); n = int((w + h) / s) + 2
    for i in range(n):
        a = -w / 2 - h + i * s; P = [(a, -h / 2), (a + s, -h / 2), (a + s + h, h / 2), (a + h, h / 2)]
        for lim, sg in ((-w / 2, 1), (w / 2, -1)):        # cut at both ends
            out = []
            for j in range(len(P)):
                p, q = P[j - 1], P[j]; ip, iq = (p[0] - lim) * sg >= 0, (q[0] - lim) * sg >= 0
                if ip != iq: t = (lim - p[0]) / (q[0] - p[0]); out.append((lim, p[1] + (q[1] - p[1]) * t))
                if iq: out.append(q)
            P = out
            if len(P) < 3: break
        if len(P) > 2: put('yellow' if i % 2 else 'black', [(*p, 0) for p in P], [list(range(len(P)))], m)
def panels(mat, w, h, deep=2, z=0, alt=('plate', 'dark', 'olive')):   # armour like the mechs': a face broken into small bolted plates. Centre at 0, looking along z
    def cell(x0, x1, y0, y1, n):
        a, b = x1 - x0, y1 - y0
        if n and max(a, b) > .5:
            f = RND.uniform(.34, .66)
            if a > b * RND.uniform(.8, 1.25): m = x0 + a * f; cell(x0, m, y0, y1, n - 1); cell(m, x1, y0, y1, n - 1)
            else: m = y0 + b * f; cell(x0, x1, y0, m, n - 1); cell(x0, x1, m, y1, n - 1)
            return
        r = RND.random(); t = RND.choice((.03, .045, .06)); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; a -= .025; b -= .025
        if min(a, b) < .06: return
        if r < .12 and min(a, b) > .25: return louvre(a, b, cx, cy, z)
        box(alt[0] if r > .93 else alt[1] if r > .85 else mat, a, b, t, cx, cy, z + t / 2, c=.012)
        if min(a, b) > .22:
            for p in (-1, 1):
                for q in (-1, 1): bolt('steel', cx + p * (a / 2 - .06), cy + q * (b / 2 - .06), z + t, r=.02)
        if .45 < r < .6 and min(a, b) > .4: box(mat, a * .55, b * .5, .03, cx, cy, z + t + .012, c=.01); box('dark', min(.3, a * .3), .035, .05, cx, cy, z + t + .05)
    cell(-w / 2, w / 2, -h / 2, h / 2, deep)
def louvre(w, h, x, y, z):
    box('black', w, h, .02, x, y, z + .01, c=.004); n = max(3, int(h / .11))
    for s in (-1, 1): box('girder', .05, h, .09, x + s * (w / 2 - .025), y, z + .045, c=.008); box('girder', w, .05, .09, x, y + s * (h / 2 - .025), z + .045, c=.008)
    for i in range(n): box('girder', w - .08, .012, .09, x, y - h / 2 + (i + .7) * h / (n + .4), z + .045, 0, .65, c=.003)
def column(x, h, mat='girder', lamp=True):              # a steel I-beam standing at the wall, on a bolted foot
    box(mat, .5, h, .045, x, h / 2, .52, c=.008); box(mat, .5, h, .045, x, h / 2, .06, c=.008); box(mat, .035, h, .46, x, h / 2, .29, c=.004)
    box('conc', 1.0, .3, 1.0, x, .15, .4, c=.03); box('plate', .8, .05, .8, x, .325, .4, c=.008)
    for a in (-.32, .32):
        for b in (.1, .7): bolt('steel', x + a, .35, b, 'y', .04, .07)
    for i in range(int(h / 3.2)):
        y = 2.7 + i * 3.35; box('plate', .44, .025, .42, x, y, .29, c=.004); box('plate', .34, .6, .03, x, y + .3, .555, c=.006)
        for a in (-.11, .11):
            for b in (.1, .3, .5): bolt('steel', x + a, y + b, .57, r=.026)
    # a caged lamp on every second column: warm pools along the walls
    if lamp:
        box('dark', .3, .16, .16, x, 5.35, .62, c=.02); turn('dark', [(.15, 0), (.15, .03)], x, 5.12, .72, n=16); quad('G_warm', .2, .2, x, 5.115, .72, 0, PI / 2); [bar('steel', (x + a, 5.24, .72), (x + a, 5.02, .72), .012) for a in (-.13, .13)]
        LAMPS.append((tuple(FR[-1] @ V((x, 5.05, .8))), 'warm'))
def cladding(x0, x1, y0, y1, mat, z=0):                    # pressed steel sheet, screwed on
    n = max(2, round((x1 - x0) / .36)); p = (x1 - x0) / n; vs = []; pr = []
    for i in range(n): a = x0 + i * p; pr += [(a, 0), (a + p * .38, 0), (a + p * .5, .07), (a + p * .88, .07)]
    pr.append((x1, 0)); vs = [(a, y, z + d) for y in (y0, y1) for a, d in pr]; k = len(pr); put(mat, vs, [[i, i + 1, k + i + 1, k + i] for i in range(k - 1)])
    for i in range(0, n, 2):
        for y in (y0 + .1, y1 - .12): bolt('steel', x0 + (i + .69) * p, y, z + .07, r=.018, h=.012)
def wall(cols, top=17.2, skip=(), broken=None):            # local: x along, z into the room
    a, b = cols[0], cols[-1]; box('conc', b - a + 1, .1, .2, (a + b) / 2, top, -.1)
    for i, (l, r) in enumerate(zip(cols, cols[1:])):
        if i in skip: continue
        l += .2; r -= .2; w = r - l; m = (l + r) / 2
        for k in (0, 1):                                  # cast concrete below, with the marks of its mould
            cx = l + w * (.25 + .5 * k); box('conc', w / 2 - .02, 2.55, .3, cx, 1.28, -.02, c=.025)
            for p in (-.3, .3):
                for q in (.6, 1.9): cyl('black', .035, .01, cx + p * w / 2, q, .132, 'z', 10)
        box('girder', w, .12, .36, m, 2.62, .02, c=.01); y = 2.7
        for j, h in enumerate((3.55, 3.4, 3.4, 3.4)):
            c = RND.uniform(.35, .65)
            for s, (p, q) in enumerate(((l, l + w * c), (l + w * c - .03, r))):
                if broken == (i, j, s):
                    box('black', q - p, h, .02, (p + q) / 2, y + h / 2, -.32)
                    for u in range(4): box('girder', .05, h, .08, p + .2 + u * (q - p - .3) / 3, y + h / 2, -.2)
                    for u in range(7): x = p + .3 + u * .27; e = RND.uniform(.6, 2.1); pipe(('rubber', 'red', 'rubber', 'yellow')[u % 4], [(x, y + h, -.1), (x + .05, y + h * .7, .12), (x - .08, y + h - e - .4, .2), (x + .1, y + h - e - .7, .3)], .024, 6)
                    box('clad', 1.1, h * .9, .03, q - .2, y + h * .47, .28, .35, 0, -.06); continue
                cladding(p, q, y - .05, y + h, RND.choice(('clad', 'clad', 'clad', 'clad2', 'clad', 'girder')), -.06 + .012 * (j % 2) + .008 * s)
            box('girder', w, .16, .05, m, y + h, .16, c=.008); box('girder', w, .03, .14, m, y + h + .07, .1, c=.005); box('girder', w, .03, .14, m, y + h - .07, .1, c=.005)
            for p in (l + .1, r - .1): box('plate', .16, .3, .03, p, y + h, .2, c=.006); bolt('steel', p, y + h - .08, .215); bolt('steel', p, y + h + .08, .215)
            y += h
    for i, x in enumerate(cols): column(x, top, lamp=abs(x) > 4 or cols[0] > -20)
def cabinet(x, y, z=.1, w=1.1, h=1.5):                    # switch cabinet with its conduits
    box('plate', w, h, .32, x, y, z + .16); box('navy', w * .9, h * .92, .03, x, y, z + .33, c=.012); box('dark', .05, .2, .05, x + w * .36, y, z + .37); box('bone', .3, .2, .006, x - w * .15, y + h * .3, z + .348)
    for i in range(3): cyl(('red', 'olive', 'yellow')[i], .035, .05, x - .25 + i * .2, y + .08, z + .36, 'z', 10)
    for k in (-.3, -.1, .15): pipe('steel', [(x + k, y + h / 2, z + .15), (x + k, y + h / 2 + .7, z + .13), (x + k * .8, y + h / 2 + 1.6, z + .1)], .03, 8)
    text('line', 'DANGER 400 V', .07, x, y - h * .32, z + .347)
def valve(x, y, z, r, mat='red'):
    for s in (-1, 1): cyl('steel', r * 1.6, .05, x, y + s * .2, z, n=14); [bolt('steel', x + r * 1.3 * math.cos(a), y + s * .2 + .02, z + r * 1.3 * math.sin(a), 'y', .014) for a in (0, 1.05, 2.1, 3.14, 4.19, 5.24)]
    turn('dark', [(r, -.18), (r * 1.4, -.08), (r * 1.4, .08), (r, .18)], x, y, z, n=14); cyl('steel', .03, .26, x, y, z + r + .1, 'z', 8); ring(mat, .16, .018, x, y, z + r + .24); [bar(mat, (x - .16 * math.cos(a), y - .16 * math.sin(a), z + r + .24), (x + .16 * math.cos(a), y + .16 * math.sin(a), z + r + .24), .022) for a in (.4, 1.45, 2.5)]
def riser(x, z, r, mat, top=16.5, v=None):                 # pipe up the wall: flanges, brackets, a valve
    cyl(mat, r, top, x, top / 2, z, n=14)
    for y in (3.1, 6.4, 9.8, 13.2): cyl('steel', r * 1.5, .07, x, y, z, n=14); cyl('steel', r * 1.5, .07, x, y + .075, z, n=14); box('girder', r * 3.4, .06, .08, x, y - .6, z - r); box('dark', r * 2.4, .1, r * 2.3, x, y - .6, z, c=.01)
    if v: valve(x, v, z, r)
def extinguisher(x, y, z): turn('red', [(.085, 0), (.1, .03), (.1, .46), (.07, .54), (.03, .57), (.03, .62)], x, y, z, n=14); box('dark', .16, .03, .04, x, y + .64, z + .02); pipe('rubber', [(x, y + .6, z + .03), (x + .12, y + .5, z + .08), (x + .11, y + .2, z + .08)], .013, 6); box('bone', .1, .13, .01, x, y + .28, z + .098)
# ---------- the hall ----------
GAP, BACK, SIDE = 6.4, -13., 24.
COLS = [-22.9, -16.5, -10.1, -3.7, 3.7, 10.1, 16.5, 22.9]
with at(0, 0, BACK):
    wall([-24.2] + COLS[1:-1] + [24.2], skip=(3,), broken=(2, 1, 0))
    for x in (-3.7, 3.7): stripes(.48, 1.8, x, 1.3, .546, step=.26)
    for i in range(7): bar('dark', (-3.5, 9.75 + i * .02, .1), (3.5, 9.75 + i * .02, .1), .02)
    cladding(-3.5, 3.5, 13.9, 17.2, 'clad', -.05); box('conc', 7, .5, .4, 0, 9.65, -.02)
    # air duct high up, with collars, hangers and outlets
    for s in (-1, 1):
        cyl('plate', .46, 15.6, s * 16.0, 15.0, .95, 'x', 20)
        for i in range(10): cyl('steel', .5, .05, s * (8.6 + i * 1.6), 15.0, .95, 'x', 20, .008)
        for i in range(5): X = s * (9.4 + i * 3.2); bar('dark', (X, 15.4, .95), (X, 17.2, .95), .03); box('dark', .06, 1.02, 1.0, X, 15, .95, c=.01) if i % 2 else louvre(.9, .4, X, 14.62, 1.35)
        for j, (y, r, m) in enumerate(((13.95, .1, 'red'), (13.65, .07, 'yellow'), (13.38, .09, 'steel'))): cyl(m, r, 17.5, s * 15.2, y, .72, 'x', 12); [cyl('steel', r * 1.5, .09, s * (7 + q * 3.3), y, .72, 'x', 12) for q in range(6)]
        # cable tray with its rungs and a bundle in it
        for o in (.5, .98): bar('steel', (s * 4.0, 8.6, o), (s * 23.8, 8.6, o), .02, .12)
        for i in range(48): box('steel', .035, .02, .48, s * (4.2 + i * .41), 8.55, .74, c=.003)
        for i, m in enumerate(('rubber', 'rubber', 'red', 'rubber', 'navy', 'rubber')): pipe(m, [(s * (4 + q * 2.2), 8.62 + .025 * ((q + i) % 3), .56 + i * .068 + .02 * math.sin(q * 2 + i)) for q in range(10)], .033, 6, .5)
        for i in range(6): X = s * (5 + i * 3.5); bar('girder', (X, 8.5, .1), (X, 8.5, 1.02), .05); bar('girder', (X, 8.0, .1), (X, 8.47, .9), .04)
        riser(s * 4.6, .72, .15, 'steel', v=1.75); riser(s * 5.05, .7, .09, 'yellow', v=2.35); riser(s * 5.36, .7, .09, 'red', v=1.35)
        cabinet(s * 12.6, 1.9, .14); cabinet(s * 14.0, 1.9, .14, .8, 1.1); louvre(1.7, 1.5, s * 8.6, 11.2, .06); louvre(1.7, 1.5, s * 14.9, 4.6, .06)
        for i in range(3): X = s * (6.6 + i * .16); pipe('steel', [(X, 2.7, .18), (X, 5.5, .2), (X, 8.5, .5)], .024, 6, .6)
        box('dark', .34, .4, .16, s * 6.76, 2.3, .22); box('girder', .5, .3, .5, s * 11, 6.9, .5); turn('dark', [(.1, 0), (.24, .3), (.26, .34)], s * 11, 6.95, .75, 'z', 14)
    for x in (8.4, -8.9):                                  # fire point: board, extinguishers, a hose reel
        box('red', 1.5, 1.5, .06, x, 1.65, .17); text('bone', 'FIRE POINT', .13, x, 2.25, .203); extinguisher(x - .45, 1.1, .32); extinguisher(x - .15, 1.1, .32); ring('dark', .24, .07, x + .4, 1.5, .3); ring('rubber', .17, .05, x + .4, 1.5, .33); cyl('red', .1, .2, x + .4, 1.5, .3, 'z', 12)
    box('dark', 2.1, 1.5, .08, -8.5, 3.95, .16); box('bone', 1.98, 1.06, .02, -8.5, 3.78, .21); box('olive', 1.98, .3, .02, -8.5, 4.5, .21); text('bone', 'DAYS WITHOUT ACCIDENT', .12, -8.5, 4.5, .223, w=1.8); box('black', .9, .62, .03, -8.5, 3.86, .225); text('yellow', '003', .42, -8.5, 3.86, .243); text('black', 'BEST  11', .1, -8.5, 3.42, .222)
    cyl('dark', .5, .12, 3.7, 7.35, .62, 'z', 28); cyl('bone', .44, .02, 3.7, 7.35, .69, 'z', 28)
    for i in range(12): a = i * PI / 6; box('black', .02 if i % 3 else .035, .09, .004, 3.7 + .36 * math.sin(a), 7.35 + .36 * math.cos(a), .702, rz=-a, c=.001)
    for a, l, w in ((2.75 * PI / 6, .22, .035), (47 * PI / 30, .33, .02)): box('black', w, l, .006, 3.7 + l / 2 * math.sin(a), 7.35 + l / 2 * math.cos(a), .71, rz=-a, c=.001)
    text('line', '01', 1.5, -13.3, 11.4, .1); text('line', '02', 1.5, 13.3, 11.4, .1); text('line', 'BAY 03', .9, 19.6, 11.4, .1)
    # ---------- the blast door: two armoured leaves in a box girder frame, light behind the gap ----------
    for s in (-1, 1):
        box('girder', .62, 9.6, .8, s * 3.1, 4.8, .5, c=.04)
        with at(s * 3.1, 4.8, .9): panels('girder', .56, 9.3, 4)
        for i in range(5): Y = .9 + i * 2; box('dark', .5, .5, .3, s * 2.72, Y, .98, c=.03); cyl('steel', .1, .62, s * 2.72, Y, 1.13, n=14); bolt('steel', s * 2.72, Y + .31, 1.13, 'y', .07, .05)
        box('dark', 2.6, 8.9, .3, s * 1.36, 4.5, .5, c=.03)
        with at(s * 1.36, 4.5, .65): panels('plate', 2.5, 8.7, 5, alt=('girder', 'dark', 'olive'))
        for i in range(4):
            Y = 1.35 + i * 2.1; box('girder', 2.35, .3, .16, s * 1.36, Y, .79, c=.03); box('girder', 2.35, .1, .28, s * 1.36, Y, .8, c=.02)
            for j in range(6): bolt('steel', s * (.42 + j * .38), Y + .1, .87, r=.03)
        cyl('dark', .3, .12, s * .62, 4.5, .86, 'z', 20); ring('steel', .3, .035, s * .62, 4.5, 1.02); cyl('steel', .07, .25, s * .62, 4.5, 1.0, 'z', 12); [bar('steel', (s * .62, 4.5, 1.02), (s * .62 + .3 * math.cos(a), 4.5 + .3 * math.sin(a), 1.02), .035) for a in (.5, 2.6, 4.7)]
        for Y in (3.4, 5.6): bar('steel', (s * .3, Y, .9), (s * 2.3, Y, .9), .09)
        stripes(.3, 8.6, s * .24, 4.5, .735, step=.3)
    box('girder', 7.0, .75, .95, 0, 9.35, .5, c=.04); stripes(6.6, .5, 0, 9.35, .98, step=.4); box('dark', 1.5, .2, .3, 0, 9.85, .9); quad('G_amber', 1.3, .12, 0, 9.85, 1.055); quad('G_warm', .07, 8.6, 0, 4.4, .56); box('steel', 6.2, .1, .9, 0, .05, .6)
    text('bone', '7', 1.9, -1.75, 6.55, .74)
# ---------- control room up on the wall ----------
with at(0, 12, BACK):
    for s, y in ((-1, -1.55), (1, 1.65)):
        box('girder', 13, 1.0 if s < 0 else .75, 2.2, 0, y, 1.4)
        with at(0, y, 2.5): panels('clad2', 12.9, .95 if s < 0 else .7, 5, alt=('clad', 'girder', 'dark'))
    for s in (-1, 1): box('girder', .3, 2.6, 2.2, s * 6.35, .15, 1.4); bar('girder', (s * 5.6, -4.1, .3), (s * 5.6, -2.1, 2.5), .16); bar('girder', (s * 2.9, -3.2, .3), (s * 2.9, -2.1, 2.2), .14)
    box('dark', 13.6, .16, 3.0, 0, -2.13, 1.7); box('dark', 13.8, .14, 3.0, 0, 2.1, 1.6); quad('G_room', 12.6, 2.5, 0, .15, .5)
    for i in range(27): box('steel', .03, .02, .55, -6.6 + i * .51, -2.03, 2.9, c=.003)
    for h in (.5, 1.0): bar('yellow', (-6.7, -2.05 + h, 3.15), (6.7, -2.05 + h, 3.15), .045)
    for i in range(9): bar('yellow', (-6.7 + i * 1.675, -2.05, 3.15), (-6.7 + i * 1.675, -1.05, 3.15), .045)
    box('dark', 7.2, .72, .06, 0, -1.55, 2.62); [bolt('steel', a * 3.5, -1.55 + b * .28, 2.65) for a in (-1, 1) for b in (-1, 1)]; text('bone', 'DEPOT 7   BAY CONTROL', .4, 0, -1.55, 2.656)
    for x in (-3.8, 0, 3.8): box('dark', 2.5, .08, .4, x, 1.24, 1.6); quad('G_warm', 2.3, .3, x, 1.19, 1.6, 0, PI / 2)
    for i in range(6):
        box('dark', .2, 2.6, .3, -6.12 + i * 2.45, .15, 2.58)
        for y in (-.8, 1.1): bolt('steel', -6.12 + i * 2.45, y, 2.73, r=.03)
    for i in range(5):
        x = -4.9 + i * 2.45; box('dark', 2.25, .1, .2, x, -1.0, 2.55); box('dark', 2.25, .1, .2, x, 1.28, 2.55)
        n = (11, 3, 0, 6, 2)[i]
        for k in range(n): box('bone', 2.14, .012, .09, x + .0, 1.2 - k * .12, 2.38, 0, .5, .012 * (i == 3), c=.003)
    for x in (-3.6, .1, 4.3):                              # desks: screens seen from behind, a lamp, a mug, papers
        box('dark', 1.9, .06, .6, x, -.38, 2.0); [box('steel', .06, .9, .5, x + k * .85, -.85, 2.0) for k in (-1, 1)]; box('dark', .62, .4, .05, x - .55, -.1, 2.1, .2); box('girder', .3, .2, .05, x - .55, -.1, 2.14, .2); box('steel', .05, .2, .05, x - .55, -.28, 2.1); cyl('bone', .045, .11, x + .62, -.29, 2.1, n=12); box('bone', .22, .012, .3, x + .2, -.345, 1.95, .2)
        pipe('dark', [(x + .85, -.35, 1.9), (x + .8, 0, 1.92), (x + .62, .12, 1.98)], .014, 6); turn('dark', [(.09, 0), (.03, .1)], x + .6, .03, 1.98, n=12)
    box('girder', 1.7, 1.0, .3, -1.7, -.5, .75); [box(m, .09, .32 + .05 * (i % 3), .24, -2.4 + i * .1, .18 + .025 * (i % 3), .78) for i, m in enumerate(('navy', 'olive', 'red', 'bone', 'navy', 'olive', 'bone', 'olive', 'navy', 'red', 'bone', 'olive'))]
    for x in (-1.75, 1.95): box('dark', 1.5, .92, .1, x, .55, .8)
# ---------- side walls ----------
for s in (-1, 1):
    with at(s * SIDE, 0, 4, -s * PI / 2):
        wall([-17 + i * 5.6 for i in range(8)])
        for i, x in enumerate((-14.2, -8.6, -3, 2.6)): (cabinet(x, 4.4, .05), None)[1] if i % 2 else louvre(1.8, 1.6, x, 4.4, .05)
        cyl('plate', .4, 38, 2, 13.4, .9, 'x', 18); [cyl('steel', .44, .05, -14 + i * 2.0, 13.4, .9, 'x', 18, .008) for i in range(18)]
        for j, r in enumerate((.09, .06)): cyl(('steel', 'red')[j], r, 38, 2, 11.9 - j * .3, .7, 'x', 10)
        for i in range(7): turn('dark', [(.08, 0), (.3, .22), (.32, .3)], -14 + i * 5.6 + 2.8, 9.0, .5, 'z', 16, rx=.5); bar('dark', (-11.2 + i * 5.6, 9.2, .1), (-11.2 + i * 5.6, 9.05, .55), .05)
    box('girder', .3, .06, 38, s * 21.0, 16.2, 6); box('girder', .3, .06, 38, s * 21.0, 15.65, 6); box('girder', .05, .5, 38, s * 21.0, 15.93, 6); box('steel', .1, .12, 38, s * 21.0, 16.29, 6)
    for i in range(7): z = -13 + i * 5.6; box('girder', 2.6, .35, .3, s * 22.6, 15.4, z); bar('girder', (s * 23.6, 13.6, z), (s * 21.4, 15.2, z), .2)
# ---------- roof: pressed sheet on purlins, trusses of angle iron, hall lamps ----------
with group('roof'):
    put('clad2', [(-25, 20.4, -14), (25, 20.4, -14), (25, 20.4, 26), (-25, 20.4, 26)], [[0, 1, 2, 3]])
    for i in range(20): bar('girder', (-25, 20.2, -13 + i * 2), (25, 20.2, -13 + i * 2), .1, .24)
    for i in range(8):
        z = -11 + i * 5.4
        for y in (17.3, 19.7): [ell('girder', (-24, y, z + o), (24, y, z + o), .17, .025, sx=k, sy=1 if y < 18 else -1) for o, k in ((-.05, -1), (.05, 1))]
        for k in range(-12, 12): bar('girder', (k * 2, 19.6 if k & 1 else 17.4, z), (k * 2 + 2, 17.4 if k & 1 else 19.6, z), .1, .07); box('plate', .5, .4, .03, k * 2, 19.5 if k & 1 else 17.5, z + .1, c=.006)
        for x in (-15, -5, 5, 15):
            bar('dark', (x, 17.3, z + 1.2), (x, 19.9, z + 1.2), .03); turn('dark', [(.12, .5), (.14, .3), (.55, .02), (.58, 0)][::-1], x, 16.7, z + 1.2, n=20); put('G_cool', [(.5 * math.cos(a), 0, -.5 * math.sin(a)) for a in (q * PI / 8 for q in range(16))][::-1], [list(range(16))], M.Translation((x, 16.69, z + 1.2))); LAMPS.append(((x, 16.6, z + 1.2), 'cool'))
# ---------- one gantry per mech ----------
def rail(x0, x1, y, z):
    n = max(2, round(abs(x1 - x0) / .8))
    for h in (.55, 1.05): pipe('yellow', [(x0, y + h, z), ((x0 + x1) / 2, y + h, z), (x1, y + h, z)], .025, 8, 1)
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; cyl('yellow', .025, 1.05, x, y + .52, z, n=8); box('dark', .12, .02, .12, x, y + .01, z, c=.004); turn('yellow', [(.034, -.03), (.034, .03)], x, y + .55, z, n=8)
    bar('yellow', (x0, y + .07, z), (x1, y + .07, z), .012, .14)
def ladder(x, z, y1, ry=0, n=12):
    with at(x, 0, z, ry):
        for o in (-.26, .26): bar('yellow', (o, .02, 0), (o, y1, 0), .035, .07); box('dark', .12, .03, .16, o, .03, 0)
        for i in range(n): cyl('steel', .018, .5, 0, .5 + i * .42, 0, 'x', 8)
def deck(x, y, z, w, d):                                   # a walkway: channel frame round open grating
    for k in (-1, 1): box('girder', w, .2, .07, x, y - .02, z + k * (d / 2 - .035), c=.008); box('girder', .07, .2, d, x + k * (w / 2 - .035), y - .02, z, c=.008)
    for i in range(int(w / .1)): box('plate', .014, .05, d - .12, x - w / 2 + .1 + i * .1, y + .05, z, c=.002)
    for i in range(5): box('plate', w - .1, .03, .014, x, y + .05, z - d / 2 + .2 + i * (d - .4) / 4, c=.002)
    for i in range(3): bar('girder', (x - w / 2 + (i + .5) * w / 3, y - .06, z - d / 2), (x - w / 2 + (i + .5) * w / 3, y - .06, z + d / 2), .08, .12)
with group('kit'):
    for name, sx in (('first', -1), ('light', 1)):
        x = sx * GAP
        for k in (-1, 1):
            X = x + k * 4.1
            for a in (-1, 1):
                for b in (-1, 1): ell('girder', (X + a * .5, .35, -4.6 + b * .55), (X + a * .5, 12, -4.6 + b * .55), .2, .03, (0, 0, 1), sx=-a, sy=-b)
            for i in range(9):
                y = .7 + i * 1.28; f = 1 if i % 2 else -1
                for b in (-1, 1):
                    z = -4.6 + b * .53; bar('girder', (X - f * .45, y, z), (X + f * .45, y + 1.28, z), .08, .05); bar('girder', (X - .5, y, z), (X + .5, y, z), .08, .06)
                    for a in (-1, 1): box('plate', .24, .26, .02, X + a * .4, y, z + b * .045, c=.005); [bolt('steel', X + a * .4 + p, y + q, z + b * .05, r=.018) for p in (-.07, .07) for q in (-.08, .08) if b > 0]
                bar('girder', (X + k * .48, y, -5.1), (X + k * .48, y + 1.28, -4.1), .07, .05)
            box('conc', 1.7, .3, 1.9, X, .15, -4.6, c=.04); box('plate', 1.35, .06, 1.5, X, .33, -4.6); [bolt('steel', X + a * .6, .36, -4.6 + b * .68, 'y', .04, .08) for a in (-1, 1) for b in (-1, 1)]
            box('dark', .5, .7, .3, X, 1.5, -3.95); box('plate', .42, .6, .03, X, 1.5, -3.79); cyl('red', .06, .06, X + .08, 1.6, -3.76, 'z', 12); cyl('olive', .035, .05, X - .1, 1.6, -3.76, 'z', 10)      # its control box
            for q in (-.14, 0, .14): pipe('rubber', [(X + q, 1.85, -3.95), (X + q, 4, -4.0), (X + q * 1.3, 8, -4.0), (X + q, 11.5, -4.1)], .03, 6, .7)
            deck(x + k * 5.9, 4.4, -2.5, 3.4, 1.8); rail(x + k * 4.3, x + k * (7.5 if k == sx else 5.9), 4.48, -1.65)
            box('girder', .16, 4.1, .16, x + k * 7.3, 2.15, -3.2); box('plate', .4, .04, .4, x + k * 7.3, .02, -3.2); bar('girder', (x + k * 4.5, 3, -4.2), (x + k * 7.2, 4.3, -2.6), .1, .14)
            if k == sx:
                ladder(x + k * 7.75, -2.6, 5.5, PI / 2); Q = x + k * 4.42           # the hose coupling the fitter is working on
                with at(Q, 6.78, -2.3):
                    box('dark', .46, .46, .66, c=.03); box('plate', .5, .1, .72, 0, .2, 0); [bolt('steel', a, .25, b, 'y') for a in (-.18, .18) for b in (-.28, .28)]; box('plate', .4, .05, .56, 0, -.27, 0)
                    with at(0, 0, .33): panels('plate', .42, .4, 1)
                bar('girder', (Q, 6.9, -2.6), (Q, 6.9, -4.2), .14)
                for o in (-.2, 0, .2): turn('brass', [(.05, -.12), (.065, -.1), (.065, 0), (.045, .02), (.045, .12)], Q, 6.4, -2.3 + o, n=12); pipe('rubber', [(Q - k * .2, 6.9, -2.3 + o), (Q - k * .7, 7.1, -2.4 + o), (Q - k * .8, 8.2, -3.3), (Q - k * .3, 9.2, -4.1)], .042)
            box('girder', .34, .34, 3, x + k * 3.75, 7.9, -3.2); cyl('steel', .06, 2.4, x + k * 3.75, 8.16, -3.0, 'z', 12); cyl('dark', .1, 1.2, x + k * 3.75, 8.16, -3.7, 'z', 14)
            for pts, r in (([(3.4, 11.6, -4.4), (2.6, 8.9, -3.6), (1.5, 7.9, -2.7), (.8, 6.8, -1.7)], .075), ([(3.55, 11.6, -4.3), (2.8, 9.2, -3.4), (1.7, 8.1, -2.6), (.95, 7.1, -1.7)], .045), ([(4.0, .5, -4), (3.7, .12, -1.5), (3.9, .1, 1.5), (3.5, .12, 2.4)], .055), ([(4.1, .5, -4), (4.05, .06, -1.2), (3.8, .06, 1.2), (4.2, .06, 3.0)], .05), ([(3.2, 11.5, -4.4), (2.9, 10.1, -3.9), (1.8, 10.4, -3.8), (1.1, 11.5, -4.4)], .055)): pipe('rubber', [(x + k * a, b, c) for a, b, c in pts], r, 10)
            turn('steel', [(.1, -.1), (.12, -.08), (.12, .08), (.1, .1)], x + k * .8, 6.85, -1.75, n=12)
            box('dark', .5, .2, .5, X, 12.62, -4)
            # floor lamp: feet, yoke, finned housing, handle, cable
            lx = x + k * (3.5 if k == sx else 1.9); a = math.atan2(x - lx, -4.4)
            with at(lx, 0, 4.15, a):
                for q in (-1, 1): bar('dark', (q * .34, .03, -.42), (q * .34, .03, .42), .05); bar('yellow', (q * .4, .04, 0), (q * .4, .66, 0), .035, .07); cyl('dark', .06, .07, q * .44, .62, 0, 'x', 12)
                bar('dark', (-.34, .05, -.3), (.34, .05, -.3), .05)
                with at(0, .62, 0, 0, -.62):
                    box('dark', .68, .5, .2, c=.03); box('yellow', .74, .56, .06, 0, 0, .13, c=.012); quad('G_cool', .6, .42, 0, 0, .165)
                    for i in range(9): box('plate', .6, .014, .13, 0, -.2 + i * .05, -.15, c=.003)
                    pipe('rubber', [(-.2, .26, -.05), (-.17, .37, -.06), (.17, .37, -.06), (.2, .26, -.05)], .02, 8, .06); box('dark', .16, .12, .1, .15, -.1, -.24)
                pipe('rubber', [(.15, .5, -.35), (.2, .06, -.75), (.6, .025, -1.2), (.3, .025, -1.9)], .022, 6)
        # beam across, with its sign
        for y in (11.72, 12.48): box('girder', 9.6, .06, 1.3, x, y, -4.6, c=.008)
        box('girder', 9.6, .76, .05, x, 12.1, -4.02, c=.006); box('girder', 9.6, .76, .05, x, 12.1, -5.2, c=.006); stripes(9.3, .5, x, 12.1, -3.99, step=.42)
        for i in range(9): box('plate', .03, .74, .1, x - 4.4 + i * 1.1, 12.1, -3.95, c=.005)
        for k in (-1, 1): box('dark', 1.9, .16, .5, x + k * 2.2, 11.6, -3.95); [bar('girder', (x + k * q, 12.5, -4.15), (x + k * q, 12.9, -4.15), .1) for q in (1.1,)]
        box('dark', 2.9, 1.3, .12, x, 13.2, -4.1, c=.02); box('black', 2.74, 1.14, .02, x, 13.2, -4.035); text('bone', 'BAY 01' if sx < 0 else 'BAY 02', .62, x, 13.2, -4.022, w=2.5); [bolt('steel', x + a * 1.38, 13.2 + b * .58, -4.04) for a in (-1, 1) for b in (-1, 1)]
        # the plate it stands on: heavy sections, bolted down, scuffed hazard paint along the edge
        for i in range(6):
            for j, (z, d) in enumerate(((-2.05, 3.26), (1.25, 3.26))):
                px = x - 3.25 + i * 1.3; box('deckp', 1.27, .15, d, px, .085, z, c=.014); [bolt('steel', px + a * .54, .158, z + b * (d / 2 - .1), 'y', .03, .008) for a in (-1, 1) for b in (-1, 1)]; [box('black', .16, .004, .05, px, .161, z + b * 1.1, c=.001) for b in (-1, 1)]; [box('deckp', .11, .008, .022, px + a * .16, .163, z - 1.36 + q * .16, PI / 4 * (1 if (a + q) % 2 else -1)) for a in range(-3, 4) for q in range(18)]      # tread
        for k in (-1, 1): stripes(7.7, .3, x, .1625, -.4 + k * 3.08, 0, -PI / 2, .3)
    ladder(0, -1.5, 5.6)
    # ---------- things lying about ----------
    def case(x, z, s, ry, y=0, m='olive', mark=''):         # transit case: ribs, corner irons, latches, handles
        w, h, d = s * 1.5, s * .86, s
        with at(x, y, z, ry):
            box(m, w, h * .62, d, 0, h * .33, 0, c=.03); box(m, w, h * .32, d, 0, h * .82, 0, c=.03); box('dark', w * .985, .03, d * .985, 0, h * .652, 0, c=.004)
            for a in (-1, 1):
                for b in (-1, 1): box('dark', .1, h + .02, .1, a * (w / 2 - .035), h / 2, b * (d / 2 - .035), c=.01)
                bar('steel', (a * (w / 2 + .05), h * .45, -.14), (a * (w / 2 + .05), h * .45, .14), .025)
            for a in (-.32, 0, .32): box(m, .07, h * .96, .03, a * w, h * .5, d / 2 + .008, c=.006)
            for a in (-.18, .18): box('steel', .1, .16, .03, a * w, h * .65, d / 2 + .02, c=.008); box('dark', .06, .05, .05, a * w, h * .6, d / 2 + .03)
            if mark: text('line', mark, s * .1, -w * .0, h * .33, d / 2 + .024, w=w * .22)
            for a in (-.3, .3): box('dark', .09, .04, d * .9, a * w, -.0 + .02, 0)
    def pallet(x, z, ry, y=0, w=1.2, d=1.0):
        with at(x, y, z, ry): [box('wood', .1, .1, d, a * (w / 2 - .06), .05, 0, c=.006) for a in (-1, 0, 1)]; [box('wood', w, .022, .1, 0, .112, -d / 2 + .06 + i * (d - .12) / 6, c=.004) for i in range(7)]
    def drum(x, z, m, y=0): turn(m, [(.27, 0), (.29, .02), (.285, .06), (.285, .3), (.3, .315), (.285, .33), (.285, .6), (.3, .615), (.285, .63), (.285, .86), (.295, .89), (.275, .9), (.265, .87)], x, y, z, n=20, ry=RND.uniform(0, 6)); cyl('steel', .03, .03, x + .15, y + .885, z + .05, n=10)
    def tyre(x, y, z, axis='y', R=.4): turn('rubber', [(R * .55, -.12), (R * .9, -.13), (R, -.09), (R, .09), (R * .9, .13), (R * .55, .12)], x, y, z, axis, 22)
    for a in ((-12.6, -9.6, 1.7, .1, 0, 'olive', 'FM-07'), (-12.9, -9.5, 1.3, .25, 1.48), (-15.2, -9.9, 1.9, -.08, 0, 'navy', 'DEPOT 7'), (-15.1, -9.8, 1.2, .2, 1.65), (12.4, -9.8, 1.9, -.1, 0, 'olive', 'LM-02'), (14.9, -9.6, 1.5, .15, 0, 'navy'), (14.8, -9.7, 1.3, -.1, 1.31), (-2.2, -9.7, 1.1, .5), (2.5, -9.9, 1.2, -.3, 0, 'bone'), (-20, 3, 1.6, 1.5), (-20.2, 5.8, 1.6, 1.62, 0, 'navy'), (-20.1, 4.4, 1.3, 1.5, 1.4), (20.1, 9, 1.8, 1.55), (20.3, 6.2, 1.5, 1.7, 0, 'bone'), (11.3, -7.4, .7, .4, .13, 'olive', 'TOOLS')): case(*a)
    pallet(11.3, -7.4, .4); pallet(-9.2, -8.6, .2); pallet(-9.15, -8.55, .28, .13); pallet(-9.2, -8.6, .15, .26)
    for x, z, m in ((-10.9, -8.0, 'olive'), (-10.2, -7.6, 'navy'), (-10.6, -7.2, 'yellow'), (9.4, -8.8, 'red'), (10.0, -8.3, 'red'), (-18.9, 8.2, 'navy'), (-19.7, 8.6, 'olive'), (17.9, -7, 'yellow')): drum(x, z, m)
    def tools(w, d, y, n):                                  # spanners, sockets, a rag, a mug, a torch
        for i in range(n):
            a, b, r = RND.uniform(-w, w), RND.uniform(-d, d), RND.uniform(0, 6); q = i % 5
            with at(a, y, b, r):
                if q in (0, 3): l = RND.uniform(.2, .4); box('steel', l, .014, .028, 0, .008, 0, c=.004); [cyl('steel', .032, .016, s * l / 2, .009, 0, n=6, c=.003) for s in (-1, 1)]
                elif q == 1: cyl('rubber', .02, .14, -.1, .02, 0, 'x', 8); cyl('steel', .008, .2, .07, .02, 0, 'x', 6)
                elif q == 2: [cyl('steel', .018 + .004 * s, .05, s * .06, .025, 0, n=10) for s in range(4)]
                else: put('red', [(-.12, .004, -.09), (.1, .012, -.11), (.13, .005, .08), (0, .035, .02), (-.1, .008, .1)], [[0, 3, 1], [1, 3, 2], [2, 3, 4], [4, 3, 0]][::1])
    def cart(x, z, ry, m, open_=1):                         # roller cabinet: drawers with pulls, one left open
        with at(x, 0, z, ry):
            box(m, 1.5, 1.0, .75, 0, .75, 0, c=.02); box('dark', 1.56, .05, .8, 0, 1.275, 0); [box('steel', 1.56, .06, .02, 0, 1.32, s * .39, c=.004) for s in (-1, 1)]; [box('steel', .02, .06, .8, s * .77, 1.32, 0, c=.004) for s in (-1, 1)]; box('rubber', 1.5, .012, .74, 0, 1.306, 0, c=.002)
            for i in range(5):
                o = .22 if i == open_ else 0; h = .15 if i > 1 else .2; y = .37 + sum((.2 if j < 2 else .15) + .02 for j in range(i)) + h / 2; box(m, 1.38, h, .03 + o, 0, y, .38 + o / 2, c=.008); bar('steel', (-.55, y + h * .3, .41 + o), (.55, y + h * .3, .41 + o), .022, .03)
                if o: box('black', 1.32, .01, o - .04, 0, y + h / 2 + .002, .38 + o / 2 - .01, c=.002)
            pipe('steel', [(.76, .8, -.25), (.92, .85, -.25), (.92, .85, .25), (.76, .8, .25)], .018, 8, .1)
            for a in (-.6, .6):
                for b in (-.28, .28): box('dark', .1, .12, .1, a, .2, b); cyl('rubber', .09, .05, a, .09, b, 'x', 14); cyl('steel', .04, .056, a, .09, b, 'x', 10)
            text('line', 'TOOLS', .07, -.5, 1.13, .398) if m != 'bone' else 0; tools(.62, .26, 1.312, 11)
    cart(-8.75, 3.55, .08, 'red'); cart(8.75, 3.55, -.08, 'navy', 3); cart(-12.6, 2.2, .8, 'yellow', 0); cart(12.4, -.6, -.6, 'olive')
    with at(-14, 0, -6.6):                                  # shells for the ram in their rack
        for i in range(7): x = i * .56; turn('brass', [(.17, 0), (.2, .03), (.2, .07), (.175, .1), (.175, .85), (.16, .92)], x, .26, 0, n=18); turn('olive', [(.155, 0), (.16, .3), (.13, .6), (.07, .85), (.02, .98)], x, 1.18, 0, n=18); turn('brass', [(.164, 0), (.164, .05)], x, 1.24, 0, n=18); turn('yellow', [(.163, 0), (.163, .06)], x, 1.4, 0, n=18)
        box('girder', 4.3, .12, .6, 1.68, .19, 0); [box('dark', .3, .14, .5, a, .07, 0) for a in (.1, 1.7, 3.3)]
        for z in (-.24, .24): bar('girder', (-.45, 1.0, z), (3.8, 1.0, z), .05, .08); [bar('girder', (a, .2, z), (a, 1.05, z), .06) for a in (-.4, 1.68, 3.75)]
    for i in range(4): x = -5.2 + i * .34; turn(('navy', 'bone')[i % 2], [(.13, 0), (.14, .03), (.14, 1.25), (.11, 1.4), (.045, 1.48), (.045, 1.53)], x, .02, -10.6, n=16); turn('steel', [(.06, 0), (.065, .04), (.065, .15), (.05, .17)], x, 1.53, -10.6, n=12)
    bar('girder', (-5.5, 1.1, -10.44), (-3.9, 1.1, -10.44), .03, .06); box('girder', 1.7, .05, .5, -4.7, .025, -10.6)
    for s in (-1, 1):                                       # racks along both side walls
        for r in range(2):
            z = -6 + r * 17; X = s * 21.4
            for a in (-3, 0, 3):
                for b in (-.6, .6): box('navy', .1, 6.6, .12, X + b, 3.3, z + a, c=.01); box('plate', .22, .02, .22, X + b, .01, z + a, c=.004); [box('black', .03, .06, .004, X + b, .4 + q * .3, z + a + .061, c=.001) for q in range(20)]
                for q in range(5): bar('navy', (X - .55 * (1 if q % 2 else -1), .4 + q * 1.2, z + a), (X + .55 * (1 if q % 2 else -1), 1.6 + q * 1.2, z + a), .04, .02)
            for l in range(3):
                Y = 1.2 + l * 2.1
                for b in (-.6, .6): box('yellow', .06, .16, 6.1, X + b, Y - .04, z, c=.008); [box('plate', .08, .22, .1, X + b, Y - .06, z + a * 2.92, c=.006) for a in (-1, 1)]
                for i in range(24): box('wood', 1.26, .025, .22, X, Y + .055, z - 2.88 + i * .25, c=.004)
                for i in range(5):
                    q = RND.random(); Z = z - 2.4 + i * 1.2; y = Y + .07
                    if q < .42: case(X, Z, RND.uniform(.55, .72), s * -PI / 2, y, RND.choice(('olive', 'bone', 'navy', 'olive')), RND.choice(('', 'M12', 'HYD', 'SPARES')))
                    elif q < .62: drum(X, Z, RND.choice(('olive', 'navy', 'red')), y)
                    elif q < .76: tyre(X, y + .13, Z, 'y', .45); tyre(X, y + .4, Z, 'y', .45)
                    elif q < .9: [cyl('steel', .07, 1.1, X + a * .16, y + .08 + b * .14, Z, 'z', 12) for a in (-2, -1, 0, 1, 2) for b in (0, 1)]
                    else: turn('dark', [(.25, 0), (.3, .05), (.3, .4), (.18, .46), (.18, .7)], X, y, Z, n=18); [bolt('steel', X + .24 * math.cos(a), y + .41, Z + .24 * math.sin(a), 'y') for a in range(6)]
    with at(16.8, 0, 3.2, -.9):                             # workbench with a vice and a pinboard of tools
        box('wood', 3.2, .08, 1.0, 0, 1.0, 0); box('girder', 3.2, .08, .06, 0, .93, .47)
        for a in (-1.45, 1.45): [box('girder', .08, .95, .08, a, .48, b * .4) for b in (-1, 1)]; bar('girder', (a, .3, -.4), (a, .3, .4), .05)
        box('girder', .8, .55, .85, -.8, .66, 0); [bar('steel', (-1.05, .56 + i * .2, .45), (-.55, .56 + i * .2, .45), .025) for i in range(2)]; tools(1.3, .35, 1.045, 14); box('navy', .16, .16, .3, 1.2, 1.12, .3); box('navy', .3, .14, .12, 1.2, 1.2, .5); cyl('steel', .02, .3, 1.2, 1.1, .62, 'z', 8); box('steel', .7, .03, .5, .4, .4, 0)
        box('dark', 1.26, .78, .1, -.6, 1.75, -.35); bar('steel', (-.6, 1.04, -.38), (-.6, 1.4, -.38), .06)
    for x, z, a in ((-3.05, 3.6, .55), (3.05, 3.6, -.55)):   # console: foot, sloped keyboard, screen
        with at(x, 0, z, a):
            box('dark', .9, .08, .6, 0, .04, -.05); box('girder', .42, .95, .3, 0, .55, -.08, c=.03)
            with at(0, .56, .072): panels('plate', .38, .85, 2)
            box('dark', 1.15, .08, .54, 0, 1.06, .06, 0, .16, c=.02)
            with at(0, 1.105, .06, 0, .16):
                for r in range(4): [box('bone', .042, .018, .042, -.42 + i * .05, 0, .16 - r * .052, c=.005) for i in range(14)]
                box('plate', .24, .016, .3, .4, 0, .06, c=.004); [cyl(m, .02, .03, .33 + i * .05, .015, .0, n=10, c=.004) for i, m in enumerate(('red', 'olive', 'yellow', 'bone'))]; [cyl('dark', .028, .03, .34 + i * .08, .015, .12, n=12, c=.004) for i in range(2)]
            turn('bone', [(.036, 0), (.04, .01), (.04, .1), (.034, .1), (.034, .03)], .5, 1.13, -.12, n=14); bar('steel', (0, 1.1, -.2), (0, 1.72, -.2), .09); box('dark', 1.52, .92, .1, 0, 1.95, -.17, c=.02); box('plate', 1.0, .5, .08, 0, 1.95, -.25, c=.02); louvre(.7, .3, 0, 1.95, -.24)
            for k in (-.12, .12): pipe('rubber', [(k, 1.0, -.25), (k * 1.5, .5, -.36), (k * 2, .05, -.5), (k * 6, .03, -1.2)], .02, 6)
    with at(-15.9, 0, 2.6, .75):                            # lift truck with a load on
        box('yellow', 1.25, .42, 1.8, 0, .74, -.05, c=.05)
        for s in (-1, 1): turn('rubber', [(.2, -.12), (.32, -.13), (.36, -.09), (.36, .09), (.32, .13), (.2, .12)], s * .62, .36, .72, 'x', 24); turn('bone', [(.19, -.1), (.2, -.09), (.2, .09), (.1, .11)], s * .62, .36, .72, 'x', 16); [bolt('steel', s * .62 + (.11 if s > 0 else -.13), .36 + .13 * math.cos(a), .72 + .13 * math.sin(a), 'x', .018) for a in range(6)]; turn('rubber', [(.15, -.1), (.25, -.11), (.28, -.07), (.28, .07), (.25, .11), (.15, .1)], s * .58, .28, -.95, 'x', 22); turn('bone', [(.14, -.08), (.15, -.07), (.15, .07), (.08, .09)], s * .58, .28, -.95, 'x', 14); box('yellow', .3, .06, .85, s * .6, .8, .72, c=.02); box('dark', .3, .03, .4, s * .55, .55, .05)
        turn('dark', [(.6, 0), (.66, .06), (.66, .8), (.6, .9)], 0, .5, -.95, n=20); box('yellow', 1.3, .1, .6, 0, 1.42, -1.1, c=.03); box('yellow', 1.0, .4, .8, 0, 1.18, -.45, c=.04); box('rubber', .54, .13, .5, 0, 1.49, -.3, c=.05); box('rubber', .52, .58, .13, 0, 1.84, -.6, 0, -.12, c=.05); louvre(.7, .4, 0, 1.0, -.62 + .02)
        box('dark', 1.0, .6, .16, 0, 1.22, .72, c=.03); box('dark', 1.12, .04, .75, 0, .97, .4); bar('dark', (0, 1.45, .66), (0, 1.68, .4), .05); ring('rubber', .19, .02, 0, 1.7, .4, 'y', 20); [bar('steel', (.3 + i * .07, 1.5, .62), (.3 + i * .07, 1.72, .5), .016) for i in range(3)]; [cyl('black', .025, .04, .3 + i * .07, 1.73, .5, n=8) for i in range(3)]
        for s in (-1, 1):
            pipe('dark', [(s * .56, 1.4, .78), (s * .54, 2.0, .66), (s * .5, 2.58, .42), (s * .5, 2.64, -.2), (s * .5, 2.6, -.8), (s * .55, 1.45, -1.0)], .04, 10); box('dark', .16, .14, .1, s * .56, 2.3, .62); quad('G_warm', .12, .1, s * .56, 2.3, .675)
            box('girder', .12, 2.5, .16, s * .42, 1.45, 1.02, c=.012); box('dark', .07, 2.3, .12, s * .3, 1.62, 1.06); cyl('steel', .032, 1.9, s * .18, 1.55, .98, n=12); cyl('dark', .05, 1.0, s * .18, .85, .98, n=12)
            for i in range(26): box('steel', .03, .05, .02 if i % 2 else .03, s * .1, .72 + i * .075, 1.1, c=.003)
            box('steel', .12, .62, .05, s * .3, .75, 1.22); box('steel', .12, .04, 1.25, s * .3, .47, 1.8)
        for i in range(8): bar('dark', (-.5, 2.65, -.75 + i * .16), (.5, 2.65, -.75 + i * .16), .03)
        for y in (.45, 1.5, 2.68): box('girder', .95, .12, .1, 0, y, 1.0)
        for y in (.6, 1.0): box('dark', 1.05, .09, .06, 0, y, 1.18)
        for i in range(5): box('dark', .03, .75, .03, -.44 + i * .22, 1.42, 1.19, c=.005)
        turn('G_amber', [(.06, 0), (.06, .1), (.04, .12)], 0, 2.68, -.5, n=12); text('black', '7-03', .16, .0, .76, .862); pallet(0, 1.85, 0, .49, 1.15, 1.1); case(0, 1.85, .72, 0, .62, 'navy', 'FM-07')
    # bay 3, being built: scaffold tubes and clamps round a hull frame
    for a in (-2.6, 0, 2.6):
        for b in (-9.6, -5.4):
            if a or b < -9: cyl('yellow' if b > -9 else 'steel', .05, 9.4, 19 + a, 4.7, b, n=12); box('plate', .25, .02, .25, 19 + a, .01, b)
            for y in (3, 6, 9): cyl('dark', .08, .14, 19 + a, y - .06, b, n=10)
    for y in (3, 6, 9):
        for b in (-9.6, -5.4): cyl('steel', .05, 5.6, 19, y - .06, b, 'x', 12)
        for a in (-2.6, 2.6): cyl('steel', .05, 4.4, 19 + a, y - .06, -7.5, 'z', 12)
    for s in (-1, 1): bar('steel', (19 - s * 2.6, 3, -5.36), (19, 6, -5.36), .06); pipe('steel', [(16.4, 7.05, -5.4), (19, 7.05, -5.4), (21.6, 7.05, -5.4)], .03, 8, 2)
    for y in (3, 6): [box('wood', 5.2, .05, .23, 19 + RND.uniform(-.05, .05), y + .125, -6.4 + i * .245, c=.006) for i in range(5)]
    for i in range(6):
        w = 1.5 + math.sin(i / 5 * PI) * .7; y = 4.4 + i * .62
        for k in (-1, 1): bar('steel', (19 + k * w * .55, y, -8.8), (19 + k * w * .75, y, -7.2), .1, .16); bar('steel', (19 + k * w * .75, y, -7.2), (19 + k * .35, y, -6.7), .1, .16); box('plate', .2, .5, .03, 19 + k * w * .75, y + .28, -7.2)
        box('steel', w * 1.1, .12, .12, 19, y, -8.8)
    box('dark', .5, 4.4, .6, 19, 5.9, -8.7)
    for k in (-1, 1):
        turn('steel', [(.3, -.28), (.44, -.24), (.44, .1), (.32, .14), (.32, .28)], 19 + k * 1.5, 7, -7.7, 'x', 24)
        for y, h, d in ((2.7, 2.3, .7), (.75, 1.2, .6)):
            box('dark', .5, h, d * .8, 19 + k * .75, y, -7.8, c=.05)
            with at(19 + k * .75, y, -7.8 + d * .4): panels('plate', .5, h, 3)
        cyl('steel', .33, .62, 19 + k * .75, 1.42, -7.8, 'x', 22)
    # traces of people: cones, a bucket, a jerrycan, cables on the floor, a jacket on the rail
    for x, z in ((-1.9, 7.6), (11.2, 5.0), (-10.9, 5.2), (10.8, 7.7)): box('black', .4, .03, .4, x, .015, z); turn('yellow', [(.15, 0), (.12, .16), (.08, .34), (.03, .56), (.02, .57)], x, .03, z, n=14); turn('bone', [(.112, .19), (.085, .32)], x, .031, z, n=14)
    turn('steel', [(.12, 0), (.16, .28), (.165, .29), (.15, .29), (.115, .03)], -9.9, .16, 1.9, n=16); box('olive', .34, .44, .16, 10.0, .22, 2.0, .5, c=.04); bar('olive', (9.9, .48, 2.05), (10.1, .48, 1.95), .03)
    put('canvas', [(p * .24 + (.02 if q else 0), 5.55 - q * .32 - .03 * (p % 2), -1.61 + .03 * math.sin(p * 2 + q)) for q in range(3) for p in range(-1, 2)], [[q * 3 + p + 3, q * 3 + p + 4, q * 3 + p + 1, q * 3 + p] for q in range(2) for p in range(2)], M.Translation((-12.2, 0, 0)))
    for pts, r in (([(-9.6, .03, 3.2), (-10.4, .03, 2.0), (-10.2, .03, 0), (-10.6, .4, -4.0)], .025), ([(9.6, .03, 3.1), (10.7, .03, 2.4), (10.3, .03, 0), (10.6, .4, -4.0)], .025), ([(4.2, .04, 3.0), (3.0, .04, 1.4), (2.6, .04, -1.8), (2.3, .5, -4.0)], .04), ([(-4.2, .04, 3.0), (-3.1, .04, 1.2), (-2.6, .04, -1.8), (-2.3, .5, -4.0)], .04)): pipe('rubber', pts, r, 8)
# ---------- what moves: each its own object, drawn round its own zero point ----------
for name, sx in (('first', -1), ('light', 1)):
    for k in (-1, 1):
        with group(f'clamp_{name}_{"L" if k < 0 else "R"}'):
            box('girder', 1.9, .4, .4, .55 * k, 0, -.6, c=.04); box('yellow', .5, .9, .7, -.35 * k, 0, -.1, c=.06); stripes(.44, .5, -.35 * k, .1, .262, step=.16); box('rubber', .16, 1.2, .5, -.66 * k, 0, .1, c=.04); [box('steel', .1, .12, .54, -.7 * k, -.45 + i * .22, .1, c=.02) for i in range(5)]
            cyl('steel', .075, 1.5, .5 * k, .34, -.6, 'x', 14); cyl('dark', .14, .85, .95 * k, .34, -.6, 'x', 16); cyl('steel', .16, .08, .5 * k, .34, -.6, 'x', 16)
            with at(.75 * k, 0, -.4): panels('plate', 1.3, .36, 3)
            for q in (-.1, .1): pipe('rubber', [(1.3 * k, .45, -.6 + q), (.7 * k, .75, -.5 + q), (.1 * k, .62, -.3 + q), (-.2 * k, .42, -.1 + q)], .03, 8)
            [bolt('steel', -.35 * k + a, b, .25, r=.035) for a in (-.17, .17) for b in (-.36, .38)]
with group('crane'):
    for s in (-1, 1): [box('yellow', 41, .05, .5, 0, y, s * .8, c=.008) for y in (15.0, 15.8)]; box('yellow', 41, .8, .05, 0, 15.4, s * .8, c=.006); [box('yellow', .04, .76, .4, -20 + i * 2, 15.4, s * .8, c=.004) for i in range(21)]; box('dark', 1.2, .7, 3.4, s * 20.4, 15.7, 0, c=.05); text('black', '12.5 t', .42, s * 8, 15.4, .832)
with group('trolley'):
    box('dark', 1.8, .4, 2.1, 0, 16.05, 0, c=.05); cyl('steel', .32, 1.4, 0, 15.6, 0, 'z', 24); [ring('dark', .33, .02, 0, 15.6, -.6 + i * .1) for i in range(13)]; box('plate', .5, .5, .6, .65, 16.4, .4); [cyl('steel', .15, .12, a * .75, 15.9, b * .8, 'z', 16) for a in (-1, 1) for b in (-1, 1)]
with group('hook'):
    box('yellow', .66, .5, .34, 0, .2, 0, c=.06); [cyl('steel', .2, .06, 0, .22, s * .2, 'z', 20) for s in (-1, 1)]; cyl('steel', .06, .24, 0, -.12, 0, n=12); pipe('steel', [(0, -.2, 0), (.2, -.32, 0), (.2, -.52, 0), (0, -.62, 0), (-.18, -.52, 0), (-.2, -.4, 0)], .055, 10, .05); stripes(.5, .16, 0, .1, .172, step=.09)
# ---------- the floor ----------
FLOOR = (-24.3, 24.3, -13.2, 24.)
with group('floor'):
    a, b, c, d = FLOOR; put('floor', [(a, 0, d), (b, 0, d), (b, 0, c), (a, 0, c)], [[0, 1, 2, 3]])
with group('lines'):
    F = lambda m, w, h, x, z: quad(m, w, h, x, .004, z, 0, -PI / 2)
    for x in (-13.4, 0, 13.4): F('line', .16, 30, x, 8.5)
    F('lineY', 44, .16, 0, 5.6); F('lineY', 44, .08, 0, 5.85); F('lineY', 20, .1, 0, -5.9)
    for x, s in ((-GAP, '01'), (GAP, '02'), (19, '03'), (-19, '04')): text('line', s, 1.3, x, .004, 7.2, 0, -PI / 2)
    text('lineY', 'KEEP CLEAR  /  MACHINES MOVING', .62, 0, .004, 10.6, 0, -PI / 2)
    for i in range(4): text('lineY', '^', 1.1, 0 + (-1) ** i * 6.7, .004, 12.5 + i // 2 * 1.6, 0, -PI / 2)
with group('kit'):                                         # drains let into the floor
    for z in (4.75,):
        for x in (-6.4, 6.4): box('black', 7.4, .01, .24, x, .004, z, c=.001); [box('steel', .02, .016, .22, x - 3.65 + i * .085, .006, z, c=.002) for i in range(87)]
say('built', sum(len(b[1]) for b in BUCKET.values()), 'faces')
# ---------- concrete for the floor: slabs, joints, cracks, oil, tyre marks, scuffs ----------
def floor_material():
    m = bpy.data.materials.new('floor'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links.new; b = N['Principled BSDF']
    pos = N.new('ShaderNodeAttribute'); pos.attribute_name = 'wpos'; pos = pos.outputs['Vector']; sep = N.new('ShaderNodeSeparateXYZ'); L(pos, sep.inputs[0]); X, Y = sep.outputs[0], sep.outputs[1]
    def op(o, a, c=0., d=None, clamp=False):
        n = N.new('ShaderNodeMath'); n.operation = o; n.use_clamp = clamp
        for i, q in enumerate((a, c) + ((d,) if d is not None else ())):
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            else: L(q, n.inputs[i])
        return n.outputs[0]
    def noise(sc, det=5., ro=.6, st=(1, 1, 1), off=0, dist=0.):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; mp.inputs['Location'].default_value = (off, off * .7, 0); L(pos, mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); L(mp.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ro; n.inputs['Distortion'].default_value = dist; return n.outputs[0]
    def ramp(v, a, c, lo=0., hi=1.):
        n = N.new('ShaderNodeMapRange'); n.clamp = True; L(v, n.inputs[0])
        for i, q in enumerate((a, c, lo, hi)): n.inputs[i + 1].default_value = q
        return n.outputs[0]
    def mix(f, a, c):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; L(f, n.inputs[0])
        for i, q in ((6, a), (7, c)):
            if isinstance(q, tuple): n.inputs[i].default_value = q
            else: L(q, n.inputs[i])
        return n.outputs[2]
    mul = lambda *a: a[0] if len(a) == 1 else op('MULTIPLY', a[0], mul(*a[1:])); top = lambda a, c: op('MAXIMUM', a, c)
    big, mid, fine, grain = noise(.22), noise(1.3, 6), noise(9, 7, .7), noise(70, 3, .7)
    slab = N.new('ShaderNodeTexWhiteNoise'); slab.noise_dimensions = '2D'; cv = N.new('ShaderNodeCombineXYZ'); L(op('FLOOR', op('DIVIDE', op('ADD', X, 2.5), 5.)), cv.inputs[0]); L(op('FLOOR', op('DIVIDE', op('ADD', Y, 1.), 5.)), cv.inputs[1]); L(cv.outputs[0], slab.inputs['Vector'])
    col = mix(ramp(big, .3, .7), lin(0x484744), lin(0x625f59)); col = mix(mul(slab.outputs[0], .35), col, lin(0x4c4c49)); col = mix(mul(ramp(mid, .4, .7), .45), col, lin(0x716e67)); col = mix(mul(ramp(fine, .5, .72), .4), col, lin(0x403e3a)); col = mix(mul(ramp(grain, .56, .7), .45), col, lin(0x9a968c)); col = mix(mul(ramp(grain, .42, .3), .5), col, lin(0x2d2c2a))
    rough = ramp(mid, .3, .7, .62, .88)
    # traffic: long scuffs and rubber tracks, mostly along the lanes
    trk = mul(ramp(noise(1, 3, .5, (1.6, .05, 1), 3, .6), .56, .66), ramp(noise(2.2, 4, .7), .38, .6)); trk2 = mul(ramp(noise(1, 3, .5, (.05, 1.5, 1), 9, .6), .6, .68), ramp(noise(2.4, 4, .7, off=4), .4, .6)); t = top(trk, trk2); col = mix(mul(t, .6), col, lin(0x1f1e1d)); rough = op('ADD', rough, mul(t, -.12))
    scr = mul(ramp(noise(1, 2, .5, (1.2, 60, 1), 2, .3), .64, .68), ramp(noise(.9, 3, off=7), .5, .62)); col = mix(mul(scr, .5), col, lin(0xa8a499))
    # oil: old dull stains, and some fresh shiny ones by the machines
    old = ramp(noise(.55, 6, .62, off=11, dist=.5), .57, .68); col = mix(mul(old, .62), col, lin(0x24211d)); rough = op('ADD', rough, mul(old, -.18))
    drip = ramp(noise(3.1, 3, .5, off=5), .70, .73); wet = mul(ramp(noise(.8, 4, .5, off=21, dist=.3), .635, .66), 1.); fresh = top(drip, wet); col = mix(mul(fresh, .8), col, lin(0x12110f)); rough = op('ADD', rough, mul(fresh, -.42))
    dust = mul(ramp(noise(.5, 6, .7, off=31), .5, .7), .4); col = mix(dust, col, lin(0x7d7465))
    # joints with crumbled edges, and cracks
    def joint(v, o): d = op('ABSOLUTE', op('SUBTRACT', op('FLOORED_MODULO', op('ADD', v, o), 5.), 2.5)); return op('SUBTRACT', 2.5, d)
    j = op('MINIMUM', joint(X, 2.5), joint(Y, 1.)); wob = op('ADD', j, mul(op('SUBTRACT', fine, .5), .05)); edge = ramp(wob, .06, .015); gap = ramp(j, .018, .010)
    vo = N.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = .33; dv = N.new('ShaderNodeVectorMath'); dv.operation = 'ADD'; L(pos, dv.inputs[0]); nn = N.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value = 1.7; nn.inputs['Detail'].default_value = 6; L(pos, nn.inputs['Vector']); sc = N.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = .9; L(nn.outputs[1], sc.inputs[0]); L(sc.outputs[0], dv.inputs[1]); L(dv.outputs[0], vo.inputs['Vector'])
    crack = mul(ramp(vo.outputs['Distance'], .006, .002), ramp(noise(.35, 2, off=17), .5, .56)); col = mix(mul(edge, .45), col, lin(0x3a3733)); dk = top(gap, crack); col = mix(dk, col, lin(0x0f0e0d)); rough = op('ADD', rough, mul(dk, .3))
    # grime that gathers where things stand
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .5; col = mix(mul(ramp(ao.outputs['AO'], .95, .5), .6), col, lin(0x1c1814))
    L(col, b.inputs['Base Color']); L(op('MINIMUM', op('MAXIMUM', rough, .18), .97), b.inputs['Roughness']); return m
MAT['floor'] = floor_material()
for k, (c, e) in GLOW.items():
    m = MAT['G_' + k] = bpy.data.materials.new('G_' + k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = lin(c); b.inputs['Emission Strength'].default_value = e
# ---------- only what a camera can ever see is kept: it saves half the triangles and gives the rest a sharper picture ----------
import numpy as np
T3B = M(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))     # game directions to Blender's
MOVES = {f'clamp_{n}_{"L" if k < 0 else "R"}': (sx * GAP + k * 3.1, 7.9, -1.7) for n, sx in (('first', -1), ('light', 1)) for k in (-1, 1)}; MOVES.update(crane=(0, 0, 1.5), trolley=(0, 0, 1.5), hook=(0, 12, 1.5))
CAMS = [(V(p), (V(t) - V(p)).normalized()) for p, t in [((x, y, 25), (-1, 5.4, -2)) for x in (-3.6, 0, 3.6) for y in (3.1, 3.8)] + [((x, 3.5, z), (c, 4, 0)) for c, xs in ((-6.4, (-6.6, -5.4, -4.2)), (6.4, (3.0, 4.2, 5.6))) for x in xs for z in (15.6, 23)] + [((c * f + e, 3.5 + 3.4 * g, 15.6 - 14 * g), (c, 7, 1)) for c, e in ((-6.4, .8), (6.4, -.8)) for f in (1,) for g in (.35, .7, .95)]]
allv = []; allf = []
for (g, m), (vs, fs) in BUCKET.items():
    if g not in MOVES: o = len(allv); allv += vs; allf += [[i + o for i in f] for f in fs]
tree = BVHTree.FromPolygons(allv, allf); seen = kept = 0
for (g, m), b in BUCKET.items():
    if g in MOVES: continue
    keep = []
    for f in b[1]:
        P = [b[0][i] for i in f]; c = sum(P, V()) / len(P); n = V()
        for i in range(1, len(P) - 1): n += (P[i] - P[0]).cross(P[i + 1] - P[0])
        n.normalize(); big = max((p - c).length for p in P); pts = [c] + ([c.lerp(p, .9) for p in P] if big > .12 else []); ok = big > 8 or m in ('line', 'lineY', 'bone')      # letters stay whole
        for C, D in CAMS if not ok else ():
            if n.dot(C - c) <= .02 * (C - c).length: continue
            for p in pts:
                d = p + n * .004 - C; l = d.length; d /= l
                if d.dot(D) < .5: continue                    # further to the side than any screen shows
                h = tree.ray_cast(C, d, l - .006)
                if h[0] is None: ok = True; break
            if ok: break
        seen += 1
        if ok: keep.append(f); kept += 1
    b[1][:] = keep
say('seen by a camera', kept, 'of', seen)
# ---------- meshes ----------
SHEET = {'hall': 'hall', 'roof': 'hall', 'floor': 'floor'}; OBJ = {}
def only(os_):
    for o in bpy.data.objects: o.select_set(False)
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
def mesh(name, parts, off=V()):
    ms = [m for m, _ in parts]; vs = []; fs = []; mi = []
    for k, (m, (v, f)) in enumerate(parts):
        use = sorted({i for q in f for i in q}); ix = {i: j + len(vs) for j, i in enumerate(use)}; vs += [T3B @ (v[i] + off) for i in use]; fs += [[ix[i] for i in q] for q in f]; mi += [k] * len(f)
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); [me.materials.append(MAT[m]) for m in ms]; me.polygons.foreach_set('material_index', mi); a = me.attributes.new('wpos', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', [c for v in vs for c in v])
    me.polygons.foreach_set('use_smooth', [True] * len(fs)); me.set_sharp_from_angle(angle=math.radians(50)); o = bpy.data.objects.new(name, me); SC.collection.objects.link(o)
    w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 100; only([o]); bpy.ops.object.modifier_apply(modifier='w'); return o      # flats stay flat, only the broken edges turn the light
for g in dict.fromkeys(g for g, _ in BUCKET):
    parts = [(m, b) for (q, m), b in BUCKET.items() if q == g and b[1]]; solid = [p for p in parts if p[0][:2] != 'G_']; off = V(MOVES.get(g, (0, 0, 0)))
    if solid: OBJ[g] = mesh(g, solid, off)
for k in GLOW:
    parts = [(m, b) for (g, m), b in BUCKET.items() if m == 'G_' + k and b[1]]
    if parts: mesh('G_' + k, parts)
sheets = {}
for g, o in OBJ.items(): sheets.setdefault(SHEET.get(g, 'kit'), []).append(o)
# texture space. The roof is shrunk while it is laid out, so it takes a small share
SHARE = {'roof': .3, 'crane': .6, 'trolley': .6}
for n, os_ in sheets.items():
    if n == 'floor':
        for o in os_:
            uv = o.data.uv_layers.new(name='UVMap'); a, b, c, d = FLOOR
            for l in o.data.loops: p = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = ((p.x - a) / (b - a), (p.y + d) / (d - c))
        continue
    back = {}
    for o in os_:
        o.data.uv_layers.new(name='UVMap'); k = SHARE.get(o.name)
        if k: back[o] = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', back[o]); o.data.vertices.foreach_set('co', back[o] * k)
    only(os_); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0003, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    for o, co in back.items(): o.data.vertices.foreach_set('co', co); o.data.update()
    say('laid out', n, sum(len(o.data.polygons) for o in os_))
# ---------- bake: colour, shine and metal, then the light that never changes ----------
SC.render.engine = 'CYCLES'; cy = SC.cycles; pr = bpy.context.preferences.addons['cycles'].preferences
for dev in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
    try:
        pr.compute_device_type = dev; pr.get_devices()
        if any(d.type == dev for d in pr.devices):
            for d in pr.devices: d.use = d.type == dev
            cy.device = 'GPU'; break
    except TypeError: pass
Q = 4 if QUICK else 1; SIZE = {'hall': (4096, 4096), 'kit': (4096, 4096), 'floor': (4096, 3072)}; SC.render.bake.margin = 5; SC.render.bake.use_clear = True; cy.use_denoising = False; IM = {}; solid = [m for m in MAT.values() if m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].links]
BK = {}
for n, os_ in sheets.items():
    dup = [bpy.data.objects.new('bake', o.data.copy()) for o in os_]
    for d in dup: SC.collection.objects.link(d)
    if len(dup) > 1:
        with bpy.context.temp_override(active_object=dup[0], object=dup[0], selected_editable_objects=dup, selected_objects=dup): bpy.ops.object.join()
    BK[n] = dup[0]
for o in OBJ.values(): o.hide_render = True
for m in solid: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.name = 'BAKE'; m.node_tree.nodes.active = t
def bake(n, kind, div, spp, how, **k):
    w, h = SIZE[n]; im = IM[n, kind] = bpy.data.images.new(f'{n}_{kind}', w // div // Q, h // div // Q, float_buffer=kind == 'light')
    if kind != 'color': im.colorspace_settings.name = 'Non-Color'
    for m in solid: m.node_tree.nodes['BAKE'].image = im
    cy.samples = spp; only([BK[n]]); bpy.ops.object.bake(type=how, **k); say('baked', n, kind)
def wire(kind):
    for m in solid:
        nt = m.node_tree; b = nt.nodes['Principled BSDF']; out = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL')
        if kind == 'light':
            nt.links.new(b.outputs[0], out.inputs[0])
            for s in ('Base Color', 'Roughness', 'Metallic'):
                for l in list(b.inputs[s].links): nt.links.remove(l)
            b.inputs['Base Color'].default_value = lin(PAINTS.get(m.name.split('.')[0], (0x4a4a46,))[0] if m.name.split('.')[0] in PAINTS else 0x4a4a46); b.inputs['Metallic'].default_value = 0; b.inputs['Roughness'].default_value = .8; continue
        em = nt.nodes.new('ShaderNodeEmission'); src = lambda s: b.inputs[s].links[0].from_socket if b.inputs[s].links else None
        if kind == 'color': nt.links.new(src('Base Color'), em.inputs[0])
        else:
            c = nt.nodes.new('ShaderNodeCombineColor'); c.inputs[0].default_value = 1
            for s, i in (('Roughness', 1), ('Metallic', 2)):
                if src(s): nt.links.new(src(s), c.inputs[i])
                else: c.inputs[i].default_value = b.inputs[s].default_value
            nt.links.new(c.outputs[0], em.inputs[0])
        nt.links.new(em.outputs[0], out.inputs[0])
wire('color'); [bake(n, 'color', 1, 12, 'EMIT') for n in BK]; wire('orm'); [bake(n, 'orm', 2 if n == 'kit' else 4, 6, 'EMIT') for n in BK]; wire('light')
SC.world = bpy.data.worlds.new('w'); SC.world.use_nodes = True; bg = SC.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.55, .7, .85, 1); bg.inputs[1].default_value = .035
def lamp(kind, p, e, c, size, to=(0, -1, 0), **k):
    l = bpy.data.lights.new('l', kind); l.energy = e; l.color = lin(c)[:3]; o = bpy.data.objects.new('l', l); SC.collection.objects.link(o); o.matrix_world = M.Translation(T3B @ V(p)) @ (T3B.to_3x3() @ V(to)).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
    if kind == 'AREA': l.shape = 'DISK'; l.size = size
    else: l.shadow_soft_size = size
    [setattr(l, a, b) for a, b in k.items()]
for i, (p, kind) in enumerate(LAMPS):
    if kind == 'cool': lamp('AREA', p, 420 if (i * 7) % 5 else 150, 0xcfe0ec, .9)     # some hall lamps have grown dim
    else: lamp('SPOT', p, 700, 0xffb872, .4, spot_size=2.6, spot_blend=.7)
lamp('AREA', (0, 12.1, BACK + 2.8), 260, 0xffc588, 5, (0, -.55, 1)); lamp('AREA', (0, 9.7, BACK + 1.4), 40, 0xff8a24, .8); lamp('AREA', (0, 4.4, BACK + 1.0), 60, 0xffd2a0, 3, (0, -.2, 1)); lamp('SPOT', (16.6, 5.5, -4.6), 900, 0xffcf9a, .1, (.45, .05, -.8), spot_size=1.5, spot_blend=.6); lamp('SPOT', (21.6, 1.2, -4.6), 500, 0xffcf9a, .1, (-.5, .7, -.6), spot_size=1.4, spot_blend=.6)
for x, e in ((-17, 420), (-6.4, 520), (6.4, 520), (17, 420)): lamp('AREA', (x, 15.2, -3.5), e, 0xc6d6de, 2.5, (0, -.75, -1))      # washes the wall behind the machines, so they stand out against it
for sx in (-1, 1):                                          # the machines themselves, roughly, for the shadow under them
    for s, h, y, z in (((1.7, .8, 2.2), 0, .56, .1), ((1.2, 3.4, 1.2), 0, 2.6, .2)):
        for k in (-1, 1): bpy.ops.mesh.primitive_cube_add(size=1, location=T3B @ V((sx * GAP + k * .98, y, z)), scale=(s[0], s[2], s[1]))
    bpy.ops.mesh.primitive_cube_add(size=1, location=T3B @ V((sx * GAP, 6, 0)), scale=(3.4, 1.8, 2.8))
cy.max_bounces = 6; cy.sample_clamp_indirect = 4; SC.render.bake.use_pass_direct = SC.render.bake.use_pass_indirect = True; SC.render.bake.use_pass_color = False
for n in BK: bake(n, 'light', 2, 48 if QUICK else 700, 'DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
TOP = 1.6                                                   # brightest baked light that is kept; game_hangar.js multiplies it back
for n in BK:
    im = IM[n, 'light']; a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); px = a.reshape(-1, 4); lum = px[:, :3].max(1); say(n, 'light: middle', round(float(np.median(lum[lum > 0])), 3), 'bright', round(float(np.percentile(lum, 98)), 3)); v = np.clip(px[:, :3] / TOP, 0, 1); px[:, :3] = np.where(v < .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055); px[:, 3] = 1
    o = IM[n, 'light'] = bpy.data.images.new(n + '_lightmap', *im.size); o.pixels.foreach_set(a); o.pack()
for o in list(bpy.data.objects):
    if o.name not in OBJ and o.name[:2] != 'G_': bpy.data.objects.remove(o)
# ---------- one textured material per sheet. The baked light travels as the 'emissive' picture; the game moves it to where it belongs ----------
for n, os_ in sheets.items():
    m = bpy.data.materials.new('hangar_' + n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; t = {k: nt.nodes.new('ShaderNodeTexImage') for k in ('color', 'orm', 'light')}
    for k in t: t[k].image = IM[n, k]
    IM[n, 'color'].pack(); IM[n, 'orm'].pack(); nt.links.new(t['color'].outputs[0], b.inputs['Base Color']); s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t['orm'].outputs[0], s.inputs[0]); nt.links.new(s.outputs[1], b.inputs['Roughness']); nt.links.new(s.outputs[2], b.inputs['Metallic']); nt.links.new(t['light'].outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
    for o in os_:
        o.hide_render = False; me = o.data; me.materials.clear(); me.materials.append(m); me.polygons.foreach_set('material_index', [0] * len(me.polygons)); me.attributes.remove(me.attributes['wpos'])
        if o.name in MOVES: me.transform(M.Translation(-(T3B @ V(MOVES[o.name]))))
f = os.path.join(OUT, 'hangar.glb'); bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_image_format='WEBP', export_image_quality=55, export_yup=True, export_attributes=False)
say('saved', os.path.getsize(f) // 1024, 'KB;', sum(len(p.vertices) - 2 for o in OBJ.values() for p in o.data.polygons), 'triangles')

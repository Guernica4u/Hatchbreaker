# Traces the mech outline for the cockpit display from the real model, one shape per body part (front view, arms hanging a little
# out from the body). Run it again if the model's shape changes, and paste the line it prints over `const BODY=` in game_hud.js.
#   python tools/outline.py [preview.png]        needs numpy and pillow
import json, struct, sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
raw = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mech.glb'), 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + n]); B = raw[28 + n:]
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
    return np.frombuffer(B, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
def quat(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def rz(d): a = math.radians(d); return np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
POSE = {'shoulder.L': 9, 'shoulder.R': -9, 'hip.L': 3, 'hip.R': -3}
def part(j): s = j[-1]; return ('arm' if j[:4] in ('shou', 'elbo', 'wris', 'fing', 'thum', 'ram.') else 'leg') + s if j[-2:] in ('.L', '.R') else 'head' if j in ('hatch_top', 'eye') else 'torso'
SC, W, H = 90, 800, 800; M = {}
def walk(i, R, t):
    q = J['nodes'][i]; t = R @ np.array(q.get('translation', (0, 0, 0))) + t; R = R @ quat(q.get('rotation', (0, 0, 0, 1)))
    if 'mesh' in q and q['name'][5:11] not in ('finger', 'thumbb'):
        joint = q['name'].replace('mesh_', ''); joint = joint[:-2] + '.' + joint[-1] if joint[-2:] in ('_L', '_R') else joint; im = M.setdefault(part(joint), Image.new('L', (W, H))); d = ImageDraw.Draw(im)
        for p in J['meshes'][q['mesh']]['primitives']:
            v = acc(p['attributes']['POSITION']) @ R.T + t; s = np.stack([W / 2 + v[:, 0] * SC, H - 30 - v[:, 1] * SC], 1)
            for tri in s[acc(p['indices'])[:, 0]].reshape(-1, 6): d.polygon(tri.tolist(), fill=255)
    elif q.get('name') in POSE: R = R @ rz(POSE[q['name']])
    for c in q.get('children', ()): walk(c, R, t)
for r in J['scenes'][0]['nodes']: walk(r, np.eye(3), np.zeros(3))
A = {k: np.array(v.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))) > 0 for k, v in M.items()}        # small gaps closed
grow = lambda m, r: np.array(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(r))) > 0
for under, over in (('torso', ('head', 'armL', 'armR', 'legL', 'legR')), ('legL', ('armL',)), ('legR', ('armR',)), ('head', ('armL', 'armR'))):         # a dark gap where parts meet
    for o in over: A[under] = A[under] & ~grow(A[o], 17)
def contour(m):
    """Outer border of the biggest blob, as a pixel path."""
    m = np.pad(m, 1); lab = np.zeros(m.shape, int); best = None; k = 0
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        k += 1; st = [(y, x)]; lab[y, x] = k; c = 0
        while st:
            a, b = st.pop(); c += 1
            for e, f in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if m[e, f] and not lab[e, f]: lab[e, f] = k; st.append((e, f))
        if best is None or c > best[0]: best = (c, k, (y, x))
    m = lab == best[1]; s = best[2]; N = [(0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1)]; p = s; d = 0; out = []
    while True:
        out.append((p[1] - 1, p[0] - 1))
        for i in range(8):
            e = (d + 6 + i) % 8; q = (p[0] + N[e][0], p[1] + N[e][1])
            if m[q]: p, d = q, e; break
        if p == s and len(out) > 2: return out
def simple(P, eps):
    P = np.array(P, float)
    def rec(a, b):
        if b <= a + 1: return []
        d = P[b] - P[a]; L = np.hypot(*d) or 1; q = P[a + 1:b] - P[a]; h = np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]) / L; i = int(h.argmax())
        return rec(a, a + 1 + i) + [a + 1 + i] + rec(a + 1 + i, b) if h[i] > eps else []
    m = int(np.hypot(*(P - P[0]).T).argmax()); return P[[0] + rec(0, m) + [m] + rec(m, len(P) - 1)]
top = min(np.nonzero(A[k])[0].min() for k in A); bot = max(np.nonzero(A[k])[0].max() for k in A); K = 100 / (bot - top); OUT = {}
for k in ('torso', 'head', 'legL', 'legR', 'armL', 'armR'): OUT[k] = [[round((x - W / 2) * K, 1), round((y - bot) * K, 1)] for x, y in simple(contour(A[k]), 4.2)]
print('const BODY=' + json.dumps({k: [c for p in v for c in p] for k, v in OUT.items()}).replace(' ', '').replace('"', '').replace('.0,', ',').replace('.0]', ']') + ';', file=sys.stderr if 0 else sys.stdout); print({k: len(v) for k, v in OUT.items()})
if len(sys.argv) > 1:
    im = Image.new('RGB', (1500, 900), '#8b7a62'); d = ImageDraw.Draw(im)
    for ox, s in ((450, 8), (1000, 1.6), (1150, 1.1), (1280, .6)):
        for k, v in OUT.items(): d.polygon([(ox + x * s, 860 + y * s) for x, y in v], fill='#f3e6cf')
    im.save(sys.argv[1])

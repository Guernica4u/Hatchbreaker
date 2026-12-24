# New paint on the first mech without baking it again: changes the colours in the two pictures inside mech.glb and keeps every scratch, chip, rust run and shadow.
#   python tools/repaint.py            (needs Pillow and numpy)
# Works on a freshly exported mech.glb and refuses to paint one twice. To try other colours: change PAINT, `git checkout 7bb38f5 -- mech.glb` for the bare one, run again, then node build_game.js
import json, struct, io, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = os.path.join(HERE, 'mech.glb'); OUT = sys.argv[1] if len(sys.argv) > 1 else F
#            was        now
PAINT = dict(main=(0x50544a, 0x32373d),      # olive -> dark steel
             second=(0x80745b, 0x4c5056),    # sand -> a lighter steel
             mark=(0x9a4a26, 0x5e5c58))      # the orange markings -> barely there
rgb = lambda h: np.array([h >> 16 & 255, h >> 8 & 255, h & 255], np.float32) / 255
ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
def repaint(color, orm):
    c = np.asarray(color.convert('RGB'), np.float32) / 255; metal = np.asarray(orm.convert('RGB').resize(color.size), np.float32)[..., 2] / 255
    r, g, b = c[..., 0], c[..., 1], c[..., 2]; hi = c.max(-1); lo = c.min(-1); lum = c @ np.array([.3, .59, .11], np.float32); warm = r / np.maximum(b, 1e-3); sat = (hi - lo) / np.maximum(hi, 1e-3); red = (r - g) / np.maximum(hi - lo, 1e-3)
    paint = 1 - ramp(metal, .18, .45)                                                    # bare metal stays metal
    w_mark = paint * ramp(sat, .44, .54) * ramp(r, .26, .36) * ramp(red, .5, .62)          # the orange, faded stripes too
    w_sec = paint * ramp(warm, 1.2, 1.32) * ramp(hi, .2, .3) * (1 - ramp(red, .42, .55)) * (1 - w_mark)
    w_main = paint * ramp(warm, 1.0, 1.05) * (1 - ramp(warm, 1.2, 1.32)) * ramp(hi, .1, .17) * (1 - ramp(sat, .3, .42)) * (1 - w_mark)
    out = c.copy()
    for w, k in ((w_main, 'main'), (w_sec, 'second'), (w_mark, 'mark')):
        old, new = map(rgb, PAINT[k]); l0 = old @ np.array([.3, .59, .11], np.float32); f = (lum / l0)[..., None]
        # light and dark follow the old paint; the brightest scuffs go toward grey like real worn paint
        t = np.where(f < 1, new * f, new + (1 - new) * np.clip((f - 1) * .42, 0, .8)); out += (np.clip(t, 0, 1) - out) * w[..., None]
    print('share of picture: main %.1f%% second %.1f%% mark %.2f%%' % (w_main.mean() * 100, w_sec.mean() * 100, w_mark.mean() * 100)); return Image.fromarray((out * 255 + .5).astype(np.uint8))
b = open(F, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
if j['asset'].get('extras', {}).get('repainted'): sys.exit('already repainted')
views = [bytearray(data[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in j['bufferViews']]; im = {i.get('name', ''): i['bufferView'] for i in j['images']}
for part in ('body', 'arms'):
    k = im[f'mech_{part}_color']; o = io.BytesIO(); repaint(Image.open(io.BytesIO(views[k])), Image.open(io.BytesIO(views[im[f'mech_{part}_orm']]))).save(o, 'WEBP', quality=88, method=4); views[k] = o.getvalue()
out = bytearray()
for v, d in zip(j['bufferViews'], views): v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d; out += b'\0' * (-len(out) % 4)
j['buffers'] = [{'byteLength': len(out)}]; j['asset'].setdefault('extras', {})['repainted'] = PAINT; s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(OUT, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(s) + len(out)) + struct.pack('<I', len(s)) + b'JSON' + s + struct.pack('<I', len(out)) + b'BIN\0' + out); print('wrote', OUT, len(out) // 1024, 'KB')

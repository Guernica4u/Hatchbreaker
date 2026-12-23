# The mech itself: a brawler built like a walking war machine. A pilot sits inside the rounded hull. The front is a clamshell:
# the upper half swings up, the lower half folds down as a step, and the sensor slit runs along the seam between them.
# Left forearm: hydraulic ram. Right forearm: bladed guard. No guns, two working hands.

run('mech_shared.py')

# ===== pelvis =====
joint('root', (0, 0, 0)); joint('pelvis', (0, 0, 3.45), 'root')
Loft('frame', [octo(0, .05, 3.02, .34, .38), octo(0, .05, 3.28, .52, .46), octo(0, .05, 3.66, .6, .5)])
for s in (-1, 1): Loft('paint', [[(s * .34, -.5, 3.2), (s * .62, -.36, 3.2), (s * .62, .42, 3.2), (s * .34, .5, 3.2)], [(s * .34, -.56, 3.62), (s * .7, -.4, 3.62), (s * .7, .5, 3.62), (s * .34, .58, 3.62)]], .02)
rod('frame', (-.72, .05, 3.38), (.72, .05, 3.38), .2, seg=20, bevel=.02)
for s in (-1, 1): rod('steel', (s * .48, .05, 3.38), (s * .56, .05, 3.38), .26, seg=20, bevel=.02)
tab = Loft('sand', [[(-.16, -.58, 2.42), (.16, -.58, 2.42), (.14, -.46, 2.42), (-.14, -.46, 2.42)], [(-.27, -.62, 2.75), (.27, -.62, 2.75), (.24, -.46, 2.75), (-.24, -.46, 2.75)], [(-.25, -.5, 3.5), (.25, -.5, 3.5), (.23, -.36, 3.5), (-.23, -.36, 3.5)]], .02)
tab.plate('paint', 1, 0, (.1, .9), (.05, .5), .04, .025, bolts=1); tab.plate('sand', 1, 0, (.14, .86), (.56, .74), .035, .015); vent(tab, 1, 0, (.2, .8), (.78, .95), 3); tab.plate('paint', 0, 0, (.15, .85), (.15, .9), .03, .02)
for s in (-1, 1):
    hose('rubber', [(s * .2, -.3, 3.7), (s * .42, -.46, 3.45), (s * .34, -.36, 3.12)], .04); hose('rubber', [(s * .26, .4, 3.75), (s * .5, .56, 3.5), (s * .4, .4, 3.2)], .045)
    Loft('paint', [[(s * .3, -.52, 2.98), (s * .56, -.4, 2.98), (s * .54, -.32, 2.98), (s * .3, -.42, 2.98)], [(s * .3, -.52, 3.5), (s * .5, -.42, 3.5), (s * .48, -.34, 3.5), (s * .3, -.42, 3.5)]], .015)
box('paint', (.62, .14, .6), (0, .54, 3.25), (-10, 0, 0), .025); box('paint', (.46, .06, .4), (0, .62, 3.25), (-10, 0, 0), .015); hook((0, -.64, 2.85), 0)

# ===== torso =====
joint('torso', (0, 0, 3.7), 'pelvis')
def lift(start, dz, sx=1):
    for o, _ in PARTS[start:]:
        for v in o.data.vertices: v.co.z += dz; v.co.x *= sx
# Monarch-type torso in layers: open waist, V-shaped chest, recessed eye, sloped hood, shoulder blocks and intake pods either side.
same = lambda j: j
# --- waist: ribbed spine and pistons in the open
Loft('frame', [octo(0, .1, 3.45, .36, .36), octo(0, .1, 3.8, .3, .3), octo(0, .08, 4.24, .42, .44)], .02)
for z in (3.6, 3.7, 3.8, 3.9, 4.0): box('rubber', (.72, .7, .045), (0, .1, z), bevel=.015)
st = len(PARTS)
ram((.2, -.44, 4.3), (.17, -.36, 3.5), .07); ram((.42, -.3, 4.3), (.4, -.2, 3.52), .06); ram((.4, .46, 4.3), (.36, .4, 3.5), .06)
hose('rubber', [(.5, .06, 4.3), (.56, .1, 3.9), (.4, .12, 3.5)], .05); hose('oxide', [(.48, .24, 4.3), (.5, .3, 3.9), (.36, .28, 3.5)], .032); mirror_from(st, same)
for s in (-1, 1):                                             # hip skirts flare out over the thighs
    P = [V((s * .88, -.4, 3.46)), V((s * .92, .42, 3.46)), V((s * .68, .44, 4.12)), V((s * .64, -.42, 4.12))]; n = V((s, 0, .4)).normalized(); slab('paint', P, n, .06, .02); c = sum(P, V()) / 4; slab('sand', [c + (q - c) * .7 for q in P], n, .08, .012); bolts([c + (q - c) * .86 + n * .06 for q in P], n, .014)
# --- tub: narrow at the bottom, widening to the shoulders; open at the front for the pilot
box('frame', (.95, 1.1, .08), (0, .08, 4.26), bevel=.02); box('frame', (1.2, .12, 1.9), (0, .68, 5.2), bevel=.02); box('frame', (1.0, .5, .08), (0, .5, 6.16), bevel=.02)
for x in (-.34, 0, .34): box('primer', (.26, .05, 1.1), (x, .61, 5.3), bevel=.01)
st = len(PARTS)
def wall(z, xi, xo, yf, yb, c, d): return [(xi, yf, z), (xo - c, yf, z), (xo, yf + d, z), (xo, yb - .16, z), (xo - .14, yb, z), (xi, yb, z)]
W = Loft('frame', [wall(4.2, .42, .56, -.52, .5, .08, .2), wall(4.55, .48, .7, -.8, .62, .1, .3), wall(5.12, .54, .84, -.9, .72, .12, .34), wall(5.62, .56, .9, -.84, .74, .13, .34), wall(6.02, .56, .8, -.62, .66, .1, .26)], .015)
for k in range(4):
    dress(W, k, 1, ('sand', 'paint', 'paint', 'sand')[k], depth=1 if k in (0, 3) else 2); dress(W, k, 2, depth=2); dress(W, k, 3, depth=1)
W.plate('steel', 1, 0, (.2, .8), (.02, .98), .02, .005); W.plate('steel', 2, 0, (.2, .8), (.02, .98), .02, .005)
fin = [(-.7, 4.42), (-.2, 4.3), (.34, 4.36), (.1, 4.66), (-.62, 4.94)]; pris('sand', fin, .72, .84, .025); inlay('paint', fin, .84, .025, .05); bolts([(.87, y, z) for y, z in ((-.58, 4.58), (-.1, 4.42))], (1, 0, 0), .016)      # lower flank fin
# shoulder block: its own mass beside the hood, sloping outward, with a dark gap between
def blk(x, dz, d): return [(x, y, z) for y, z in offset([(-.6, 5.98), (-.36, 5.9), (.56, 5.9), (.68, 6.24), (.44, 6.58 + dz), (-.14, 6.58 + dz), (-.52, 6.3 + dz)], d)]
B = Loft('paint', [blk(.6, .04, .05), blk(.64, .04, 0), blk(.94, -.14, 0), blk(.99, -.16, .05)], .014)
for i in (3, 4, 5, 6): dress(B, 1, i, depth=1)
pris('primer', offset([(-.48, 6.04), (.5, 6.0), (.56, 6.2), (.36, 6.36), (-.14, 6.36), (-.42, 6.2)], .02), .98, 1.02, .015); box('frame', (.1, .8, .5), (.58, .05, 6.18), bevel=.02)
# shoulder socket: stepped collar, cogs and drive shaft
Y, Z = .05, 5.58
rod('steel', (.98, Y, Z), (1.26, Y, Z), .17, seg=14)
for x in (1.05, 1.11, 1.17): rod('rubber', (x - .02, Y, Z), (x + .02, Y, Z), .23, seg=14, bevel=.008)
rod('paint', (.82, Y, Z), (.96, Y, Z), .47, .42, 12, .02, False); rod('frame', (.94, Y, Z), (1.01, Y, Z), .37, .33, 12, .015, False)
for i in range(8): a = i * math.pi / 4 + .39; box('steel', (.05, .09, .05), (.965, Y + math.cos(a) * .4, Z + math.sin(a) * .4), (math.degrees(a), 0, 0), .006)
rod('primer', (.78, .24, 6.5), (.78, .24, 6.62), .11, seg=8, bevel=.015, smooth=False); box('frame', (.16, .2, .11), (.78, .22, 6.67), bevel=.02)
pouch((.74, -.66, 4.36), (.3, .16, .3), -40)
hose('rubber', [(.62, .7, 6.1), (.9, .84, 5.9), (.92, .4, 5.7)], .04)
mirror_from(st, same)
hump = Loft('paint', [rbox(.62, .5, 1.12, 5.7, .1), rbox(.62, .5, 1.1, 6.16, .1), rbox(.5, .52, .9, 6.46, .1)], .014)
dress(hump, 1, 4, depth=2); dress(hump, 0, 4, depth=1)
for i in (2, 6): dress(hump, 0, i, depth=1); dress(hump, 1, i, 'sand', depth=1)
box('frame', (.5, .24, .05), (0, .7, 6.47), bevel=.01); grille(-.2, .2, .7, 6.47, 6.5, 6, .02)
st = len(PARTS)
cn = Loft('paint', [[(.4, .6, z), (x, .56, z), (x, .74, z), (x - .2, 1.24, z), (.4, 1.24, z)] for z, x in ((4.6, .68), (4.75, .74), (5.5, .88), (5.86, .84))], .014)
for k in (0, 1, 2): dress(cn, k, 2, 'sand' if k == 0 else 'paint', depth=2 if k == 1 else 1)
for x in (.2, .36): pris('steel', [(.36, 6.5), (.62, 6.4), (.74, 6.44), (.6, 6.56), (.44, 6.66), (.36, 6.64)], x, x + .05, .01)
rod('steel', (.14, .4, 6.6), (.46, .4, 6.6), .035, seg=10); hose('rubber', [(.5, .9, 6.3), (.72, 1.0, 6.2), (.66, 1.2, 5.8)], .035)
mirror_from(st, same)
# cockpit lining: panelled walls, tidy back, floor plate and a finished rim
box('primer', (.86, .8, .03), (0, .02, 4.31), bevel=.008); box('frame', (1.1, .1, 1.0), (0, .6, 6.0), bevel=.01)
for r in range(3): box('rubber', (.6, .05, .012), (0, -.3 + r * .14, 4.33), bevel=0)
box('frame', (.92, .36, .1), (0, -.6, 4.27), bevel=.015); box('primer', (.7, .22, .03), (0, -.62, 4.33), bevel=.006)
ln = len(PARTS)
for k in range(4):
    W.plate('primer', k, 5, (.06, .94), (.05, .95), .018, .008, bolts=1)
    if k in (1, 2): W.plate('frame', k, 5, (.14, .5), (.18, .82), .03, .008)
mirror_from(ln, same)
roof0 = eng0 = len(PARTS)
# engine pack
eng = Loft('frame', [octo(0, 1.02, 4.4, .46, .26), octo(0, 1.12, 4.7, .62, .36), octo(0, 1.14, 5.6, .62, .36), octo(0, 1.02, 5.95, .46, .26)], .025)
vent(eng, 1, 4, (.06, .94), (.06, .56), 7, .06); eng.plate('paint', 1, 4, (.06, .94), (.62, .95), .05, .03, bolts=1); eng.plate('paint', 2, 4, (.08, .92), (.1, .85), .045, .03, bolts=1); eng.plate('paint', 0, 4, (.1, .9), (.15, .85), .04, .03)
for i in (3, 5, 2, 6): eng.plate('paint', 1, i, (.07, .93), (.5, .94), .05, .03, bolts=1); vent(eng, 1, i, (.12, .88), (.06, .42), 5)
label('CAUTION HOT', 'sand', eng, 1, 4, .5, .78, .1, .054); vent(eng, 2, 4, (.16, .84), (.2, .74), 4, .075)
for s in (-1, 1):
    hose('rubber', [(s * .35, 1.25, 4.5), (s * .5, .95, 4.15), (s * .26, .45, 3.95)], .045); hose('rubber', [(s * .6, 1.0, 5.2), (s * .85, .85, 5.3), (s * .98, .4, 5.3)], .045); hose('rubber', [(s * .6, 1.0, 5.05), (s * .88, .9, 5.12), (s * .98, .42, 5.18)], .03)
    # shoulder yoke
    Loft('frame', [[(s * .7, -.36, 5.02), (s * .7, .42, 5.02), (s * .7, .42, 5.6), (s * .7, -.36, 5.6)], [(s * 1.04, -.22, 5.12), (s * 1.04, .3, 5.12), (s * 1.04, .3, 5.5), (s * 1.04, -.22, 5.5)]], .03)
    ring('steel', (s * 1.02, .05, 5.3), (1, 0, 0), .37, .25, .1, 22); rod('steel', (s * .7, -.4, 4.85), (s * 1.0, -.2, 5.15), .045)
rod('steel', (-.32, 1.5, 4.55), (.32, 1.5, 4.55), .12, seg=16, bevel=.03)
for x in (-.18, .18): ring('frame', (x, 1.5, 4.55), (1, 0, 0), .132, .11, .05, 16)
lift(eng0, .28)
run('mech_cockpit.py')
# ===== hood: hollow, slopes back from a heavy brow; carries the eye =====
joint('hatch_top', (0, .4, 6.6), 'torso')
hood = Loft('paint', [rbox(.24, -.1, .3, 6.62, .06), rbox(.38, -.76, .34, 5.92, .08), rbox(.54, -1.0, .4, 5.9, .12), rbox(.56, -1.06, .42, 6.06, .12), rbox(.5, -.84, .42, 6.32, .13), rbox(.39, -.4, .44, 6.7, .11), rbox(.35, -.24, .42, 6.78, .1)], .014)
dress(hood, 3, 0, depth=1); dress(hood, 4, 0, 'paint', (.05, .95), (.04, .6), .03, 1); hood.plate('primer', 4, 0, (.2, .8), (.12, .5), .055, .012, cut=.18)
hood.plate('frame', 4, 0, (.14, .86), (.66, .95), .05, .015, bolts=1); hood.plate('glass', 4, 0, (.24, .76), (.72, .88), .06, .004); hood.plate('sand', 2, 0, (.06, .3), (.12, .88), .02, .008); hood.plate('oxide', 2, 0, (.34, .66), (.25, .75), .018, .006); hood.plate('sand', 2, 0, (.7, .94), (.12, .88), .02, .008)
for i in (1, 7): dress(hood, 3, i, 'sand', depth=1, t=.02); dress(hood, 4, i, depth=1, t=.02)
for i in (2, 6): dress(hood, 3, i, depth=1); dress(hood, 4, i, depth=2)
label('07', 'sand', hood, 4, 0, .5, .3, .14, .057)
for s in (-1, 1): handle((s * .28, -.1, 6.78), (s * .28, .3, 6.78), (0, 0, .06), .016); box('steel', (.09, .05, .04), (s * .14, -.68, 6.5), (42, 0, 0), .006)
box('canvas', (.5, .3, .1), (0, .12, 6.83), bevel=.03); box('frame', (.86, .3, .08), (0, -.66, 5.88), bevel=.015)
# finished lining inside the hood
Loft('frame', [rbox(.36, -.74, .32, 5.99, .08), rbox(.22, -.1, .29, 6.61, .06)], .01)
box('primer', (.5, .7, .03), (0, -.2, 5.985), bevel=.01)
box('frame', (.36, .12, .03), (0, -.02, 5.968), bevel=.008); box('lamp', (.28, .03, .01), (0, -.02, 5.952), bevel=0)
for s in (-1, 1): box('frame', (.12, .22, .03), (s * .15, -.36, 5.968), bevel=.008); handle((s * .3, -.4, 5.98), (s * .3, -.12, 5.98), (0, 0, -.05), .012)
# the eye: a machine sensor. A square armoured camera block on two rails across a dark slot, with one solid bar of light. No pupil, no lids.
def xz(mat, P, a, b, ch=.008): return pris(mat, P, a, b, ch, 'y', .004)
def rect(x0, x1, z0, z1, c): return [(x0 + c, z0), (x1 - c, z0), (x1, z0 + c), (x1, z1 - c), (x1 - c, z1), (x0 + c, z1), (x0, z1 - c), (x0, z0 + c)]
box('frame', (1.04, .06, .44), (0, -.68, 5.68), bevel=.01); box('frame', (1.04, .16, .08), (0, -.78, 5.48), bevel=.012)
for z in (5.58, 5.82):
    box('steel', (1.02, .05, .035), (0, -.78, z), bevel=.006)
    for i in range(15): box('primer', (.03, .03, .05), (-.49 + i * .07, -.76, z), bevel=.004)
for s in (-1, 1): box('primer', (.09, .16, .36), (s * .5, -.8, 5.7), bevel=.015); bolts([(s * .5, -.88, z) for z in (5.6, 5.8)], (0, -1, 0), .014)
joint('eye', (0, -.72, 5.7), 'hatch_top')
xz('frame', rect(-.25, .25, 5.55, 5.85, .05), -.93, -.74, .02)
for a, b, c, d in ((-.25, .25, 5.8, 5.855), (-.25, .25, 5.545, 5.6), (-.255, -.17, 5.59, 5.81), (.17, .255, 5.59, 5.81)): xz('primer', rect(a, b, c, d, .012), -.985, -.9, .01)
bolts([(x, -.985, z) for x in (-.212, .212) for z in (5.63, 5.77)], (0, -1, 0), .013)
xz('glass', rect(-.17, .17, 5.6, 5.8, .01), -.94, -.9, .004); xz('glow', rect(-.125, .125, 5.655, 5.745, .02), -.955, -.93, .005)
hose('rubber', [(.24, -.82, 5.76), (.34, -.86, 5.72), (.46, -.78, 5.68)], .02, 6); box('oxide', (.04, .02, .1), (-.212, -.99, 5.7), bevel=.004)
# ===== chest plate: long, narrows downward, kicks out low then tucks under; folds down =====
joint('hatch_low', (0, -.56, 4.24), 'torso')
cp = [(-.82, 5.46), (-.95, 5.44), (-1.03, 5.32), (-1.0, 4.5), (-.92, 4.24), (-.8, 4.16), (-.76, 4.22), (-.86, 4.3), (-.93, 4.52), (-.95, 5.28), (-.86, 5.36)]
wd = lambda z: .43 + (z - 4.14) * .125
chest = Loft('paint', [[(k * wd(z), y + dy, z) for y, z in cp] for k, dy in ((-1, .2), (-.74, .0), (.74, .0), (1, .2))], .012)
for k in (0, 1, 2):
    e = (.03, .97) if k == 1 else (.07, .94); m = 'paint'
    chest.plate(m, k, 1, (.08, .94), e, .03, .012); chest.plate(m, k, 2, (.015, .985), e, .03, .012, bolts=k == 1); chest.plate('sand', k, 3, (.06, .95), e, .03, .012, bolts=1)
chest.plate('paint', 1, 2, (.06, .3), (.1, .9), .05, .012, cut=.08, bolts=1); chest.plate('primer', 1, 2, (.34, .62), (.1, .46), .045, .01, cut=.1); chest.plate('paint', 1, 2, (.34, .62), (.5, .9), .05, .01, cut=.1, bolts=1)
vent(chest, 1, 2, (.68, .9), (.3, .7), 4, .055); chest.plate('oxide', 1, 2, (.66, .92), (.8, .83), .035, .002); chest.plate('oxide', 1, 2, (.66, .92), (.85, .88), .035, .002)
for k in (0, 2): chest.plate('primer', k, 2, (.12, .5), (.2, .8), .045, .01, bolts=1); chest.plate('paint', k, 2, (.55, .9), (.2, .8), .045, .01)
chest.plate('primer', 1, 8, (.05, .95), (.05, .95), .02, .008, bolts=1); chest.plate('frame', 1, 8, (.2, .8), (.2, .8), .035, .01)
label('KEEP CLEAR', 'sand', chest, 1, 2, .48, .28, .05, .048, 90)
import json; q = json.load(open(os.path.join(HERE, 'mech_rng.json'))); RND.setstate((q[0], tuple(q[1]), q[2]))      # keeps the arm and leg detailing the same whatever the torso does
# ===== arms (built on +X, mirrored) =====
AX = 1.72
def arm_joints(t, s):
    joint('shoulder' + t, (s * 1.45, .05, 5.3), 'torso'); joint('elbow' + t, (s * AX, .05, 3.98), 'shoulder' + t); joint('wrist' + t, (s * AX, -.02, 2.62), 'elbow' + t)
    for f in range(4): fy = -.29 + f * .19; joint(f'finger{f}a{t}', (s * (AX + .12), fy, 2.0), 'wrist' + t); joint(f'finger{f}b{t}', (s * (AX + .12), fy, 1.7), f'finger{f}a{t}')
    joint('thumba' + t, (s * (AX - .12), -.42, 2.3), 'wrist' + t); joint('thumbb' + t, (s * (AX - .17), -.6, 2.02), 'thumba' + t)
arm_joints('.L', 1); arm_joints('.R', -1); start = len(PARTS)
on('shoulder.L'); b0 = len(PARTS)
rod('frame', (1.3, .05, 5.3), (1.98, .05, 5.3), .3, seg=22, bevel=.03); C = (0, .05, 5.3)
skin('paint', [(-.42, 5.02), (-.56, 5.36), (-.36, 5.8), (.46, 5.8), (.66, 5.36), (.52, 5.02)], 1.4, 1.94, .07)
skin('sand', [(-.6, 5.44), (-.4, 5.87), (.5, 5.87), (.7, 5.44)], 1.5, 1.84, .06)
Loft('paint', [[(1.94, -.4, 5.1), (1.94, .5, 5.1), (1.94, .6, 5.42), (1.94, .4, 5.74), (1.94, -.3, 5.74), (1.94, -.5, 5.42)], [(2.03, -.32, 5.14), (2.03, .42, 5.14), (2.03, .5, 5.42), (2.03, .34, 5.66), (2.03, -.24, 5.66), (2.03, -.4, 5.42)]], .015)
box('frame', (.05, .3, .3), (2.04, .05, 5.38), (45, 0, 0), .015); box('steel', (.04, .16, .16), (2.07, .05, 5.38), (45, 0, 0), .01); bolts([(2.03, y, z) for y in (-.24, .34) for z in (5.22, 5.56)], (1, 0, 0))
box('paint', (.34, .12, .3), (1.68, -.62, 5.22), (-18, 0, 0), .02)
handle((1.7, -.16, 5.95), (1.7, .28, 5.95), (0, 0, .08))
bulk(b0, 1.6, .05, .92, .8, 5.3, .82); b0 = len(PARTS)
Loft('frame', [octo(AX, .05, 4.08, .17, .2), octo(AX, .05, 5.05, .19, .22)], .02)
for y in (-.22, .32): rod('steel', (AX, y, 4.05), (AX, y, 4.7), .042); rod('frame', (AX, y, 4.45), (AX, y, 5.0), .068)
U = Shell([(4.12, AX + .03, .05, .33, .36, .36, 2.2), (4.3, AX + .04, .05, .36, .42, .4, 2.2), (4.85, AX + .05, .05, .36, .42, .4, 2.2), (5.12, AX + .05, .05, .33, .36, .36, 2.2)])
U.patch('frame', 40, 320, .02, .96, -.07, .05)
U.armor('sand', 42, 138, .02, .97, 0, .07, .1, inset=0); U.patch('paint', 58, 122, .1, .52, .07, .03, .14, .006); U.vent(62, 118, .62, .84, .07, 4); U.patch('oxide', 60, 72, .56, .6, .07, .01, 0, .003)
U.armor('paint', 146, 216, .04, .95, 0, .06, .12); U.armor('paint', 226, 314, .04, .9, 0, .05, .1)
for a, b in ((-36, -20), (20, 36)): U.patch('sand', a, b, .02, .97, 0, .08, 0, .012)
U.patch('paint', -36, 36, .02, .2, 0, .08, 0, .012); rod('steel', (AX + .04, -.3, 4.4), (AX + .04, -.26, 5.0), .075, seg=10); rod('frame', (AX + .04, -.3, 4.65), (AX + .04, -.26, 5.05), .11, seg=10)
hose('rubber', [(1.5, .3, 5.05), (AX - .22, .42, 4.6), (AX - .2, .3, 4.1)], .038); hose('rubber', [(1.46, .22, 5.0), (AX - .3, .32, 4.6), (AX - .25, .2, 4.1)], .028)
bulk(b0, AX, .05, .96, .96); on('elbow.L'); b0 = len(PARTS)
rod('steel', (AX - .27, .05, 3.98), (AX + .27, .05, 3.98), .22, seg=20, bevel=.02)
for a, b in ((.24, .33), (-.33, -.24)): rod('paint', (AX + a, .05, 3.98), (AX + b, .05, 3.98), .27, seg=8, bevel=.02, smooth=False)
rod('frame', (AX + .32, .05, 3.98), (AX + .37, .05, 3.98), .1, seg=6, bevel=.01)
Loft('frame', [octo(AX, .0, 2.6, .24, .27), octo(AX, .04, 3.92, .2, .24)], .02)
F = Shell([(2.74, AX + .02, -.01, .37, .42, .42, 3), (3.05, AX + .03, 0, .43, .49, .49, 3), (3.42, AX + .03, .02, .41, .47, .47, 3), (3.76, AX + .01, .05, .29, .34, .34, 3)])
F.patch('frame', 0, 360, .04, .94, -.06, .05, 0, .01)
F.armor('paint', -40, 40, .3, .97, 0, .07, .12); F.armor('sand', -42, 42, .02, .27, .01, .07, .16, inset=0); F.armor('paint', 47, 133, .02, .62, 0, .06, .08); F.armor('paint', 47, 133, .66, .97, 0, .05, .12); F.armor('paint', 140, 220, .4, .97, 0, .06, .12); F.vent(145, 215, .06, .35, 0, 5); F.armor('paint', 227, 313, .5, .97, 0, .05, .12); F.vent(232, 308, .08, .44, 0, 5)
F.patch('oxide', -26, 26, .82, .88, .085, .012, 0, .004); F.grab(0, .16, .34, .07)
hose('rubber', [(AX - .2, .26, 4.25), (AX - .36, .4, 3.95), (AX - .3, .34, 3.6)], .04); hose('rubber', [(AX - .12, .3, 4.25), (AX - .2, .48, 3.95), (AX - .18, .4, 3.6)], .03)
bulk(b0, AX, .02, .92, .92); on('wrist.L'); b0 = len(PARTS)
run('mech_hand.py')
mirror_from(start, lambda j: j.replace('.L', '.R'))
# left forearm: hydraulic ram driving a knuckle block over the back of the fist
on('elbow.L'); RX = AX + .56
for y in (-.2, .2):
    rod('paint', (RX, y, 3.75), (RX, y, 2.85), .125, seg=16, bevel=.02); rod('steel', (RX, y, 2.88), (RX, y, 2.22), .07, seg=14)
    for z in (3.6, 3.1, 2.9): ring('steel', (RX, y, z), (0, 0, 1), .145, .115, .05, 18)
    rod('frame', (RX, y, 3.74), (RX, y, 3.83), .085, seg=8); hose('rubber', [(RX, y, 3.8), (RX - .1, y * 1.2, 4.0), (AX + .1, y * 1.6, 3.8)], .028)
for z in (3.45, 2.98): box('frame', (.24, .56, .14), (AX + .5, 0, z), bevel=.02)
box('paint', (.08, .2, .55), (RX + .1, 0, 3.32), bevel=.02)
joint('ram.L', (RX, 0, 2.2), 'elbow.L')
kb = Loft('steel', [octo(AX + .44, 0, 1.76, .14, .4, .25), octo(AX + .5, 0, 1.94, .2, .45, .25), octo(AX + .58, 0, 2.26, .17, .38, .25)], .03); kb.plate('paint', 1, 2, (.08, .92), (.15, .85), .035, .02, bolts=1)
for y in (-.29, -.1, .1, .29): box('frame', (.2, .13, .13), (AX + .41, y, 1.74), bevel=.03, taper=.7)
# right forearm: bladed guard
on('elbow.R'); G = Shell([(2.2, -(AX + .56), 0, .05, .14, .14, 2.6), (2.7, -(AX + .53), 0, .1, .4, .4, 2.6), (3.4, -(AX + .52), 0, .13, .47, .47, 2.6), (4.2, -(AX + .42), .06, .08, .26, .3, 2.6)])
G.patch('steel', 196, 344, 0, 1, -.04, .06, 0, .012); G.armor('paint', 205, 335, .3, .62, .02, .05, .08); G.armor('paint', 205, 335, .65, .95, .02, .05, .14); G.patch('sand', 215, 325, .24, .275, .02, .03, 0, .005)
for z in (2.95, 3.45): box('frame', (.2, .36, .12), (-(AX + .44), 0, z), bevel=.02)

# ===== legs =====
HX, KX, FX = .62, .76, .84
for t, s in (('.L', 1), ('.R', -1)): joint('hip' + t, (s * HX, .05, 3.38), 'pelvis'); joint('knee' + t, (s * KX, -.12, 2.12), 'hip' + t); joint('ankle' + t, (s * FX, .1, .62), 'knee' + t)
start = b0 = len(PARTS); on('hip.L')
rod('frame', (HX - .06, .05, 3.38), (HX + .36, .05, 3.38), .28, seg=20, bevel=.03); rod('paint', (HX + .34, .05, 3.38), (HX + .42, .05, 3.38), .31, seg=8, bevel=.02, smooth=False); rod('steel', (HX + .41, .05, 3.38), (HX + .46, .05, 3.38), .15, seg=18, bevel=.015)
Loft('frame', [octo(KX, -.1, 2.15, .19, .21), octo(HX + .1, .04, 3.35, .23, .26)], .02)
TH = Shell([(2.4, KX + .01, -.1, .29, .33, .33, 3.2), (2.66, KX, -.08, .35, .41, .4, 3.2), (3.05, HX + .1, -.01, .37, .43, .42, 3.2), (3.42, HX + .08, .04, .3, .37, .36, 3)])
TH.patch('frame', 0, 360, .05, .92, -.06, .04, 0, .01)
TH.armor('paint', -39, 39, .2, .98, .02, .08, .12); TH.armor('primer', -36, 36, .0, .17, 0, .06, .1, inset=0); TH.armor('sand', 46, 134, .04, .46, 0, .06, .1); TH.armor('paint', 46, 134, .5, .8, .02, .06, .12); TH.armor('paint', 141, 219, .1, .55, 0, .05, .12); TH.vent(147, 213, .6, .85, 0, 4); TH.armor('paint', 226, 314, .1, .75, 0, .05, .12)
TH.patch('oxide', 22, 30, .3, .78, .115, .012, 0, .004); TH.patch('oxide', -28, 28, .82, .87, .115, .012, 0, .004); TH.grab(0, .28, .3, .11); TH.vent(-20, 20, .52, .66, .11, 3); TH.text('07', 'sand', 90, .65, .2, .11)
for y in (-.3, .22): rod('steel', (HX - .2, y * .7, 3.15), (KX - .25, y * .7 - .08, 2.25), .045); rod('frame', (HX - .2, y * .7, 3.15), (KX - .235, y * .7 - .05, 2.72), .07)
hose('rubber', [(HX - .1, .35, 3.4), (HX - .18, .46, 2.9), (KX - .2, .2, 2.25)], .04); hose('rubber', [(HX + .1, .36, 3.4), (HX + .2, .5, 2.9), (KX + .1, .24, 2.2)], .032)
bulk(b0, KX, -.03, .92, 1.0); on('knee.L'); b0 = len(PARTS)
# hinge: a square clevis either side of a visible pin
rod('steel', (KX - .3, -.12, 2.12), (KX + .3, -.12, 2.12), .17, seg=12, bevel=.012)
for s in (-1, 1):
    a, b = KX + s * .25, KX + s * .34
    yz('frame', a, b, [(-.32, 1.78), (.02, 1.78), (.1, 2.0), (.1, 2.26), (-.02, 2.36), (-.26, 2.36), (-.34, 2.2)])
    yz('paint', b, b + s * .045, [(-.29, 1.98), (-.2, 1.88), (.0, 1.88), (.07, 1.98), (.07, 2.24), (-.02, 2.32), (-.22, 2.32), (-.29, 2.24)], .01)
    box('frame', (.03, .17, .17), (b + s * .055, -.12, 2.12), (45, 0, 0), .008); rod('steel', (b + s * .05, -.12, 2.12), (b + s * .085, -.12, 2.12), .05, seg=6, bevel=0, smooth=False)
    bolts([(b + s * .045, y, z) for y in (-.23, .01) for z in (1.94, 2.27)], (s, 0, 0), .013)
# kneecap: layered wedge with a grip bar, carried on two struts
kc = Loft('sand', [[(KX - .13, -.53, 1.76), (KX + .13, -.53, 1.76), (KX + .13, -.4, 1.76), (KX - .13, -.4, 1.76)], [(KX - .23, -.62, 2.0), (KX + .23, -.62, 2.0), (KX + .21, -.42, 2.0), (KX - .21, -.42, 2.0)], [(KX - .23, -.6, 2.2), (KX + .23, -.6, 2.2), (KX + .21, -.42, 2.2), (KX - .21, -.42, 2.2)], [(KX - .15, -.49, 2.4), (KX + .15, -.49, 2.4), (KX + .14, -.4, 2.4), (KX - .14, -.4, 2.4)]], .012)
kc.plate('sand', 0, 0, (.1, .9), (.12, .92), .03, .012, bolts=1); kc.plate('primer', 1, 0, (.08, .56), (.1, .9), .028, .01, bolts=1); kc.plate('primer', 1, 0, (.62, .92), (.1, .9), .02, .01); kc.plate('sand', 2, 0, (.1, .9), (.1, .85), .03, .012, bolts=1)
for x in (-.13, .13): box('frame', (.06, .24, .1), (KX + x, -.33, 2.16), bevel=.008); box('frame', (.06, .24, .08), (KX + x, -.33, 1.92), bevel=.008)
Loft('frame', [octo(FX, .08, .72, .17, .2), octo(KX, -.08, 2.05, .19, .21)], .015)
SH = Shell([(.8, FX, .02, .37, .45, .42, 3.4), (1.02, FX, 0, .42, .5, .47, 3.4), (1.4, FX - .01, -.03, .38, .45, .44, 3.3), (1.86, KX + .02, -.09, .27, .33, .34, 3)])
SH.patch('frame', 0, 360, .16, .94, -.06, .04, 0, .008)
SH.armor('paint', -40, 40, .3, .97, .02, .08, .14); SH.armor('sand', -43, 43, .06, .27, .03, .07, .18, inset=0)
SH.armor('paint', 47, 133, .12, .5, .01, .06, .1); SH.armor('primer', 47, 133, .54, .95, 0, .05, .14); SH.armor('paint', 227, 313, .12, .6, 0, .06, .12); SH.armor('paint', 227, 313, .64, .95, 0, .045, .12, inset=0); SH.vent(240, 300, .7, .86, .045, 4); SH.armor('paint', 141, 219, .74, .95, 0, .05, .1)
SH.vent(-22, 22, .4, .52, .11, 3); SH.patch('sand', -24, 24, .14, .18, .1, .012, 0, .004); SH.box('steel', (.14, .1, .06), 90, .74, .07); SH.grab(90, .4, .28, .09)
for u in (56, 124, 304, 236): SH.patch('steel', u - 3, u + 3, .03, .12, -.02, .05, 0, .004)       # hangers under the skirt
# open calf: spine plate between two big rams
box('frame', (.14, .16, .62), (FX - .01, .46, 1.24), (-4, 0, 0), .012)
for z in (1.06, 1.22, 1.38): box('steel', (.18, .05, .05), (FX - .01, .55, z), (-4, 0, 0), .006)
for x in (-.18, .18):
    rod('frame', (KX + x, .2, 1.98), (FX + x, .48, 1.36), .085, seg=10, bevel=.008); rod('steel', (FX + x, .44, 1.44), (FX + x, .52, 1.0), .05, seg=10, bevel=.004)
    ring('steel', (FX + x, .475, 1.37), (0, .4, -1), .1, .06, .05, 12, .006); box('frame', (.13, .16, .12), (FX + x, .5, .99), bevel=.01); box('frame', (.13, .14, .14), (KX + x, .18, 1.99), bevel=.01)
hose('rubber', [(KX - .22, .08, 2.05), (KX - .36, .3, 1.75), (FX - .3, .4, 1.3)], .03); hose('rubber', [(KX + .06, .2, 2.0), (FX + .05, .5, 1.75), (FX + .07, .55, 1.4)], .024)

bulk(b0, KX + .04, 0, .94, .98); on('ankle.L'); b0 = len(PARTS)
# yoke and pin
rod('steel', (FX - .33, .1, .62), (FX + .33, .1, .62), .1, seg=12, bevel=.008); rod('frame', (FX - .16, .1, .62), (FX + .16, .1, .62), .165, seg=12, bevel=.012)
for s in (-1, 1):
    a, b = FX + s * .2, FX + s * .3
    yz('frame', a, b, [(-.22, .2), (.42, .2), (.36, .42), (.24, .72), (.16, .78), (.02, .78), (-.06, .7), (-.16, .42)])
    yz('paint', b, b + s * .04, [(-.1, .3), (.28, .3), (.25, .46), (.19, .7), (.0, .7), (-.06, .46)], .008)
    box('steel', (.05, .13, .13), (b + s * .05, .1, .62), (45, 0, 0), .008); bolts([(b + s * .04, y, z) for y, z in ((-.03, .36), (.21, .36))], (s, 0, 0), .014)
# chassis: low stepped block that carries the claws
Loft('frame', [octo(FX, .08, .06, .36, .4, .2), octo(FX, .08, .24, .36, .4, .2), octo(FX, .1, .36, .26, .3, .2)], .012)
box('rubber', (.6, .66, .05), (FX, .08, .045), bevel=.008)
for s in (-1, 1):                                             # side armour, stepped, standing off the chassis
    m = M.Translation((FX + s * .4, .1, .22)) @ rot(0, s * 14, 0); q = lambda *r: [tuple(m @ V(p)) for p in r]
    sd = Loft('paint', [q((-.03, -.34, -.14), (.03, -.34, -.14), (.03, .36, -.14), (-.03, .36, -.14)), q((-.03, -.3, .06), (.03, -.3, .06), (.03, .32, .06), (-.03, .32, .06)), q((-.03, -.16, .15), (.02, -.16, .15), (.02, .22, .15), (-.03, .22, .15))], .008)
    f = 1 if s > 0 else 3; sd.plate('paint', 0, f, (.06, .52), (.12, .9), .02, .008, bolts=1); sd.plate('sand' if s > 0 else 'primer', 0, f, (.57, .94), (.12, .9), .016, .006, bolts=1)
c0 = len(PARTS); claw(-.24, -.3, -8, .62, .185); claw(.25, -.3, 12, .62, .185); bulk(c0, FX, -.2, 1.08, .8, 0, 1.55); bulk(b0, FX, .1, 1.12, 1.12, 0, 1.04)
# heel spur, hinged behind the yoke, with its own damper
hm = Loft('paint', [[(FX - .15, .5, .06), (FX + .15, .5, .06), (FX + .1, .94, .06), (FX - .1, .94, .06)], [(FX - .15, .5, .3), (FX + .15, .5, .3), (FX + .1, .92, .17), (FX - .1, .92, .17)]], .01)
hm.plate('frame', 0, 1, (.12, .88), (.2, .75), .012, .004); hm.plate('frame', 0, 3, (.12, .88), (.2, .75), .012, .004)
slab('paint', [V((FX - .09, .56, .29)), V((FX + .09, .56, .29)), V((FX + .06, .84, .208)), V((FX - .06, .84, .208))], V((0, .29, 1)).normalized(), .03, .01, .004)
Loft('steel', [[(FX - .1, .9, .02), (FX + .1, .9, .02), (FX + .07, 1.04, .02), (FX - .07, 1.04, .02)], [(FX - .1, .88, .16), (FX + .1, .88, .16), (FX + .06, .99, .07), (FX - .06, .99, .07)]], .008)
for i in range(3): box('rubber', (.25 - i * .03, .09, .05), (FX, .56 + i * .14, .045), bevel=.006)
rod('steel', (FX - .2, .47, .22), (FX + .2, .47, .22), .06, seg=10, bevel=.005)
rod('frame', (FX, .32, .62), (FX, .52, .44), .055, seg=8, bevel=.005); rod('steel', (FX, .5, .46), (FX, .7, .29), .03, seg=8, bevel=0)
# main shock absorbers: from the chassis up under the shin skirt
for x in (-.13, .13):
    rod('frame', (FX + x, -.24, .36), (FX + x, -.2, .66), .06, seg=10, bevel=.005); rod('steel', (FX + x, -.205, .62), (FX + x, -.17, .92), .036, seg=8, bevel=0)
    for k in range(3): ring('steel', (FX + x, -.232 + k * .012, .43 + k * .08), (0, .13, 1), .078, .055, .026, 8, 0)
    box('frame', (.13, .12, .09), (FX + x, -.25, .35), bevel=.008); rod('steel', (FX + x, .37, .34), (FX + x, .2, .88), .034, seg=8, bevel=0); rod('frame', (FX + x, .37, .34), (FX + x, .28, .62), .055, seg=8, bevel=0)
for s in (-1, 1): hose('rubber', [(FX + s * .1, .12, .9), (FX + s * .3, .4, .66), (FX + s * .24, .38, .3)], .024)
hose('rubber', [(FX, -.08, .9), (FX, -.32, .64), (FX - .02, -.34, .36)], .02)
mirror_from(start, lambda j: j.replace('.L', '.R'))
on('hip.R'); pouch((-1.24, 0, 2.95), (.4, .2, .46), 90)

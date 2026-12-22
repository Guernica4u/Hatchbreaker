# The inside of the hull: a seat shell that wraps the pilot, gear stacked right up against both shoulders, consoles over the
# thighs with a control stick each, foot cradles, an overhead rack and the wiring that ties it together. Run by mech_parts.py.
# Same space as the torso there: +x is the mech's own left, -y is forward. The pilot's hips are at (0, .03, 4.97), feet near y -.5.
# Keep |x| < .33 clear in front of the chest (y < -.05, z > 5.25): a mech's hand has to come in there and close round the pilot.
pit0 = len(PARTS); CR = random.Random(11)
def flat(mat, w, h, x, y, z, t=.02, bevel=.004): return box(mat, (w, t, h), (x, y - t / 2, z), bevel=bevel)      # something mounted on a face that looks forward
def switches(x, y, z, nx, nz, dx=.03, dz=.04):
    for i in range(nx):
        for k in range(nz):
            X, Z = x + (i - (nx - 1) / 2) * dx, z + (k - (nz - 1) / 2) * dz; q = CR.random()
            if q < .55: box('steel', (.008, .022, .014), (X, y - .011, Z), (CR.choice((-28, 28)), 0, 0), 0)
            elif q < .75: rod('rubber', (X, y, Z), (X, y - .016, Z), .01, seg=8, bevel=0)
            elif q < .88: box('amb', (.012, .006, .012), (X, y - .003, Z), bevel=0)
            else: box('oxide', (.014, .014, .018), (X, y - .007, Z), bevel=.002)
def gear(s, x, y, z, w, h, kind):
    """One bolted unit of the equipment stack beside the seat, face at y."""
    box('frame', (w, .22, h - .01), (x, y + .11, z), bevel=.008); f = flat('primer', w - .02, h - .03, x, y, z, .012); y -= .012
    for a in (-1, 1): bolts([(x + a * (w / 2 - .018), y, z + b * (h / 2 - .022)) for b in (-1, 1)], (0, -1, 0), .007)
    if kind == 'screen':
        flat('frame', w * .74, h * .66, x, y, z, .018); flat('glass', w * .64, h * .54, x, y - .016, z, .006, 0)
        for i in range(5): flat('scr', w * CR.uniform(.2, .54), .008, x - w * .03, y - .021, z + h * (.2 - i * .1), .003, 0)
    elif kind == 'switch': switches(x, y, z, 4, max(2, int(h / .055)))
    elif kind == 'vent':
        for i in range(int(h / .03) - 1): flat('steel', w * .7, .01, x, y, z - h / 2 + .03 + i * .03, .018, 0)
    elif kind == 'cell':
        for a in (-1, 1): rod('sand', (x + a * w * .2, y - .02, z - h * .34), (x + a * w * .2, y - .02, z + h * .34), w * .15, seg=10); flat('scr', w * .08, h * .3, x + a * w * .2, y - .02 - w * .14, z, .006, 0)
        flat('rubber', w * .8, .02, x, y, z + h * .12, .06); flat('rubber', w * .8, .02, x, y, z - h * .2, .06)
    elif kind == 'dial':
        for a in (-1, 1): ring('steel', (x + a * w * .2, y - .008, z), (0, 1, 0), w * .17, w * .13, .02, 14, .002); rod('glass', (x + a * w * .2, y, z), (x + a * w * .2, y - .01, z), w * .13, seg=12, bevel=0); box('amb', (.004, .004, w * .12), (x + a * w * .2, y - .012, z + w * .04), (0, 35 * a, 0), 0)
def loop(mat, a, b, sag, r):
    a, b = V(a), V(b); m = (a + b) / 2 + V(sag); hose(mat, [a, a.lerp(m, .55) + V(sag) * .2, m, b.lerp(m, .55) + V(sag) * .2, b], r, 6)

# ----- seat: a shell on ejector rails, built round the body
for s in (-1, 1): rod('steel', (s * .2, .5, 4.36), (s * .2, .47, 6.1), .026, seg=10)
for z in (4.6, 5.0, 5.86): box('frame', (.5, .05, .05), (0, .49, z), bevel=.01)
pris('frame', [(-.2, 4.76), (.2, 4.76), (.3, 4.96), (.33, 5.5), (.25, 5.72), (-.25, 5.72), (-.33, 5.5), (-.3, 4.96)], .3, .44, .02, 'y', .01)
for z, w, h in ((4.99, .3, .13), (5.14, .3, .13), (5.29, .32, .13), (5.44, .34, .13), (5.59, .3, .13)): box('canvas', (w, .09, h), (0, .275, z), (-3, 0, 0), .028)
for s in (-1, 1):
    for z, h in ((5.06, .24), (5.33, .26)): box('pad', (.1, .24, h), (s * .255, .2, z), (0, 0, s * -20), .03)                 # side bolsters
    pris('sand', [(-.02, 5.42), (.3, 5.38), (.34, 5.56), (.26, 5.72), (.06, 5.7), (-.04, 5.58)], s * .335, s * .375, .01); box('pad', (.035, .2, .2), (s * .318, .15, 5.55), bevel=.014)     # shoulder wings
    bolts([(s * .377, y, z) for y, z in ((.02, 5.47), (.27, 5.44), (.24, 5.66))], (s, 0, 0), .011)
    box('rubber', (.05, .012, .66), (s * .1, .222, 5.32), (-3, s * -4, 0), .003); box('steel', (.07, .02, .05), (s * .085, .212, 5.08), bevel=.006)       # harness, hanging open
    box('pad', (.09, .5, .13), (s * .235, -.03, 4.88), (0, s * 14, 0), .03); box('canvas', (.19, .46, .1), (s * .1, -.01, 4.79), (4, 0, 0), .03)           # thighs
    ram((s * .2, .36, 4.34), (s * .17, .1, 4.72), .034)
box('frame', (.5, .5, .07), (0, .03, 4.71), (4, 0, 0), .015)
box('frame', (.34, .1, .24), (0, .36, 5.85), bevel=.015); box('canvas', (.24, .07, .19), (0, .29, 5.85), bevel=.028)
for s in (-1, 1): box('pad', (.05, .2, .18), (s * .185, .25, 5.85), (0, 0, s * -16), .02); box('sand', (.02, .16, .13), (s * .22, .26, 5.85), (0, 0, s * -16), .005)

# ----- gear stacked beside the seat, one side different from the other
for s, stack in ((1, (('cell', .2), ('switch', .15), ('screen', .19), ('dial', .11), ('vent', .15), ('screen', .16))), (-1, (('vent', .16), ('screen', .17), ('cell', .22), ('switch', .13), ('screen', .17), ('dial', .11)))):
    z = 5.03
    for kind, h in stack: gear(s, s * .46, .24, z + h / 2, .17, h, kind); z += h
# overhead rack
box('frame', (.86, .3, .13), (0, .42, 6.09), bevel=.012); flat('primer', .8, .1, 0, .27, 6.09, .012); switches(0, .258, 6.09, 9, 2, .034, .036)
for s in (-1, 1): flat('frame', .16, .085, s * .29, .258, 6.09, .016); flat('scr', .12, .008, s * .29, .242, 6.11, .003, 0); flat('scr', .07, .008, s * .27, .242, 6.09, .003, 0); flat('amb', .1, .008, s * .28, .242, 6.07, .003, 0)
box('frame', (.42, .06, .035), (0, .27, 6.005), bevel=.006); box('lamp', (.34, .03, .012), (0, .27, 5.984), bevel=0)
grille(-.3, .3, .485, 6.2, 6.42, 12, .03)

# ----- side walls: padding by the shoulders, instruments ahead of them, trim round the opening
for s in (-1, 1):
    for i, y in enumerate((-.07, .11)):
        for z in (5.12, 5.32, 5.52, 5.72): box('pad' if i else 'canvas', (.07, .17, .185), (s * .535, y, z), bevel=.025)
    box('primer', (.05, .52, .66), (s * .54, -.46, 5.48), bevel=.012)
    for y0, z0, w, h, m in ((-.32, 5.68, .2, .18, 'frame'), (-.57, 5.68, .22, .18, 'paint'), (-.44, 5.46, .44, .17, 'frame'), (-.44, 5.26, .44, .14, 'sand')): box(m, (.03, w, h), (s * .515, y0, z0), bevel=.006)
    for i in range(4): box('steel', (.03, .03, .012), (s * .498, -.38 + i * .04, 5.72), (0, 25, 0), 0); rod('rubber', (s * .5, -.38 + i * .04, 5.65), (s * .48, -.38 + i * .04, 5.65), .012, seg=8, bevel=0)
    for i in range(3): box('scr', (.004, .11 - i * .02, .009), (s * .498, -.32, 5.5 - i * .025), bevel=0); box('amb', (.004, .022, .012), (s * .498, -.52 - i * .04, 5.5), bevel=0)
    handle((s * .5, -.76, 5.3), (s * .5, -.76, 5.66), (s * -.055, 0, 0), .016)
    for a, b in (((.46, -.72, 4.52), (.52, -.86, 5.1)), ((.52, -.86, 5.1), (.545, -.82, 5.6)), ((.545, -.82, 5.6), (.545, -.62, 5.98))): rod('rubber', (s * a[0], *a[1:]), (s * b[0], *b[1:]), .028, seg=8)
    for y, w in ((-.2, .26), (.12, .3)): box('primer', (.03, w, .36), (s * .525, y, 6.2), bevel=.008); bolts([(s * .509, y + c * (w / 2 - .03), 6.2 + e * .145) for c in (-1, 1) for e in (-1, 1)], (-s, 0, 0), .01)
    for i in range(6): box('steel', (.02, .18, .014), (s * .508, .12, 6.1 + i * .04), (0, s * 25, 0), 0)
    hose('rubber', [(s * .5, .42, 6.14), (s * .49, .1, 6.04), (s * .5, -.3, 6.02)], .022, 6); hose('oxide', [(s * .5, .42, 6.08), (s * .485, .1, 5.99), (s * .5, -.28, 5.98)], .013, 6)
    # console over the thigh, with armrest, switches and a control stick behind its own guard
    pris('frame', [(-.62, 4.36), (-.64, 4.82), (-.46, 4.96), (.2, 4.94), (.22, 4.36)], s * .3, s * .5, .02); pris('sand', [(-.58, 4.5), (-.59, 4.78), (-.44, 4.88), (.0, 4.87), (.0, 4.5)], s * .285, s * .31, .008); vx = s * .283
    for i in range(4): box('rubber', (.01, .3, .02), (vx, -.24, 4.58 + i * .05), bevel=0)
    box('pad', (.13, .3, .05), (s * .41, .05, 4.965), bevel=.02); box('primer', (.17, .26, .02), (s * .41, -.26, 4.965), bevel=.005)
    for i in range(3):
        for k in range(5): q = CR.random(); box('amb' if q > .85 else 'oxide' if q > .72 else 'steel', (.016, .014, .018), (s * (.36 + i * .045), -.36 + k * .045, 4.98), (CR.choice((-20, 20)), 0, 0), 0)
    rod('rubber', (s * .37, -.47, 4.95), (s * .36, -.485, 5.03), .06, .032, 10); rod('steel', (s * .36, -.485, 5.02), (s * .35, -.5, 5.1), .018, seg=8)
    box('frame', (.05, .06, .15), (s * .345, -.505, 5.16), (10, 0, 0), .018); box('oxide', (.022, .03, .012), (s * .345, -.52, 5.24), bevel=.004); ring('steel', (s * .345, -.545, 5.15), (1, 0, 0), .085, .068, .02, 12, .003)
    P = [V((s * x, -.63 - (z - 4.9) * .12, z)) for x, z in ((.3, 4.86), (.5, 4.84), (.51, 5.08), (.45, 5.2), (.33, 5.2), (.29, 5.1))]; slab('paint', P if s < 0 else P[::-1], V((0, -1, -.12)).normalized(), .035, .012); bolts([(s * x, -.7, z) for x, z in ((.34, 4.93), (.46, 4.93), (.44, 5.12))], (0, -1, 0), .012); flat('sand', .1, .025, s * .4, -.7, 5.02, .014)
    ram((s * .47, .02, 5.04), (s * .4, -.42, 5.03), .024)
    # foot cradle
    box('frame', (.2, .34, .03), (s * .14, -.53, 4.345), (-4, 0, 0), .008)
    for i in range(5): box('rubber', (.15, .025, .014), (s * .14, -.64 + i * .055, 4.363), (-4, 0, 0), 0)
    for a in (.045, .235): box('steel', (.014, .3, .07), (s * a, -.53, 4.375), (-4, 0, 0), .004)
    box('sand', (.2, .03, .1), (s * .14, -.71, 4.39), (18, 0, 0), .008)
# ----- wiring: rack to headrest, headrest to stacks, stacks to seat
for a, b, g, m, r in (((.3, .3, 6.03), (.15, .33, 5.93), (.02, -.09, -.02), 'rubber', .02), ((-.33, .3, 6.03), (-.15, .33, 5.93), (-.02, -.1, -.03), 'rubber', .02), ((.36, .28, 6.03), (.16, .34, 5.8), (.07, -.07, -.03), 'oxide', .012), ((-.24, .28, 6.03), (-.17, .34, 5.8), (-.06, -.05, 0), 'sand', .012),
        ((.38, .24, 5.3), (.31, .22, 4.95), (.0, -.09, -.05), 'rubber', .024), ((-.38, .24, 5.4), (-.31, .22, 4.98), (0, -.1, -.05), 'rubber', .024), ((.38, .24, 5.72), (.37, .24, 5.42), (-.01, -.07, 0), 'oxide', .011), ((-.38, .24, 5.8), (-.38, .24, 5.5), (.01, -.08, 0), 'sand', .011), ((-.4, .24, 5.7), (-.35, .24, 5.2), (.01, -.06, 0), 'rubber', .014), ((.42, .2, 5.0), (.44, -.04, 5.0), (0, 0, .05), 'oxide', .014), ((-.42, .2, 5.0), (-.44, -.04, 5.0), (0, 0, .05), 'rubber', .018)):
    loop(m, a, b, g, r)
# its own paint slot, so the game can colour the inside apart from the armour
for o, _ in PARTS[pit0:]:
    for i, m in enumerate(o.data.materials):
        if m.name in SPEC: o.data.materials[i] = MAT.get('pit_' + m.name) or MAT.setdefault('pit_' + m.name, m.copy()); o.data.materials[i].name = 'pit_' + m.name.replace('pit_', '')

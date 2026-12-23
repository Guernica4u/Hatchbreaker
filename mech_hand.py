# The left hand and wrist, built round x = AX with the wrist joint at z 2.62. mirror_from() makes the right one.
# wrist: square drive block in a yoke, four short actuators down to the palm
rod('steel', (AX, -.02, 2.82), (AX, -.02, 2.42), .115, seg=12, bevel=.008)
box('frame', (.3, .34, .07), (AX, -.02, 2.7), bevel=.012); box('paint', (.25, .29, .03), (AX, -.02, 2.655), bevel=.006); box('frame', (.27, .4, .08), (AX, -.01, 2.44), bevel=.012)
for y in (-.215, .195):
    box('paint', (.15, .035, .24), (AX, y, 2.56), bevel=.008); rod('steel', (AX, y - .035, 2.56), (AX, y + .035, 2.56), .042, seg=8, bevel=.004, smooth=False)
for x in (-.12, .12):
    for y in (-.13, .1): rod('frame', (AX + x, y, 2.72), (AX + x, y, 2.58), .03, seg=8, bevel=0); rod('steel', (AX + x, y, 2.6), (AX + x * .95, y, 2.42), .017, seg=6, bevel=0)
hose('rubber', [(AX - .14, .13, 2.78), (AX - .2, .2, 2.56), (AX - .11, .15, 2.34)], .016, 6); hose('rubber', [(AX - .15, -.02, 2.78), (AX - .21, -.01, 2.56), (AX - .1, .0, 2.36)], .013, 6)
# palm: open frame of four struts, cross ties, separate back armour and grip pads
box('frame', (.11, .62, .1), (AX + .03, -.01, 2.36), bevel=.012); box('frame', (.07, .72, .055), (AX + .06, -.005, 2.17), bevel=.008); box('frame', (.05, .64, .3), (AX - .0, -.005, 2.21), bevel=.008)
for f in range(4):
    fy = -.29 + f * .19
    bar = Loft('frame', [octo(AX + .12, fy, 2.02, .045, .05, .2), octo(AX + .08, fy * .82, 2.38, .055, .055, .2)], .006)
    for y in (-.081, .081): box('steel', (.13, .016, .15), (AX + .12, fy + y, 2.015), bevel=.004)      # forked knuckle
    rod('steel', (AX + .12, fy - .094, 2.0), (AX + .12, fy + .094, 2.0), .034, seg=8, bevel=.003, smooth=False)
    rod('steel', (AX - .035, fy, 2.05), (AX - .045, fy * .85, 2.3), .013, seg=6, bevel=0); rod('frame', (AX - .04, fy * .93, 2.17), (AX - .047, fy * .84, 2.34), .023, seg=8, bevel=0)
for y0, y1 in ((-.4, -.205), (-.19, .175), (.19, .375)):                                              # back of the hand, three angular plates
    m = (y0 + y1) / 2; k = lambda y: y * .84
    P = [V((AX + .195, y0, 2.09)), V((AX + .195, y1, 2.09)), V((AX + .175, k(y1), 2.4)), V((AX + .175, k(y0), 2.4))]; n = V((1, 0, .06)).normalized(); slab('paint', P, n, .034, .012, .004)
    c = sum(P, V()) / 4; Q = [c + (p - c) * .72 for p in P]; slab('primer' if m > .2 else 'paint', Q, n, .046, .006, .003); bolts([c + (p - c) * .86 + n * .034 for p in P], n, .009)
for z in (2.17, 2.21, 2.25): box('frame', (.012, .2, .016), (AX + .235, -.01, z), bevel=0)
box('oxide', (.006, .2, .02), (AX + .231, -.01, 2.33), bevel=0)
box('paint', (.03, .56, .1), (AX - .062, .02, 2.075), bevel=.006)
for y in (-.2, -.02, .16): box('rubber', (.024, .14, .07), (AX - .078, y + .02, 2.075), bevel=.004)
for y, s in ((-.42, -1), (.41, 1)): box('paint', (.13, .025, .2), (AX + .08, y * .96, 2.24), (s * 9, 0, 0), .006)
# fingers: side plates round a thin core, exposed pins, tendon rod on the palm side, layered caps on the back
for f in range(4):
    fy = -.29 + f * .19; X = AX + .12; k = (.95, 1.05, 1.0, .85)[f]
    on(f'finger{f}a.L')
    box('frame', (.075, .055, .27), (X, fy, 1.855), bevel=.006); box('frame', (.1, .11, .07), (X, fy, 1.985), bevel=.012)
    for y in (-.054, .054): box('steel', (.082, .014, .32), (X, fy + y, 1.835), bevel=.005); box('frame', (.05, .01, .12), (X, fy + y * 1.18, 1.85), bevel=0)
    rod('steel', (X, fy - .073, 1.7), (X, fy + .073, 1.7), .032, seg=8, bevel=.003, smooth=False)
    rod('frame', (X - .058, fy, 1.96), (X - .056, fy, 1.85), .02, seg=8, bevel=0); rod('steel', (X - .056, fy, 1.87), (X - .05, fy, 1.72), .011, seg=6, bevel=0)
    box('paint', (.028, .125, .12), (X + .062, fy, 1.905), (0, 3, 0), .006); box('paint', (.03, .112, .13), (X + .055, fy, 1.79), (0, -3, 0), .006); box('primer' if f == 2 else 'paint', (.014, .08, .07), (X + .08, fy, 1.905), (0, 3, 0), .003)
    bolts([(X + .07, fy + y, 1.755) for y in (-.036, .036)], (1, 0, 0), .007)
    on(f'finger{f}b.L'); z2 = 1.7 - .155 * k; tip = 1.7 - .3 * k; dx = -.035
    box('frame', (.085, .088, .06), (X, fy, 1.7), bevel=.01); box('frame', (.06, .05, .15 * k), (X, fy, (1.7 + z2) / 2), bevel=.005)
    for y in (-.034, .034): box('steel', (.066, .012, .19 * k), (X - .004, fy + y, 1.7 - .085 * k), bevel=.004)
    rod('steel', (X - .008, fy - .055, z2), (X - .008, fy + .055, z2), .026, seg=8, bevel=.003, smooth=False)
    box('paint', (.026, .1, .12 * k), (X + .046, fy, 1.7 - .082 * k), bevel=.006); rod('steel', (X - .042, fy, 1.68), (X - .045, fy, z2 + .01), .01, seg=6, bevel=0)
    Loft('frame', [octo(X + dx - .008, fy, tip, .022, .034, .2), octo(X - .016, fy, z2 - .03, .036, .043, .2), octo(X - .008, fy, z2 + .015, .034, .04, .2)], .005)     # last joint, bent in a little
    slab('steel', [V((X + .012 + dx, fy - .036, tip + .01)), V((X + .012 + dx, fy + .036, tip + .01)), V((X + .03, fy + .043, z2 - .02)), V((X + .03, fy - .043, z2 - .02))], V((1, 0, -.2)).normalized(), .016, .006, .003)
    for j in range(3): box('rubber', (.012, .058, .018), (X - .052 + dx * (j * .28), fy, z2 - .045 - j * .032 * k), (0, -12, 0), 0)
# thumb: same build, laid along its own axis
A, B = (AX - .12, -.42, 2.3), (AX - .17, -.6, 2.02)
on('wrist.L')
box('frame', (.15, .09, .13), (AX - .05, -.36, 2.31), bevel=.01)
for x in (-.2, -.04): box('steel', (.018, .14, .15), (AX + x, -.4, 2.31), bevel=.005)
on('thumba.L'); m, l = along(A, B)
rod('steel', (AX - .225, -.42, 2.3), (AX - .015, -.42, 2.3), .038, seg=8, bevel=.004, smooth=False); tb(m, 'frame', (.11, .11, .09), (0, 0, 0), .014); tb(m, 'frame', (.06, .08, l), (0, 0, -l / 2))
for x in (-.052, .052): tb(m, 'steel', (.015, .09, l * .98), (x, 0, -l * .53)); tb(m, 'frame', (.01, .05, .12), (x * 1.18, 0, -l * .5), 0)
tb(m, 'paint', (.12, .028, .13), (0, -.064, -l * .3), .006); tb(m, 'paint', (.105, .028, .12), (0, -.06, -l * .7), .006); tb(m, 'steel', (.02, .02, l * .7), (0, .058, -l * .5), .003)
on('thumbb.L'); E = (AX - .18, -.655, 1.75); m, l = along(B, E)
rod('steel', (AX - .245, -.6, 2.02), (AX - .095, -.6, 2.02), .034, seg=8, bevel=.003, smooth=False); tb(m, 'frame', (.085, .09, .07), (0, 0, 0), .012); tb(m, 'frame', (.065, .06, l * .62), (0, 0, -l * .32)); tb(m, 'paint', (.095, .026, l * .5), (0, -.048, -l * .33), .006)
for x in (-.038, .038): tb(m, 'steel', (.012, .07, l * .6), (x, 0, -l * .32), .004)
tb(m, 'frame', (.07, .06, l * .42), (0, .006, -l * .8), .008, (-9, 0, 0)); tb(m, 'steel', (.066, .016, l * .36), (0, -.03, -l * .8), .004, (-9, 0, 0))
for j in range(3): tb(m, 'rubber', (.052, .012, .018), (0, .042, -l * (.68 + j * .12)), 0)

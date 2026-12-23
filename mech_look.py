# Paint and metal for used military hardware. All procedural (Cycles) and driven only through Base Color, Roughness and
# Metallic, so the final bake catches everything. Noise follows 'wpos' (rest-pose position), so nothing slides when posed.
import bpy
def lin(h):
    f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f((h >> s & 255) / 255) for s in (16, 8, 0)) + (1,)
#            colour    rough metal wear  bare metal under the paint
SPEC = dict(paint=(0x50544a, .66, .0, 1, 0x9a9a94), sand=(0x80745b, .72, .0, 1, 0x77756e), primer=(0x3b3f3c, .74, .0, .8, 0x7c7e7b), oxide=(0x9a4a26, .68, .0, 1, 0x7a766e),
            frame=(0x2a2d2e, .58, .55, .5, 0x74797b), steel=(0x6c7071, .42, .85, .5, 0xa3a7a6), rubber=(0x191a1a, .85, 0, 0, 0),
            canvas=(0x5c513d, .95, 0, 0, 0), ink=(0x1d2222, .8, 0, 0, 0), pad=(0x2d2b28, .92, 0, 0, 0))
# fresh off the factory line: pale paint, dark second tone, hardly a scratch
NEW = dict(paint=(0x8d8f88, .58, .0, .7, 0x8a8a86), sand=(0x4c565c, .54, .0, .4, 0x77756e), primer=(0x24282a, .52, .15, .4, 0x7c7e7b), oxide=(0x74300f, .54, .0, .7, 0x8a8782),
           frame=(0x202426, .48, .6, .12, 0x74797b), steel=(0x8d9293, .3, .92, .1, 0xa3a7a6), rubber=(0x131414, .75, 0, 0, 0),
           mid=(0x565b5d, .5, .3, .3, 0x7c7e7b), yellow=(0xc9922e, .6, .0, .3, 0x8a8782), olive=(0x4c5549, .42, .2, .3, 0x7c7e7b))
def make_materials(spec=None, dirt=1):
    """spec = changes to SPEC; dirt = how much rust, mud and soot, 1 is the scrapyard mech"""
    out = {}
    for name, (c, ro, me, wear, under) in {**SPEC, **(spec or {})}.items():
        m = out[name] = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links.new; b = N['Principled BSDF']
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
        mul = lambda *a: a[0] if len(a) == 1 else op('MULTIPLY', mul(*a[:-1]), a[-1])
        add = lambda a, q: op('ADD', a, q)
        def mix(f, a, b_):
            x = n('ShaderNodeMix', data_type='RGBA'); L(f, x.inputs[0])
            for i, q in ((6, a), (7, b_)):
                if isinstance(q, tuple): x.inputs[i].default_value = q
                else: L(q, x.inputs[i])
            return x.outputs[2]
        def ramp(v, a, b_, lo=0.0, hi=1.0):
            x = n('ShaderNodeMapRange', clamp=True); L(v, x.inputs[0])
            for i, q in enumerate((a, b_, lo, hi)): x.inputs[i + 1].default_value = q
            return x.outputs[0]
        geo = n('ShaderNodeNewGeometry'); pos = n('ShaderNodeAttribute', attribute_name='wpos').outputs['Vector']
        def noise(scale, detail=4.0, rough=.55, stretch=None, turn=None):
            t = n('ShaderNodeTexNoise', Scale=scale, Detail=detail, Roughness=rough); src = pos
            if stretch:
                if turn:
                    r = n('ShaderNodeMapping'); r.inputs['Rotation'].default_value = turn; L(src, r.inputs[0]); src = r.outputs[0]
                q = n('ShaderNodeMapping'); q.inputs['Scale'].default_value = stretch; L(src, q.inputs[0]); src = q.outputs[0]
            L(src, t.inputs['Vector']); return t.outputs[0]
        nz = n('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], nz.inputs[0]); nz = nz.outputs[2]
        hz = n('ShaderNodeSeparateXYZ'); L(pos, hz.inputs[0]); hz = hz.outputs[2]
        up = ramp(nz, .25, .95); side = ramp(op('ABSOLUTE', nz), .85, .45)
        big, mid, fine = noise(1.1, 5), noise(5.5, 6, .6), noise(26, 6, .65)
        runs = noise(1, 5, .6, (17, 17, 2.4))                         # thin vertical runs
        ao = n('ShaderNodeAmbientOcclusion', samples=8, Distance=.16).outputs['AO']
        # what sticks out just above this point (bolt, lip, vent): that is where water and rust run down from
        tilt = n('ShaderNodeVectorMath', operation='ADD'); L(geo.outputs['Normal'], tilt.inputs[0]); tilt.inputs[1].default_value = (0, 0, 1.6)
        tn = n('ShaderNodeVectorMath', operation='NORMALIZE'); L(tilt.outputs[0], tn.inputs[0])
        over = n('ShaderNodeAmbientOcclusion', samples=8, Distance=.3); L(tn.outputs[0], over.inputs['Normal']); below = mul(ramp(over.outputs['AO'], .97, .7), side)

        # base coat: gentle fading, no blotches; sun-bleached on top
        k = lin(c)[:3]; grey = sum(k) / 3; s = lambda f, d=0: tuple(min(1, (x * (1 - d) + grey * d) * f) for x in k) + (1,)
        col = mix(ramp(big, .3, .7), s(.82), s(1.13)); col = mix(mul(ramp(mid, .35, .75), .3), col, s(1.2, .25)); col = mix(mul(up, .4), col, s(1.6, .35))
        rough = add(ro, ramp(mid, .3, .7, -.12, .1))
        metal = me
        if wear:
            bev = n('ShaderNodeBevel', samples=6, Radius=.04); d = n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L(bev.outputs[0], d.inputs[0]); L(geo.outputs['Normal'], d.inputs[1])
            edge = ramp(d.outputs['Value'], .99, .90)
            # rubbed edges: only stretches of an edge wear through, with a ragged border
            zone = ramp(add(mul(big, .5), mul(mid, .5)), .45, .55); chip = mul(ramp(add(mul(edge, .6), mul(fine, .9)), .60, .66), zone)
            # a few small knocks out on the flats
            knock = mul(ramp(fine, .60, .63), ramp(mid, .53, .6))
            # hairline scratches in two directions, in patches
            s1 = mul(ramp(noise(1, 2, .5, (2, 2, 140), (.5, .35, 0)), .615, .65), ramp(noise(2.3, 3), .50, .62)); s2 = mul(ramp(noise(1, 2, .5, (1.6, 1.6, 170), (-.9, .2, 0)), .625, .66), ramp(noise(2.9, 3), .51, .63))
            scr = op('MAXIMUM', s1, s2)
            bare = op('MAXIMUM', chip, mul(knock, .85), True); bare = mul(bare, min(1, wear))
            rim = mul(ramp(add(mul(edge, .6), mul(fine, .9)), .50, .62), zone, .6 * wear)              # dark primer showing round each chip
            col = mix(rim, col, lin(0x2f2c28)); col = mix(mul(scr, .7 * wear), col, s(2.1, .5) if name != 'steel' else lin(0xb4b8b7))
            col = mix(bare, col, lin(under)); rust = mul(bare, ramp(noise(9, 4), .48, .62), .75)          # older chips have rusted over
            col = mix(rust, col, lin(0x5b3420)); metal = add(me, mul(bare, op('SUBTRACT', 1.0, rust), .75 - me * .5)); rough = add(rough, mul(bare, -.18)); rough = add(rough, mul(rust, .35))
        # rust and water runs below bolts, lips and vents
        weep = mul(below, ramp(runs, .46, .62)); tone = 1 if wear else .3
        col = mix(mul(weep, ramp(noise(2.1, 3), .45, .6), .6 * tone * dirt), col, lin(0x6b3d22)); col = mix(mul(weep, .38 * tone * dirt), col, lin(0x29241d))
        col = mix(mul(side, ramp(runs, .5, .68), ramp(big, .4, .6, .3, 1), .3 * dirt), col, lin(0x342d24))
        # soot and oil gathered in the recesses; oil is a little shiny
        crev = ramp(ao, .9, .4); col = mix(mul(crev, ramp(mid, .25, .6, .55, 1.0), .3 + .42 * dirt), col, lin(0x1c1814)); rough = add(rough, mul(crev, ramp(big, .5, .62), -.2))
        # dust on anything facing up, thicker against ledges, and dried mud splashed on the lowest metre or so
        dust = mul(ramp(nz, .35, .95), ramp(add(mul(mid, .7), mul(fine, .3)), .36, .62, .3, 1), .42 * dirt)
        splash = mul(ramp(add(hz, mul(add(mid, mul(fine, .5)), -2.4)), -.75, -1.7), ramp(mid, .38, .6, .25, 1), .6 * dirt)
        soil = op('MAXIMUM', dust, splash, True); col = mix(soil, col, lin(0x85765d)); rough = add(rough, mul(soil, .3)); 
        L(col, b.inputs['Base Color']); L(op('MINIMUM', op('MAXIMUM', rough, .22), .97), b.inputs['Roughness'])
        if isinstance(metal, (int, float)): metal = mul(op('SUBTRACT', 1.0, soil), float(metal))
        else: metal = mul(metal, op('SUBTRACT', 1.0, soil))
        L(op('ADD', metal, 0.0, True), b.inputs['Metallic'])
    for name, c, s in (('glow', 0x2f8cff if spec else 0xff8a1e, 2.2 if spec else 5), ('lamp', 0xffe3b0, 7), ('glass', 0x0a0d0e, 0), ('scr', 0x6fe39a, 2.4), ('amb', 0xffa53a, 2.6)):
        m = out[name] = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = lin(c); b.inputs['Emission Color'].default_value = lin(c); b.inputs['Emission Strength'].default_value = s
        if name == 'glass': b.inputs['Roughness'].default_value = .12
    return out

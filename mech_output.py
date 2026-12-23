# Pose, light, render; in final mode also bake textures and export the .glb.
def pose(d):
    for k, r in d.items(): JOINTS[k][0].rotation_euler = [math.radians(a) for a in r]
def fists(t, a, b):
    s = 1 if t == '.L' else -1
    for f in range(4): pose({f'finger{f}a{t}': (0, s * a, 0), f'finger{f}b{t}': (0, s * b, 0)})
GUARD = {'torso': (3, 0, -6), 'shoulder.L': (-8, -9, 0), 'elbow.L': (-24, 0, 0), 'shoulder.R': (6, 9, 0), 'elbow.R': (-20, 0, 0),
         'hip.L': (-24, -5, 8), 'knee.L': (32, 0, 0), 'ankle.L': (-8, 5, 0), 'hip.R': (6, 6, -10), 'knee.R': (12, 0, 0), 'ankle.R': (-18, -6, 0)}
# remember rest-pose position so paint noise doesn't slide when posed
bpy.context.view_layer.update()
for o in MESHES:
    a = o.data.attributes.new('wpos', 'FLOAT_VECTOR', 'POINT')
    for i, v in enumerate(o.data.vertices): a.data[i].vector = o.matrix_world @ v.co
SC.render.engine = 'CYCLES'; cy = SC.cycles; pr = bpy.context.preferences.addons['cycles'].preferences
for dev in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
    try:
        pr.compute_device_type = dev; pr.get_devices()
        if any(d.type == dev for d in pr.devices):
            for d in pr.devices: d.use = d.type == dev
            cy.device = 'GPU'; print('MECH device', dev); break
    except TypeError: pass
PLAIN = ('glow', 'lamp', 'glass', 'scr', 'amb')
OUT = os.environ.get('MECH_OUT', HERE)
def studio():
    w = SC.world or bpy.data.worlds.new('w'); SC.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .62, .66, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    me = bpy.data.meshes.new('floor'); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); fl = bpy.data.objects.new('floor', me); SC.collection.objects.link(fl)
    m = bpy.data.materials.new('floor'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.16, .165, .16, 1); me.materials.append(m)
    for loc, e, sz, c in (((-7, -9, 11), 1900, 5, (1, .93, .82)), ((9, -5, 6), 600, 6, (.75, .88, 1)), ((3, 10, 9), 1500, 4, (1, .8, .6))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = sz; l.color = c; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (V((0, 0, 3.5)) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); SC.collection.objects.link(o)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); SC.collection.objects.link(cam); SC.camera = cam; cam.data.lens = 60; return cam
def shot(cam, name, az, el, dist, at=(0, 0, 4.2), res=(900, 1000), spp=48):
    a, e = math.radians(az), math.radians(el); at = V(at); p = at + V((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam.location = p; cam.rotation_euler = (at - p).to_track_quat('-Z', 'Y').to_euler(); SC.render.resolution_x, SC.render.resolution_y = res; cy.samples = spp; cy.use_denoising = True
    SC.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
def low(j): bpy.context.view_layer.update(); return min((o.matrix_world @ v.co).z for o in MESHES if o.parent == JOINTS[j][0] for v in o.data.vertices)
def plant():
    """Bend the right knee until both feet are level, then stand the mech on the ground."""
    a, b = 0, 60
    for _ in range(14):
        k = (a + b) / 2; pose({'knee.R': (k, 0, 0), 'hip.R': (8 - k * .5, 6, -10), 'ankle.R': (-8 - k * .5, -6, 0)})
        if low('ankle.R') < low('ankle.L'): a = k
        else: b = k
    JOINTS['root'][0].location.z -= min(low('ankle.L'), low('ankle.R')); print('MECH stance', round(k, 1))
if mode == 'pit':                      # quick look at the open cockpit; PIT=a, b or c for one angle
    cam = studio(); cam.data.lens = 50
    for o in MESHES: o.hide_render = o.parent.name.startswith(('hatch', 'eye', 'finger', 'thumb'))
    for n, az, el, d in (('pit_a', 0, 8, 4.2), ('pit_b', -32, 18, 3.8), ('pit_c', 28, 22, 3.4)):
        if os.environ.get('PIT', n[-1]) == n[-1]: shot(cam, n, az, el, d, at=(0, -.2, 6.35), res=(760, 860), spp=24)
if mode == 'preview' and KIND:           # new mechs: VIEW=a|b|c|d for one picture, so several can be made side by side
    cam = studio(); pose(STAND); fists('.L', 24, 34); fists('.R', 18, 26); bpy.context.view_layer.update(); JOINTS['root'][0].location.z -= min(low('ankle.L'), low('ankle.R')); W_ = os.environ.get('VIEW', 'abcd')
    for k, n, az, el, d, at, res in (('a', 'angle', -34, 1, 17, (0, 0, 3.95), (1000, 1250)), ('b', 'front', 0, 2, 18.5, (0, 0, 3.95), (760, 1000)), ('c', 'side', 90, 2, 18.5, (0, 0, 3.95), (760, 1000)), ('d', 'back', 148, 8, 18.5, (0, 0, 3.95), (760, 1000)), ('e', 'hull', -28, 4, 8, (0, -.2, 6.1), (1000, 900)), ('f', 'legs', -38, 8, 10, (0, 0, 2.2), (900, 1000)), ('h', 'arm', -52, 4, 7, (-1.5, .2, 4.7), (800, 1100)), ('g', 'rear', 152, 8, 8, (0, .3, 6.1), (1000, 900))):
        if k in W_: shot(cam, NAME + '_' + n, az, el, d, at=at, res=res, spp=32)
if mode == 'preview' and not KIND:
    cam = studio()
    for n, az in (('p_front', 0), ('p_side', 55), ('p_back', 155)) if not os.environ.get('CLOSE') else (): shot(cam, n, az, 6, 18.5, res=(620, 760), spp=24)
    pose(GUARD); fists('.L', 30, 38); fists('.R', 26, 34); plant(); shot(cam, 'p_guard', -30, 1, 16.5, at=(0, 0, 4.25), res=(1000, 1150), spp=64)
    shot(cam, 'p_torso', -28, 4, 7.5, at=(0, -.2, 6.2), res=(900, 900), spp=40); shot(cam, 'p_rear', 145, 16, 7.5, at=(0, .3, 6.3), res=(800, 800), spp=32); shot(cam, 'p_eye', -10, 0, 2.6, at=(0, -.9, 6.55), res=(700, 450), spp=32)
    pose({'hatch_top': (-72, 0, 0), 'hatch_low': (78, 0, 0)}); shot(cam, 'p_hatch', -22, 12, 7.5, at=(0, -.3, 6.3), res=(800, 800), spp=40)

if mode == 'final':
    import time
    T0 = time.time(); TEX = OUT
    # two texture sheets, so the arms (right in front of the player's eyes) get twice the sharpness of the rest
    ARM = ('shoulder', 'elbow', 'wrist', 'finger', 'thumb', 'ram')
    SETS = {'arms': [o for o in MESHES if o.name[5:].startswith(ARM)], 'body': [o for o in MESHES if not o.name[5:].startswith(ARM)]}
    def only(objs):
        for o in bpy.data.objects: o.select_set(False)
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
    for objs in SETS.values():
        only(objs); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        # a small angle limit keeps every plate nearly face-on to its patch of texture, so nothing is stretched
        bpy.ops.uv.smart_project(angle_limit=math.radians(28), island_margin=.0006, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    print('MECH uv', round(time.time() - T0), flush=True)
    # bake from merged copies: the scene is then loaded once per texture, not once per part
    bpy.context.view_layer.update(); BK = {}
    for g, objs in SETS.items():
        dup = []
        for o in objs:
            c = bpy.data.objects.new('bake', o.data.copy()); c.matrix_world = o.matrix_world.copy(); SC.collection.objects.link(c); dup.append(c); o.hide_render = True; o.select_set(False)
        with bpy.context.temp_override(active_object=dup[0], object=dup[0], selected_editable_objects=dup, selected_objects=dup): bpy.ops.object.join()
        BK[g] = dup[0]
    print('MECH merged', round(time.time() - T0), flush=True)
    size = 4096; paints = [m for k, m in MAT.items() if k not in PLAIN]; imgs = {}
    SC.render.bake.margin = 6; SC.render.bake.use_clear = False; cy.use_denoising = False
    for m in MAT.values(): tex = m.node_tree.nodes.new('ShaderNodeTexImage'); tex.name = 'BAKE'; m.node_tree.nodes.active = tex
    for kind, spp in (('color', 12), ('orm', 6)):
        for m in paints:
            nt = m.node_tree; b = nt.nodes['Principled BSDF']
            em = nt.nodes.new('ShaderNodeEmission'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); src = lambda s: b.inputs[s].links[0].from_socket if b.inputs[s].links else None
            if kind == 'color': nt.links.new(src('Base Color'), em.inputs[0])
            else:
                c = nt.nodes.new('ShaderNodeCombineColor'); c.inputs[0].default_value = 1
                for s, i in (('Roughness', 1), ('Metallic', 2)):
                    if src(s): nt.links.new(src(s), c.inputs[i])
                    else: c.inputs[i].default_value = b.inputs[s].default_value
                nt.links.new(c.outputs[0], em.inputs[0])
            nt.links.new(em.outputs[0], out.inputs[0])
        cy.samples = spp
        for g in SETS:
            im = imgs[g, kind] = bpy.data.images.new(f'mech_{g}_{kind}', size, size)
            if kind == 'orm': im.colorspace_settings.name = 'Non-Color'
            for m in MAT.values(): m.node_tree.nodes['BAKE'].image = im; m.node_tree.nodes.active = m.node_tree.nodes['BAKE']
            only([BK[g]]); bpy.ops.object.bake(type='EMIT'); print('MECH baked', g, kind, round(time.time() - T0), flush=True)
            im.filepath_raw = os.path.join(TEX, f'{NAME}_{g}_{kind}.png'); im.file_format = 'PNG'; im.save()
            if kind == 'orm': im.scale(2048, 2048)                       # shine and metal don't need full size
    for o in BK.values(): bpy.data.objects.remove(o)
    for o in MESHES: o.hide_render = False
    # one textured material for everything painted; lights and glass stay plain
    PAINT = {}
    for k in SETS:
        g = PAINT[k] = bpy.data.materials.new('mech_' + k); g.use_nodes = True; nt = g.node_tree; b = nt.nodes['Principled BSDF']
        a = nt.nodes.new('ShaderNodeTexImage'); a.image = imgs[k, 'color']; nt.links.new(a.outputs[0], b.inputs['Base Color'])
        r = nt.nodes.new('ShaderNodeTexImage'); r.image = imgs[k, 'orm']; sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(r.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic'])
    pit = PAINT['body'].copy(); pit.name = 'mech_pit'
    plain = {}
    for k in PLAIN:
        m = plain[MAT[k].name] = bpy.data.materials.new(k + '_'); m.use_nodes = True; q = m.node_tree.nodes['Principled BSDF']; o = MAT[k].node_tree.nodes['Principled BSDF']
        for s in ('Base Color', 'Emission Color', 'Emission Strength', 'Roughness'): q.inputs[s].default_value = o.inputs[s].default_value
    for o in MESHES:
        g = PAINT['arms' if o in SETS['arms'] else 'body']; me = o.data; old = [m.name for m in me.materials]; new = [pit if n.startswith('pit_') else plain.get(n, g) for n in old]; uniq = list(dict.fromkeys(new)); idx = [uniq.index(n) for n in new]; mi = [idx[p.material_index] for p in me.polygons]
        me.materials.clear()
        for m in uniq: me.materials.append(m)
        me.polygons.foreach_set('material_index', mi); me.attributes.remove(me.attributes['wpos'])
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, NAME + '.glb'), export_format='GLB', export_image_format='WEBP', export_image_quality=82, export_yup=True, export_attributes=False)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, NAME + '.blend'), compress=True); print('MECH exported', round(time.time() - T0), os.path.getsize(os.path.join(HERE, NAME + '.glb')) // 1024, 'KB')

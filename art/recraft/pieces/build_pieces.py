# Builds the 3D warrior pieces in Blender from the traced outlines (outlines.json, made by silhouettes.py):
# each outline is extruded into a chunky wooden piece with rounded edges, the face is printed on the front cap,
# each piece is exported as GLB, and a preview of all eight is rendered.
# Run: /Applications/Blender.app/Contents/MacOS/Blender -b -P build_pieces.py
# Low-poly variant (same pieces, faceted: simplified outline, one-step chamfer, flat shading) into glb-low/:
#   LOW=1 /Applications/Blender.app/Contents/MacOS/Blender -b -P build_pieces.py
import bpy, bmesh, json, math, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
data = json.load(open(os.path.join(HERE, 'outlines.json')))
BASE, K = 94, 0.01           # svg y of the base line; svg units -> metres (a piece is about 0.7 tall)
DEPTH, BEVEL = 0.11, 0.035   # half thickness and edge rounding
LOW = os.environ.get('LOW') == '1'
LOW_TOL = 1.4                # low-poly: outline points may move up to this many svg units

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def hex_rgb(h): return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (1,)

def paint(name, color, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 0.55
    if image:
        tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(image); tex.extension = 'CLIP'
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value = color
    # faint grain so it reads as painted wood in renders (not exported)
    noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 60; noise.inputs['Detail'].default_value = 6
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.06
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return m

def simplify(pts, tol):  # Ramer-Douglas-Peucker on a closed outline: keeps the corners, drops the points between them
    def rdp(seg):
        (ax, ay), (bx, by) = seg[0], seg[-1]; L = math.hypot(bx - ax, by - ay) or 1e-9
        d = [abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L for x, y in seg[1:-1]]
        if not d or max(d) <= tol: return [seg[0], seg[-1]]
        i = d.index(max(d)) + 1; return rdp(seg[:i + 1])[:-1] + rdp(seg[i:])
    far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    return rdp(pts[:far + 1])[:-1] + rdp(pts[far:] + [pts[0]])[:-1]

def piece(fac):
    pts = simplify(data['outlines'][fac], LOW_TOL) if LOW else data['outlines'][fac][::3]
    cu = bpy.data.curves.new(fac, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = DEPTH; cu.bevel_depth = BEVEL; cu.bevel_resolution = 0 if LOW else 3; cu.offset = -BEVEL * 0.6
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
    for p, (x, y) in zip(sp.points, pts): p.co = ((x - 50) * K, (BASE - y) * K, 0, 1)
    ob = bpy.data.objects.new(fac, cu); scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.convert(target='MESH'); ob = bpy.context.active_object
    me = ob.data
    # front-projected UVs so the face image lands on the front cap; front cap faces get material 1
    me.materials.append(paint(fac + '-paint', hex_rgb(data['colors'][fac])))
    me.materials.append(paint(fac + '-face', None, os.path.join(HERE, fac + '-front.png')))
    bm = bmesh.new(); bm.from_mesh(me); uv = bm.loops.layers.uv.active or bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        f.smooth = not LOW and abs(f.normal.z) < 0.999   # flat caps stay flat-shaded; the rounded rim is smooth (low-poly: all flat)
        f.material_index = 1 if f.normal.z > 0.92 else 0
        for l in f.loops: l[uv].uv = (l.vert.co.x / (K * 100) + 0.5, l.vert.co.y / (K * 100) + (100 - BASE) / 100)
    bm.to_mesh(me); bm.free()
    ob.rotation_euler = (math.radians(90), 0, 0)   # stand it up; the front cap faces -Y
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    ob.select_set(False)
    return ob

pieces = [piece(f) for f in data['colors']]

out = os.path.join(HERE, 'glb-low' if LOW else 'glb'); os.makedirs(out, exist_ok=True)
for ob in pieces:
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, ob.name + '.glb'), use_selection=True, export_format='GLB', export_yup=True, export_image_format='JPEG', export_jpeg_quality=85)

if LOW: print('done'); raise SystemExit
# preview: the eight pieces in a loose arc on the autumn ground
for i, ob in enumerate(pieces):
    a = math.radians(-50 + i * (100 / 7)); r = 3.2
    ob.location = (r * math.sin(a), r * math.cos(a) - 2.6, 0); ob.rotation_euler = (0, 0, -a * 0.6)
bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 1, 0)); ground = bpy.context.active_object
gm = bpy.data.materials.new('ground'); gm.use_nodes = True; gt = gm.node_tree
gtex = gt.nodes.new('ShaderNodeTexImage'); gtex.image = bpy.data.images.load(os.path.join(ROOT, 'app/src/assets/ink/ground/autumn.webp'))
gmap = gt.nodes.new('ShaderNodeMapping'); gmap.inputs['Scale'].default_value = (4, 4, 1); gco = gt.nodes.new('ShaderNodeTexCoord')
gt.links.new(gco.outputs['UV'], gmap.inputs['Vector']); gt.links.new(gmap.outputs['Vector'], gtex.inputs['Vector'])
gt.links.new(gtex.outputs['Color'], gt.nodes['Principled BSDF'].inputs['Base Color']); gt.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
ground.data.materials.append(gm)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam
cam.location = (0, -6.9, 2.4); cam.rotation_euler = (math.radians(74), 0, 0); cam.data.lens = 38
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); scene.collection.objects.link(sun)
sun.data.energy = 3.2; sun.data.angle = math.radians(6); sun.rotation_euler = (math.radians(50), math.radians(-25), math.radians(-30))
fill = bpy.data.objects.new('fill', bpy.data.lights.new('fill', 'AREA')); scene.collection.objects.link(fill)
fill.data.energy = 250; fill.data.size = 6; fill.location = (2, -5, 4); fill.rotation_euler = (math.radians(50), 0, math.radians(20))
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.95, 0.9, 0.82, 1); world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6

scene.render.engine = 'CYCLES'; scene.cycles.samples = 96; scene.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL'; prefs.get_devices()
    for d in prefs.devices: d.use = True
    scene.cycles.device = 'GPU'
except Exception as e: print('cpu render', e)
scene.render.resolution_x, scene.render.resolution_y = 1600, 800
scene.view_settings.view_transform = 'Standard'
scene.render.filepath = os.path.join(HERE, 'preview.png'); bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'pieces.blend'))
print('done')

"""Shared helpers for the portfolio models. Units: 1 Blender unit = 1 mm, z is up.

Every part carries custom properties that the website reads:
  ex     offset in the exploded state, [x, y, z] in glTF axes (y up)
  win    [start, end] of its movement within the explosion, 0..1
  grp    group for highlighting
  spin   signed speed factor, `axis` the rotation axis (x or y, glTF axes)
  front  1 for the housing half that slides away for the section view
"""
import bpy
import bmesh
import math
from mathutils import Vector

TAU = math.pi * 2


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'


_mats = {}


def material(name, color, metallic=0.0, rough=0.5, coat=0.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    rgb = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    b.inputs['Base Color'].default_value = (*lin, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    _mats[name] = m
    return m


def tag(ob, grp, ex=(0, 0, 0), win=(0, 1), spin=0, axis='y', front=0):
    x, y, z = ex
    ob['ex'] = [float(x), float(z), float(-y)]
    ob['blend_ex'] = [float(x), float(y), float(z)]
    ob['win'] = [float(win[0]), float(win[1])]
    ob['grp'] = grp
    if spin:
        ob['spin'] = float(spin)
        ob['axis'] = axis
    if front:
        ob['front'] = 1
    return ob


TILE = 40.0      # size of one texture tile in model units


def flat_uv(me):
    """Box projection in the part's own coordinates, for everything that is not turned."""
    uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n = p.normal
        a, b = ((1, 2) if abs(n.x) > max(abs(n.y), abs(n.z)) else (0, 2) if abs(n.y) > abs(n.z) else (0, 1))
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co[a] / TILE, co[b] / TILE)


def finish(me, angle=32):
    if not me.uv_layers:
        flat_uv(me)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(angle))
    me.update()
    return me


def obj(name, me, loc=(0, 0, 0), rot=(0, 0, 0)):
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    bpy.context.collection.objects.link(ob)
    return ob


def rounded(profile, r=0.8, steps=2, closed=True):
    """Rounds every corner of a profile, which gives the edges real highlights."""
    n = len(profile)
    out = []
    for i, p in enumerate(profile):
        p = Vector(p)
        if not closed and i in (0, n - 1):
            out.append(tuple(p))
            continue
        a, b = Vector(profile[i - 1]), Vector(profile[(i + 1) % n])
        u, v = a - p, b - p
        d = min(r, u.length * 0.4, v.length * 0.4)
        if p.x < 1e-6 or u.length < 1e-6 or v.length < 1e-6 or u.angle(v) > 2.75:
            out.append(tuple(p))
            continue
        s, e = p + u.normalized() * d, p + v.normalized() * d
        for k in range(steps + 1):
            t = k / steps
            out.append(tuple((1 - t) ** 2 * s + 2 * (1 - t) * t * p + t ** 2 * e))
    return out


def turned_uv(bm, profile, length):
    """u runs around the axis, v along the profile: textures then look like marks from the lathe."""
    uv = bm.loops.layers.uv.new('UVMap')
    around = max(1, round(max(r for r, _ in profile) * length / TILE))
    path, total = [], 0.0
    for i, p in enumerate(profile):
        total += math.dist(p, profile[i - 1]) if i else 0
        path.append((p[0], p[1], total))
    where = {}
    for r, z, t in path:
        where.setdefault((round(r, 3), round(z, 3)), t)
    for f in bm.faces:
        mid = math.atan2(*reversed(f.calc_center_median().xy[:])) if f.calc_center_median().xy.length > 1e-6 else 0
        for loop in f.loops:
            co = loop.vert.co
            r = co.xy.length
            a = math.atan2(co.y, co.x) if r > 1e-5 else mid
            while a - mid > math.pi:
                a -= TAU
            while a - mid < -math.pi:
                a += TAU
            loop[uv].uv = (a / TAU * around, where.get((round(r, 3), round(co.z, 3)), 0) / TILE)


def lathe(name, profile, mat, seg=72, start=0.0, length=TAU, closed=True):
    """Turned part around z from [(radius, height), ...]."""
    bm = bmesh.new()
    full = abs(length - TAU) < 1e-6
    cols = seg if full else seg + 1
    rows = []
    for r, z in profile:
        if r < 1e-6:
            rows.append([bm.verts.new((0, 0, z))] * cols)
        else:
            rows.append([bm.verts.new((r * math.cos(start + length * i / seg), r * math.sin(start + length * i / seg), z)) for i in range(cols)])
    pairs = list(zip(rows, rows[1:])) + ([(rows[-1], rows[0])] if closed else [])
    for low, high in pairs:
        for i in range(seg):
            j = (i + 1) % cols
            face = []
            for v in (low[i], low[j], high[j], high[i]):
                if v not in face:
                    face.append(v)
            if len(face) > 2:
                try:
                    bm.faces.new(face)
                except ValueError:
                    pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    turned_uv(bm, profile, length)
    if not full:
        # An open shell has no inside: orient it by a face on the outer radius.
        far = max(bm.faces, key=lambda f: (f.calc_center_median().xy.length, abs(f.normal.xy.length)))
        if far.normal.xy.dot(far.calc_center_median().xy) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    return finish(me)


def halves(name, profile, cutters, mat, hatch):
    """Turned part with stepped bores, cut at y = 0. Returns front half, back half and cut face."""
    base = obj(name, lathe(name, profile, mat, 112))
    for k, (cut, x, y) in enumerate(cutters):
        tool = obj('tool', lathe('tool', cut, mat, 48), (x, y, 0))
        mod = base.modifiers.new(f'bore{k}', 'BOOLEAN')
        mod.operation, mod.solver, mod.object = 'DIFFERENCE', 'EXACT', tool
    dg = bpy.context.evaluated_depsgraph_get()
    whole = bpy.data.meshes.new_from_object(base.evaluated_get(dg))
    for ob in [m.object for m in base.modifiers] + [base]:
        bpy.data.objects.remove(ob)
    result = []
    for side in (-1, 1):
        bm = bmesh.new()
        bm.from_mesh(whole)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=0.0005, plane_co=(0, 0, 0), plane_no=(0, side, 0), clear_inner=True)
        rim = [e for e in bm.edges if e.is_boundary]
        if side == 1:
            # The cut face gets its own mesh with millimetre UVs for the hatching
            cap = bmesh.new()
            uv = cap.loops.layers.uv.new('UVMap')
            seen = {}
            vert = lambda v: seen.setdefault((round(v.co.x, 3), round(v.co.z, 3)), None) or seen.__setitem__((round(v.co.x, 3), round(v.co.z, 3)), cap.verts.new((v.co.x, 0, v.co.z))) or seen[(round(v.co.x, 3), round(v.co.z, 3))]
            lines = []
            for e in rim:
                p, q = vert(e.verts[0]), vert(e.verts[1])
                if p != q and not cap.edges.get((p, q)):
                    lines.append(cap.edges.new((p, q)))
            bmesh.ops.triangle_fill(cap, use_beauty=True, use_dissolve=False, edges=lines, normal=(0, -1, 0))
            for f in cap.faces:
                f.normal_update()
                if f.normal.y > 0:
                    f.normal_flip()
                for loop in f.loops:
                    loop[uv].uv = (loop.vert.co.x, loop.vert.co.z)
            face = bpy.data.meshes.new(name + '_cut')
            cap.to_mesh(face)
            cap.free()
            face.materials.append(hatch)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(mat)
        result.append(finish(me))
    return (*result, face)


def outline(name, loops, height, mat, bevel=0.0):
    """Extruded flat part from closed 2D loops; inner loops become holes. Centred on z."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = height / 2 - bevel
    cu.bevel_depth = bevel
    cu.bevel_resolution = 0
    cu.offset = -bevel
    for pts in loops:
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for p, (x, y) in zip(sp.points, pts):
            p.co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    tmp = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    me.materials.append(mat)
    while me.uv_layers:          # curves bring stretched coordinates of their own
        me.uv_layers.remove(me.uv_layers[0])
    return finish(me)


def circle(r, n=32, cx=0, cy=0):
    return [(cx + r * math.cos(TAU * i / n), cy + r * math.sin(TAU * i / n)) for i in range(n)]


def join(name, parts):
    """Merges [(mesh, location, rotation)] into one mesh and keeps the materials."""
    obs = [obj(name, me, loc, rot) for me, loc, rot in [(p + ((0, 0, 0),) * 3)[:3] for p in parts]]
    for o in obs:
        o.data = o.data.copy()
    bpy.context.view_layer.update()
    mats = []
    bm = bmesh.new()
    for o in obs:
        me = o.data
        remap = []
        for m in me.materials:
            if m not in mats:
                mats.append(m)
            remap.append(mats.index(m))
        me.transform(o.matrix_world)
        first = len(bm.faces)
        bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        for f in bm.faces[first:]:
            f.material_index = remap[f.material_index] if remap else 0
        bpy.data.objects.remove(o)
    out = bpy.data.meshes.new(name)
    bm.to_mesh(out)
    bm.free()
    for m in mats:
        out.materials.append(m)
    return finish(out)


def box(name, size, mat, bevel=0.6, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.45), segments=seg, affect='EDGES', profile=0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    return finish(me)


def ball(name, r, mat, u=20, v=12):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    return finish(me)


def cap_screw(name, d, length, mat, dark):
    """Hexagon socket head cap screw. Origin under the head, thread points down."""
    r, h = d * 0.75, d
    head = lathe(name, rounded([(d * 0.5, 0), (r, 0), (r, h), (d * 0.46, h), (d * 0.46, h * 0.45), (0, h * 0.45)], 0.35, 2, False), mat, 28, closed=False)
    hexa = lathe(name, [(d * 0.47, h * 0.46), (d * 0.47, h * 0.99), (d * 0.52, h * 0.99)], dark, 6, closed=False)
    shank = [(d * 0.5, 0)]
    z = -d * 0.8
    shank.append((d * 0.5, z))
    while z > -length:
        shank += [(d * 0.42, z - 0.4), (d * 0.5, z - 0.8)]
        z -= 0.8
    shank += [(d * 0.36, z - 0.6), (0, z - 0.6)]
    return join(name, [(head,), (hexa,), (lathe(name, shank, mat, 16, closed=False),)])


def export(path, images='NONE', quality=82):
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', export_extras=True, export_apply=True, export_yup=True,
        export_texcoords=True, export_normals=True, export_tangents=False, export_animations=False,
        export_cameras=False, export_lights=False, export_image_format=images, export_image_quality=quality,
    )
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    print('EXPORTED', path, len(bpy.data.objects), 'objects', tris, 'triangles')


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def explode(amount):
    for ob in bpy.data.objects:
        if 'ex' in ob:
            a, b = ob['win']
            k = smooth((amount - a) / (b - a))
            ex = ob['blend_ex']
            ob.location = Vector(ob.get('home', ob.location)) + Vector(ex) * k


def remember_home():
    for ob in bpy.data.objects:
        if 'ex' in ob:
            ob['home'] = list(ob.location)


def studio(target, distance, direction, lens, size, out, samples=160, world=0.02):
    """Dark studio with three area lights, rendered with Cycles on the GPU."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            for dev in prefs.devices:
                dev.use = dev.type != 'CPU'
            sc.cycles.device = 'GPU'
            break
        except TypeError:
            continue
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('studio')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.9, 0.95, 1, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = world
    sc.world = w
    target = Vector(target)
    d = Vector(direction).normalized()

    def light(pos, power, sx, sy, color=(1, 1, 1)):
        li = bpy.data.lights.new('key', 'AREA')
        li.shape = 'RECTANGLE'
        li.size, li.size_y, li.energy, li.color = sx, sy, power, color
        o = bpy.data.objects.new('key', li)
        o.location = target + Vector(pos)
        o.rotation_euler = (target - o.location).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(o)

    k = distance * distance
    light((-0.55 * distance, -0.5 * distance, 0.75 * distance), 26 * k, distance * 0.55, distance * 0.55)
    light((0.8 * distance, -0.1 * distance, 0.25 * distance), 15 * k, distance * 0.22, distance * 0.8, (1, 0.83, 0.62))
    light((0.1 * distance, 0.75 * distance, 0.5 * distance), 18 * k, distance * 0.8, distance * 0.2, (0.8, 0.9, 1))
    light((0, -0.3 * distance, -0.8 * distance), 3 * k, distance * 0.6, distance * 0.4)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = lens
    cam.data.clip_end = distance * 20
    cam.data.clip_start = 1
    cam.location = target + d * distance
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print('RENDERED', out)

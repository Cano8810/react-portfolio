"""Clean architectural model of the campus, built after the measured plan of the scanned model.

blender --background --factory-startup --python blender/campus.py -- [--render DIR]
Units: 1000 = width of the plan. Every storey is one part, so the website can stack them up.
"""
import bpy
import bmesh
import math
import os
import random
import sys
from mathutils import Euler, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import common
from common import *
import textures as tx

reset()
random.seed(4)
common.TILE = 96.0

BRICK = material('brick', '#9c4a38', 0, 0.86)
BRICK2 = material('brick_base', '#7f3b2e', 0, 0.88)
STONE = material('stone', '#d8cfc2', 0, 0.8)
FRAME = material('frame', '#f1efea', 0, 0.5)
GLASS = material('glass', '#26333d', 0.35, 0.16)
ROOF = material('roof', '#5b6066', 0.1, 0.72)
METAL = material('unit', '#8d9399', 0.6, 0.42)
HALL = material('hall', '#3a3d41', 0.2, 0.6)
WHITE = material('white', '#eceae6', 0, 0.62)
PAVE = material('pave', '#c9c3b8', 0, 0.92)
ASPHALT = material('asphalt', '#5f6164', 0, 0.94)
LAWN = material('lawn', '#7c8b52', 0, 0.96)
LEAF = material('leaf', '#4f6a3a', 0, 0.9)
WOOD = material('wood', '#5b4636', 0, 0.9)
TYRE = material('tyre', '#1b1c1e', 0, 0.8)
PAINT = [material(f'paint{i}', c, 0.35, 0.32) for i, c in enumerate(('#e9e9e7', '#2b2f35', '#8d949b', '#31465e', '#7c2f2a'))]

ROOM = material('glass_room', '#ffffff', 0, 0.12)           # what lies behind a window, see textures.rooms
GLASS2 = material('glass_sky', '#4d6272', 0.3, 0.1)
FOLIAGE = material('foliage', '#ffffff', 0, 0.75)
FOLIAGE2 = material('foliage2', '#ffffff', 0, 0.75)
BLOOM = material('foliage_bloom', '#ffffff', 0, 0.75)
LAMP = material('lamp', '#f3ead6', 0, 0.4)

tx.dress(BRICK, (WALLS := tx.brick('brick', ('#86463a', '#754033', '#985a49', '#6a392f', '#8a4d40', '#5c342d'), '#a3978a', cols=16, rows=56)), 0.9)
tx.dress(BRICK2, (tx.image('brick_base', np.array(WALLS[0].pixels[:], dtype=np.float32).reshape(1024, 1024, 4)[..., :3] * 0.74), *WALLS[1:]), 0.9)
tx.dress(ROOF, tx.plates('roof', '#565a5e', '#71767a', '#43474b', 4, 3, gap=0.014, stain=0.3, grain=0.4), 0.6)
tx.dress(STONE, tx.concrete('stone', '#8d8a84', '#c6c2ba'), 0.8)
tx.dress(WHITE, tx.concrete('white', '#b9b6ae', '#e4e1da', 512), 0.6)


def picture_material(mat, img, alpha):
    nt = mat.node_tree
    node = nt.nodes.new('ShaderNodeTexImage')
    node.image = img
    bsdf = nt.nodes['Principled BSDF']
    nt.links.new(node.outputs[0], bsdf.inputs['Base Color'])
    if alpha:
        nt.links.new(node.outputs[1], bsdf.inputs['Alpha'])


picture_material(ROOM, tx.rooms('rooms'), False)
picture_material(FOLIAGE, tx.twig('foliage', '#22361a', '#6f8f3f', 1), True)
picture_material(FOLIAGE2, tx.twig('foliage2', '#2f451f', '#93a650', 2), True)
picture_material(BLOOM, tx.twig('foliage_bloom', '#2c4420', '#6f8f45', 3, bloom='#f0d3dc'), True)


def leaves(name, dark, light):
    n = 256
    clump, fine = tx.noise(n, 12, octaves=3), tx.noise(n, 90, octaves=2)
    t = np.clip((clump - 0.35) * 1.3 + (fine - 0.5) * 1.5, 0, 1)
    c = tx.tint(dark, light, t) * (0.55 + 0.75 * fine)[..., None]
    return tx.image(name, c), tx.normal(name + '_n', fine * 0.8 + clump * 0.5, 4.5), tx.orm(name + '_o', np.full((n, n), 0.86))


tx.dress(LEAF, leaves('leaf', '#2c4021', '#6f8a45'), 1)

P = lambda x, y: (x - 500.0, 500.0 - y)          # plan pixel to model
WALL = 5.0


def prism(name, pts, z0, z1, mat, bevel=0.8):
    me = outline(name, [pts], z1 - z0, mat, bevel)
    return (me, (0, 0, (z0 + z1) / 2))


def bar(size, mat, loc):
    return (box('bar', size, mat, 0), loc)


def facade(a, b, z0, h, brick, win=(13.0, 21.0), sill=9.0, pitch=24.0):
    """Wall from a to b with real window openings, frames and one glass sheet behind them."""
    a, b = Vector(a), Vector(b)
    d = b - a
    length, angle = d.length, math.atan2(d.y, d.x)
    cols = max(1, int((length - 14) // pitch))
    start = (length - (cols - 1) * pitch) / 2
    rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    w, wh = win
    loops, parts = [rect(0, 0, length, h)], []
    # local frame: x along the wall, y up, z outwards
    rot = (math.pi / 2, 0, angle)
    n = Vector((math.sin(angle), -math.cos(angle)))
    place = lambda x, y, z: (a.x + math.cos(angle) * x + n.x * z, a.y + math.sin(angle) * x + n.y * z, z0 + y)
    bars = bmesh.new()

    def quadbox(x0, y0, x1, y1, z0_, z1_):
        vs = [bars.verts.new((x, y, z)) for z in (z0_, z1_) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        for f in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            bars.faces.new([vs[i] for i in f])

    for i in range(cols):
        x = start + i * pitch
        loops.append(rect(x - w / 2, sill, x + w / 2, sill + wh))
        t = 0.9
        for q in ((x - w / 2, sill, x - w / 2 + t, sill + wh), (x + w / 2 - t, sill, x + w / 2, sill + wh),
                  (x - w / 2, sill, x + w / 2, sill + t), (x - w / 2, sill + wh - t, x + w / 2, sill + wh),
                  (x - t / 2, sill, x + t / 2, sill + wh), (x - w / 2, sill + wh * 0.62, x + w / 2, sill + wh * 0.62 + t)):
            quadbox(*q, -3.6, -2.4)
    me = bpy.data.meshes.new('bars')
    bars.to_mesh(me)
    bars.free()
    me.materials.append(FRAME)
    finish(me)
    parts.append((me, place(0, 0, 0), rot))
    sills = bmesh.new()
    for i in range(cols):
        x = start + i * pitch
        geom = bmesh.ops.create_cube(sills, size=1)['verts']
        bmesh.ops.scale(sills, vec=(w + 2.4, 1.3, 2.4), verts=geom)
        bmesh.ops.translate(sills, vec=(x, sill - 0.7, 0.2), verts=geom)
        geom = bmesh.ops.create_cube(sills, size=1)['verts']          # lintel above the opening
        bmesh.ops.scale(sills, vec=(w + 4.4, 2.6, 1.8), verts=geom)
        bmesh.ops.translate(sills, vec=(x, sill + wh + 1.3, 0.1), verts=geom)
    me = bpy.data.meshes.new('sills')
    sills.to_mesh(me)
    sills.free()
    me.materials.append(STONE)
    parts.append((finish(me), place(0, 0, 0), rot))
    # Brick piers between groups of windows, rain pipes on every second one
    for k, i in enumerate(range(0, cols + 1, 3)):
        x = min(max(start + (i - 0.5) * pitch, 3.5), length - 3.5)
        parts.append((box('pier', (6.4, h - 2.6, 2), brick, 0), place(x, (h - 2.6) / 2, 0.9), rot))
        if k % 2:
            parts.append((box('pipe', (1.5, h, 1.5), METAL, 0), place(x + 5, h / 2, 0.9), rot))
    parts.append((outline('wall', loops, WALL, brick), place(0, 0, -WALL / 2), rot))
    # One sheet per window. The whole numbers in its coordinates let the website tilt every pane a little
    pane = bmesh.new()
    uv = pane.loops.layers.uv.new('UVMap')
    dice = random.Random(f'{a}{z0}')
    for i in range(cols):
        x, top = start + i * pitch, sill + wh
        cu, cv = dice.randrange(16) / 4 + dice.randrange(4), dice.randrange(16) / 4
        face = pane.faces.new([pane.verts.new(v) for v in ((x - w / 2, sill, -3.2), (x + w / 2, sill, -3.2), (x + w / 2, top, -3.2), (x - w / 2, top, -3.2))])
        for loop, (u, v) in zip(face.loops, ((0.03, 0.03), (0.97, 0.03), (0.97, 0.97), (0.03, 0.97))):
            loop[uv].uv = (cu + u / 4, cv + v / 4)
    me = bpy.data.meshes.new('pane')
    pane.to_mesh(me)
    pane.free()
    me.materials.append(ROOM)
    parts.append((finish(me), place(0, 0, 0), rot))
    return parts


def inset(pts, by):
    """Moves every edge of an axis-parallel, counter-clockwise outline (positive = outwards)."""
    out = []
    n = len(pts)
    for i in range(n):
        p, q, r = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % n])
        u, v = (q - p).normalized(), (r - q).normalized()
        a, b = Vector((u.y, -u.x)), Vector((v.y, -v.x))
        cross = u.x * v.y - u.y * v.x
        out.append(tuple(q + (a + b) * by if abs(cross) > 0.5 else q + a * by))
    return out


def storey(name, pts, z, h, brick, skip=(), band=True, **kw):
    parts = []
    n = len(pts)
    for i in range(n):
        if i not in skip:
            parts += facade(pts[i], pts[(i + 1) % n], z, h, brick, **kw)
    parts.append(prism('slab', inset(pts, -WALL), z + h - 2.2, z + h - 0.4, STONE, 0))
    if band:
        parts.append(prism('band', inset(pts, 1.8), z + h - 2.6, z + h, STONE, 0.4))
    return join(name, parts)


ccw = lambda pts: [P(*p) for p in pts]
# Counter-clockwise seen from above
MAIN = ccw([(408, 75), (408, 550), (445, 550), (445, 845), (582, 845), (582, 75)])
WING = ccw([(582, 208), (582, 376), (795, 376), (795, 208)])
TOWER = ccw([(795, 225), (795, 301), (853, 301), (853, 225)])
LONG = ccw([(862, 238), (822, 372), (680, 790), (693, 816), (756, 834), (781, 815), (926, 275), (914, 246)])

FLOORS = [(0, 46), (46, 42), (88, 42), (130, 38)]
for i, (z, h) in enumerate(FLOORS):
    kw = {'win': (13, 25), 'sill': 11} if i == 0 else {'win': (13, 17), 'sill': 11} if i == 3 else {}
    ob = obj(f'main_{i}', storey(f'main_{i}', MAIN, z, h, BRICK2 if i == 0 else BRICK, **kw))
    tag(ob, 'main', (0, 0, 62 * (i + 1) + 10), (0.6 - 0.15 * i, 0.86 - 0.15 * i))
for i, (z, h) in enumerate([(0, 46), (46, 42), (88, 44)]):
    ob = obj(f'wing_{i}', storey(f'wing_{i}', WING, z, h, BRICK2 if i == 0 else BRICK, skip=(0,), **({'win': (13, 25), 'sill': 11} if i == 0 else {})))
    tag(ob, 'wing', (90, 0, 50 * (i + 1)), (0.54 - 0.14 * i, 0.8 - 0.14 * i))


def roof(name, pts, z, extras):
    parts = [prism('deck', pts, z, z + 3.4, ROOF, 0.6), prism('cornice', inset(pts, 4.2), z - 1.4, z + 1.2, STONE, 0.5)]
    rim = outline('rim', [inset(pts, 2.6), inset(pts, -1.6)], 6.5, ROOF, 0.4)
    return join(name, parts + [(rim, (0, 0, z + 3.6))] + extras)


def unit(x, y, w, d, h, z):
    px, py = P(x, y)
    return [(box('unit', (w, d, h), METAL, 1.2, 1), (px, py, z + 3 + h / 2)),
            (box('cap', (w + 3, d + 3, 1.6), ROOF, 0.5, 1), (px, py, z + 3 + h))]


Z = 168.5
extras = unit(523, 628, 40, 92, 13, Z) + unit(517, 790, 32, 68, 15, Z) + unit(530, 262, 36, 30, 11, Z) + unit(484, 260, 48, 32, 6, Z)
for y in range(300, 740, 40):
    px, py = P(492, y)
    extras.append((box('walk', (5, 34, 1.4), METAL, 0, 1), (px, py, Z + 4)))
vent = lathe('vent', rounded([(0, 0), (2.4, 0), (2.4, 7), (3.6, 7.4), (3.6, 9.4), (0, 10.4)], 0.4, 1, False), METAL, 16, closed=False)
for x, y in ((430, 120), (560, 150), (430, 210), (556, 330), (560, 420), (428, 470), (468, 600), (468, 690), (566, 700), (470, 800), (566, 560)):
    extras.append((vent, (*P(x, y), Z + 3)))
for x, y in ((540, 380), (540, 470), (440, 340), (440, 400)):          # skylights
    extras += [(box('curb', (15, 24, 3.4), WHITE, 0.5, 1), (*P(x, y), Z + 5)), (box('dome', (12.4, 21.4, 1.6), GLASS2, 0.5, 1), (*P(x, y), Z + 7.2))]
for y0, y1, x in ((330, 500, 512), (560, 600, 500)):                    # air ducts
    extras.append((box('duct', (7, y1 - y0, 6), METAL, 0.8, 1), (*P(x, (y0 + y1) / 2), Z + 7.5)))
extras += [(lathe('mast', [(0, 0), (0.6, 0), (0.4, 46), (0, 46)], METAL, 8, closed=False), (*P(536, 640), Z + 14)), (box('arm', (16, 0.7, 0.7), METAL, 0), (*P(536, 640), Z + 48))]
tag(obj('roof_main', roof('roof_main', MAIN, Z, extras)), 'main', (0, 0, 330), (0.02, 0.28))
extras = unit(700, 260, 30, 22, 8, 132) + unit(640, 330, 18, 18, 6, 132)
tag(obj('roof_wing', roof('roof_wing', WING, 132, extras)), 'wing', (90, 0, 225), (0.1, 0.36))

tower = facade(TOWER[1], TOWER[2], 0, 112, BRICK, win=(12, 20), sill=48, pitch=22) + facade(TOWER[2], TOWER[3], 0, 112, BRICK, win=(12, 20), sill=48, pitch=22) + facade(TOWER[3], TOWER[0], 0, 112, BRICK, win=(12, 20), sill=48, pitch=22)
tower += [prism('deck', TOWER, 110, 114, ROOF, 0.6), prism('cornice', inset(TOWER, 3), 108, 111, STONE, 0.5)] + unit(824, 262, 30, 34, 10, 111)
tag(obj('tower', join('tower', tower)), 'wing', (190, 0, 60), (0.34, 0.62))

# Long hall with shed ribs on a white roof
hall = [prism('body', LONG, 0, 50, HALL, 1), prism('lid', inset(LONG, 0), 50, 55, WHITE, 1.4)]
a, b = Vector(P(842, 305)), Vector(P(735, 800))
c, d = Vector(P(912, 330)), Vector(P(775, 812))
for k in range(1, 12):
    t = k / 12
    p, q = a.lerp(b, t), c.lerp(d, t)
    m, w = (p + q) / 2, (q - p)
    hall.append((box('rib', (w.length * 0.8, 6, 4), WHITE, 1, 1), (m.x, m.y, 56.4), (0, 0, math.atan2(w.y, w.x))))
tag(obj('hall', join('hall', hall)), 'hall', (230, 0, 30), (0.3, 0.66))

# Entrance hall at the short side
ramp = [prism('base', ccw([(458, 848), (578, 925), (622, 925), (620, 848)]), 0, 30, HALL, 1), prism('lid', ccw([(458, 848), (578, 925), (622, 925), (620, 848)]), 30, 33, METAL, 0.8)]
tag(obj('foyer', join('foyer', ramp)), 'hall', (0, -170, 20), (0.3, 0.66))
canopy = [(box('roof', (34, 96, 3), HALL, 0.8), (*P(392, 400), 40))]
for y in (358, 442):
    canopy.append((lathe('post', [(0, 0), (1.6, 0), (1.6, 39), (0, 39)], METAL, 12, closed=False), (*P(380, y), 0)))
# Glazed porch with a double door, so the entrance reads from the front
canopy += [(box('porch', (9, 46, 33), GLASS2, 0), (*P(403.5, 400), 16.5)), (box('head', (10.4, 49, 3), FRAME, 0.4, 1), (*P(403.2, 400), 34)),
           (box('step', (24, 62, 1.6), STONE, 0.4, 1), (*P(394, 400), 0.8)), (box('rail', (1.2, 46, 1.2), FRAME, 0), (*P(398.6, 400), 25))]
for y in (376.6, 388.5, 400, 411.5, 423.4):
    canopy.append((box('jamb', (1.6, 1.8, 33), FRAME, 0), (*P(398.6, y), 16.5)))
for y in (397.4, 402.6):
    canopy.append((box('grip', (1, 0.8, 9), METAL, 0), (*P(397.2, y), 13)))
tag(obj('canopy', join('canopy', canopy)), 'main', (-110, 0, 0), (0.2, 0.5))

# Ground plate with lawns, yard and edge
GROUND = ccw([(82, 72), (82, 640), (120, 650), (180, 650), (250, 634), (300, 606), (326, 700), (380, 790), (440, 848), (572, 930), (628, 930), (690, 836), (758, 846), (792, 822), (938, 276), (922, 236), (856, 218), (590, 66)])
slab = [prism('slab', GROUND, -16, -2, STONE, 1.6)]

# The surface is one painted plan: lawn, slabs, asphalt, kerbs, bays and dirt, all in place and without tiling
N = 2048
gy, gx = np.mgrid[0:N, 0:N]
plan_x, plan_y = gx / N * 1000, 1000 - gy / N * 1000


def inside(pts):
    hit = np.zeros((N, N), bool)
    for i, (x1, y1) in enumerate(pts):
        x0, y0 = pts[i - 1]
        if y0 != y1:
            hit ^= ((y0 > plan_y) != (y1 > plan_y)) & (plan_x < (x1 - x0) * (plan_y - y0) / (y1 - y0) + x0)
    return hit


def grown(mask, px):
    out = mask.copy()
    for dx, dy in ((px, 0), (-px, 0), (0, px), (0, -px), (px * 7 // 10, px * 7 // 10), (-px * 7 // 10, px * 7 // 10), (px * 7 // 10, -px * 7 // 10), (-px * 7 // 10, -px * 7 // 10)):
        out |= np.roll(mask, (dy, dx), (0, 1))
    return out


fine, mid, wide = tx.noise(N, 512, octaves=2), tx.noise(N, 60, octaves=4), tx.noise(N, 9, octaves=4)
slabs = np.minimum(np.minimum((plan_x / 7.5) % 1, 1 - (plan_x / 7.5) % 1), np.minimum((plan_y / 7.5) % 1, 1 - (plan_y / 7.5) % 1))
tone = np.random.default_rng(3).random((140, 140))[(plan_y / 7.5).astype(int), (plan_x / 7.5).astype(int)]
paint = tx.tint('#a49d92', '#cbc5ba', np.clip(0.3 + 0.35 * tone + (wide - 0.5) * 1.6, 0, 1)) * np.where(slabs < 0.06, 0.78, 1)[..., None]
lawns = [[(88, 80), (88, 330), (150, 330), (150, 186), (270, 186), (402, 150), (402, 80)], [(588, 78), (588, 204), (790, 204), (820, 214)],
         [(262, 200), (262, 520), (330, 520), (330, 200)], [(328, 604), (330, 690), (384, 780), (398, 760), (398, 604)], [(88, 360), (88, 632), (122, 642), (176, 642), (176, 360)]]
roads = [[(588, 380), (588, 842), (676, 842), (672, 790), (812, 372)], [(338, 196), (404, 170), (404, 598), (338, 598)]]
road = inside(roads[0]) | inside(roads[1])
lawn = np.zeros((N, N), bool)
for pts in lawns:
    lawn |= inside(pts)
kerb = (grown(road, 4) | grown(lawn, 4)) & ~road & ~lawn
paint = np.where(road[..., None], tx.tint('#4a4c4f', '#6b6d6f', np.clip(0.4 + (wide - 0.5) * 2.2, 0, 1)), paint)
paint = np.where(lawn[..., None], tx.tint('#3c5024', '#758844', np.clip(0.4 + (wide - 0.5) * 0.9 + (mid - 0.5) * 0.9, 0, 1)) * (0.6 + 0.56 * fine)[..., None], paint)
paint = np.where(kerb[..., None], tx.rgb('#d9d4ca'), paint)
bays = np.zeros((N, N), bool)
for k in range(24):
    bays |= (abs(plan_y - (391 + 18 * k)) < 0.55) & (plan_x > 591) & (plan_x < 625)
for y in range(400, 830, 22):
    bays |= (abs(plan_x - 648 - (y - 400) * 0.02) < 0.6) & (plan_y > y) & (plan_y < y + 11)
paint = np.where((bays & road)[..., None], tx.rgb('#dcdad4') * (0.75 + 0.3 * mid)[..., None], paint)
paint *= (0.84 + 0.24 * mid + 0.12 * fine)[..., None]
base = np.zeros((N, N), bool)
for pts in ([(408, 75), (408, 550), (445, 550), (445, 845), (582, 845), (582, 75)], [(582, 208), (582, 376), (853, 376), (853, 208)]):
    base |= inside(pts)
paint = np.where(base[..., None], tx.rgb('#8f8a82') * (0.8 + 0.4 * mid)[..., None], paint)

SURFACE = material('surface', '#ffffff', 0, 0.92)
top = outline('surface', [GROUND], 1.4, SURFACE, 0)
for loop, uv in zip(top.loops, top.uv_layers[0].data):
    co = top.vertices[loop.vertex_index].co
    uv.uv = (co.x / 1000 + 0.5, co.y / 1000 + 0.5)
ground = obj('ground', join('ground', slab + [(top, (0, 0, -1.3))]))
tag(ground, 'ground', (0, 0, -150), (0.7, 1))
# The website plants the blades of grass itself: corners of the lawns in model units, x and z of glTF
for k, pts in enumerate(lawns):
    ground[f'lawn{k}'] = [float(c) for p in pts for c in (P(*p)[0], -P(*p)[1])]


def cards(name, mat, spots, seed):
    """Foliage: three crossed squares with a picture of a twig on every spot (x, y, z, size)."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    for x, y, z, size in spots:
        for k in range(3):
            turn = Euler((rnd.uniform(-0.5, 0.5) + (math.pi / 2 if k else 0.25), rnd.uniform(-0.4, 0.4), k * 1.6 + rnd.uniform(-0.5, 0.5))).to_matrix()
            flip = rnd.choice((0, 1))
            face = bm.faces.new([bm.verts.new(turn @ Vector((u * size, v * size, 0)) + Vector((x, y, z))) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            for loop, q in zip(face.loops, ((flip, 0), (1 - flip, 0), (1 - flip, 1), (flip, 1))):
                loop[uv].uv = q
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    return finish(me)


def crown(seed, count=64):
    """Bunches of leaves around a crown of radius 1: uneven, with gaps, fuller at the outside."""
    rnd = random.Random(seed)
    spots = []
    for k in range(count):
        up = 1 - 1.72 * (k + 0.5) / count
        flat, ang = math.sqrt(1 - up * up), k * 2.39996 + rnd.uniform(-0.2, 0.2)
        lump = 0.78 + 0.13 * math.sin(ang * 2 + seed) + 0.1 * math.sin(ang * 3 + up * 5 + seed * 2)
        r = lump * (rnd.uniform(0.35, 0.6) if k % 4 == 0 else rnd.uniform(0.82, 1))
        spots.append((math.cos(ang) * flat * r, math.sin(ang) * flat * r, up * r * 1.08, rnd.uniform(0.25, 0.36)))
    return spots


def limb(a, b, r0, r1):
    a, b = Vector(a), Vector(b)
    me = lathe('limb', [(0, 0), (r0, 0), (r1, (b - a).length), (0, (b - a).length)], WOOD, 7, closed=False)
    return (me, tuple(a), tuple((b - a).to_track_quat('Z', 'Y').to_euler()))


TREES = []
for i, m in enumerate((FOLIAGE, FOLIAGE2, FOLIAGE)):
    rnd = random.Random(i + 40)
    parts = [limb((0, 0, 0), (0.03, 0.02, 0.95), 0.11, 0.075), limb((0.03, 0.02, 0.93), (0, 0.04, 2.1), 0.075, 0.02)]
    for k in range(6):
        ang, z = k * 1.1 + rnd.random(), rnd.uniform(0.85, 1.4)
        parts.append(limb((0.02, 0.02, z), (math.cos(ang) * 0.6, math.sin(ang) * 0.6, z + rnd.uniform(0.45, 0.8)), 0.04, 0.012))
    TREES.append(join(f'tree{i}', parts + [(cards('c', m, crown(i), i), (0, 0, 1.75))]))
SPOTS = [(118, 112, 30), (118, 177, 27), (123, 266, 31), (116, 388, 27), (142, 428, 18), (127, 470, 19), (128, 530, 36), (315, 135, 34), (300, 232, 29), (300, 306, 25), (150, 596, 25), (300, 500, 25), (360, 606, 17), (356, 655, 27), (358, 712, 26), (366, 768, 19), (424, 675, 17), (424, 735, 16), (646, 862, 13), (190, 120, 21), (250, 118, 18), (700, 170, 16), (640, 140, 19)]
for i, (x, y, r) in enumerate(SPOTS):
    ob = obj(f'tree_{i}', TREES[i % 3], (*P(x, y), 0), (0, 0, i * 1.3))
    ob.scale = (r, r, r * 1.02)
    ob.rotation_euler = (0, 0, i * 1.3)
    t = 0.02 + 0.2 * (i % 7) / 7
    tag(ob, 'green', (0, 0, 0), (t, t + 0.16))
    ob['grow'] = 1


def car(name, paint):
    side = [(-14, 2), (14, 2), (14.6, 4.6), (13.6, 6.2), (8, 7), (4.4, 10.4), (-6, 10.6), (-10.6, 7), (-14.2, 6.4)]
    body = outline(name, [side], 11.4, paint, 0.7)
    cab = outline(name, [[(-9.4, 7.1), (6.9, 7.2), (3.9, 9.8), (-5.8, 9.9)]], 11.7, GLASS, 0.2)
    wheel = lathe(name, rounded([(0.4, -1.1), (2.3, -1.1), (2.3, 1.1), (0.4, 1.1)], 0.4), TYRE, 18)
    r = (math.pi / 2, 0, 0)
    lights = [(box('l', (0.6, 2.4, 1), LAMP, 0), (14.3, y, 5.2)) for y in (-4.2, 4.2)] + [(box('l', (0.6, 2.4, 1), BRICK2, 0), (-14, y, 5.4)) for y in (-4.2, 4.2)]
    return join(name, lights + [(body, (0, 0, 0), r), (cab, (0, 0, 0), r)] + [(wheel, (x, y, 2.3), r) for x in (-8.6, 8.8) for y in (-5, 5)])


CARS = [car(f'car{i}', m) for i, m in enumerate(PAINT)]
LOTS = [(608, 400, 0, 2), (608, 418, 0, 1), (608, 454, 0, 0), (608, 472, 0, 3), (608, 508, 180, 0), (608, 544, 0, 4), (608, 580, 180, 2), (608, 616, 0, 1), (608, 652, 180, 0), (608, 688, 0, 3), (608, 760, 0, 2), (608, 796, 180, 0),
        (700, 470, 65, 1), (724, 476, 65, 0), (690, 530, 65, 2), (714, 540, 245, 3), (676, 600, 65, 0), (668, 640, 245, 1), (346, 316, 90, 0), (346, 530, 90, 2), (346, 478, 90, 1)]
for i, (x, y, rot, k) in enumerate(LOTS):
    ob = obj(f'car_{i}', CARS[k], (*P(x, y), 0.3), (0, 0, math.radians(rot)))
    t = 0.0 + 0.16 * (i % 6) / 6
    tag(ob, 'cars', (0, 0, 0), (t, t + 0.12))
    ob['grow'] = 1

post = join('lamp', [(lathe('p', [(0, 0), (1.5, 0), (1.1, 3), (0.6, 3.4), (0.5, 38), (0, 38)], HALL, 10, closed=False),), (box('h', (9, 2.6, 1.2), HALL, 0.4, 1), (3.4, 0, 38)), (box('g', (6.4, 1.8, 0.4), LAMP, 0), (3.8, 0, 37.2))])
for i, (x, y, rot) in enumerate(((336, 250, 0), (336, 466, 0), (336, 560, 0), (640, 860, 90), (200, 345, 90), (240, 560, 180), (300, 540, 0), (740, 392, 270), (520, 900, 90))):
    ob = obj(f'lamp_{i}', post, (*P(x, y), 0), (0, 0, math.radians(rot)))
    tag(ob, 'ground', (0, 0, 0), (0.05, 0.2))
    ob['grow'] = 1


def hedge(length, seed):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(length, 8, 9), verts=bm.verts)
    bmesh.ops.bisect_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 10], cuts=int(length // 7))
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    for v in bm.verts:
        v.co += Vector((math.sin(v.co.y + v.co.x * 1.7 + seed), math.cos(v.co.x * 1.3 + v.co.z), math.sin(v.co.x * 0.9 + seed))) * 0.7
        v.co.z += 4.2
    me = bpy.data.meshes.new('hedge')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(LEAF)
    common.TILE, keep = 22, common.TILE
    finish(me, 80)
    common.TILE = keep
    return me


for i, (x, y, length, rot) in enumerate(((254, 260, 100, 90), (254, 400, 100, 90), (184, 460, 120, 90), (690, 212, 150, 0), (404, 690, 90, 90), (210, 194, 100, 0))):
    rnd = random.Random(i + 70)
    twigs = [(q, rnd.uniform(-4, 4), rnd.uniform(3, 9), rnd.uniform(2.6, 3.6)) for q in np.arange(-length / 2, length / 2, 1.9)]
    ob = obj(f'hedge_{i}', join('hedge', [(hedge(length, i),), (cards('h', FOLIAGE, twigs, i),)]), (*P(x, y), 0), (0, 0, math.radians(rot)))
    tag(ob, 'green', (0, 0, 0), (0.08 + 0.02 * i, 0.26))
    ob['grow'] = 1

# Bushes in beds along the walls and between the trees; one part per bed, so they cost little to draw
BEDS = [[(400, y, 6.5) for y in (196, 208, 221, 235, 249, 262, 276, 290)], [(400, y, 6.5) for y in (508, 520, 533, 547, 560)] + [(397, y, 8) for y in (612, 626, 762)],
        [(100, 150, 11), (112, 146, 8), (100, 226, 9), (108, 318, 10), (120, 322, 7), (175, 98, 9), (187, 95, 7), (330, 96, 9), (342, 98, 7)],
        [(270, 268, 8), (272, 282, 6), (270, 345, 9), (274, 360, 7), (276, 440, 9), (272, 454, 7), (322, 420, 8), (320, 432, 6)],
        [(100, 420, 10), (110, 428, 7), (100, 500, 11), (112, 508, 8), (104, 560, 9), (166, 372, 8), (164, 520, 8), (166, 534, 6), (132, 622, 9), (166, 630, 7)],
        [(340, 640, 9), (346, 650, 7), (380, 720, 8), (388, 730, 6), (344, 690, 8), (384, 640, 7), (382, 772, 7)],
        [(600, 196, 8), (614, 197, 7), (780, 194, 8), (766, 196, 6), (600, 90, 9), (606, 104, 7)]]
for i, bed in enumerate(BEDS):
    cx, cy = sum(b[0] for b in bed) / len(bed), sum(b[1] for b in bed) / len(bed)
    parts, middles = [], []
    for k, (x, y, r) in enumerate(bed):
        rnd = random.Random(i * 50 + k)
        dx, dy = x - cx, cy - y
        twigs = []
        for q in range(15):
            up, ang = 1 - (q + 0.5) / 15, q * 2.39996 + rnd.random() * 0.6
            flat = math.sqrt(1 - up * up)
            twigs.append((dx + math.cos(ang) * flat * r * 0.8, dy + math.sin(ang) * flat * r * 0.8, up * r * 0.85 + r * 0.2, r * rnd.uniform(0.36, 0.5)))
        parts.append((cards('b', (FOLIAGE, FOLIAGE2, BLOOM)[(k * 7 + i) % 5 % 3], twigs, i * 50 + k),))
        middles += [dx, 0.0, -dy]
    ob = obj(f'bushes_{i}', join('bushes', parts), (*P(cx, cy), 0))
    tag(ob, 'green', (0, 0, 0), (0.02 + 0.02 * i, 0.2 + 0.02 * i))
    ob['grow'] = 1
    ob['middles'] = [float(v) for v in middles]

# Soft shadow where things meet the ground, computed with Cycles and multiplied into the plan
plate = obj('bake', bpy.data.meshes.new_from_object(ground))
bm = bmesh.new()
bm.from_mesh(plate.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < -0.7 or f.normal.z < 0.9], context='FACES')
bm.to_mesh(plate.data)
bm.free()
plate.location.z += 0.05
ground.hide_render = True
greens = [ob for ob in bpy.data.objects if ob.get('grp') == 'green']          # the sun of the website draws their shadows
for ob in greens:
    ob.hide_render = True
target = bpy.data.images.new('ao', 1024, 1024, float_buffer=True)
bake_mat = bpy.data.materials.new('bake')
bake_mat.use_nodes = True
node = bake_mat.node_tree.nodes.new('ShaderNodeTexImage')
node.image = target
bake_mat.node_tree.nodes.active = node
plate.data.materials.clear()
plate.data.materials.append(bake_mat)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 48
sc.world = bpy.data.worlds.new('ao')
sc.world.light_settings.distance = 70
bpy.ops.object.select_all(action='DESELECT')
plate.select_set(True)
bpy.context.view_layer.objects.active = plate
bpy.ops.object.bake(type='AO', margin=8)
px = np.empty(1024 * 1024 * 4, dtype=np.float32)
target.pixels.foreach_get(px)
ao = px.reshape(1024, 1024, 4)[..., 0]
print('AO', ao.min(), ao.mean(), ao.max())
ao = (ao + np.roll(ao, 1, 0) + np.roll(ao, 1, 1) + np.roll(ao, (1, 1), (0, 1))) / 4
ao = np.kron(ao, np.ones((2, 2)))
bpy.data.objects.remove(plate)
for ob in [ground, *greens]:
    ob.hide_render = False
bumps = fine * 0.5 + np.where(lawn, mid, 0) * 0.8 + np.where(slabs < 0.06, -0.3, 0) * ~road * ~lawn + kerb * 0.4
small = lambda a: a[::2, ::2]
tx.dress(SURFACE, (tx.image('surface', paint * (0.42 + 0.58 * np.clip(ao, 0, 1) ** 0.8)[..., None]), tx.normal('surface_n', small(small(bumps)), 0.8), tx.orm('surface_o', small(0.95 - 0.12 * road))), 0.7)

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
export(os.path.join(root, 'public', 'models', 'campus.glb'), 'WEBP', 80)

if '--render' in sys.argv:
    out = sys.argv[sys.argv.index('--render') + 1]
    from common import studio
    bpy.context.scene.render.film_transparent = True
    studio((0, 0, 40), 2300, (-0.78, -0.62, 0.5), 62, (1400, 900), os.path.join(out, 'campus_still.png'), samples=96, world=0.35)

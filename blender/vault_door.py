"""Round vault door for the private area. The parts fly together, the bolts slide, the door swings.

blender --background --factory-startup --python blender/vault_door.py -- [--render DIR]
Built around z and then turned, so that the door faces -y in Blender (towards the camera in the browser).
"""
import bpy
import math
import os
import sys
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import textures as tx

reset()

STEEL = material('steel', '#b9bdc2', 1, 0.3)
DARK = material('gunmetal', '#3c3f44', 0.9, 0.42)
PLATE = material('door', '#7d8288', 0.95, 0.36)
BRASS = material('brass', '#c79a5b', 1, 0.28)
SCREW = material('bolthead', '#2f3135', 0.8, 0.4)
WALL = material('wall', '#4a4d52', 0.7, 0.55)

PAINT = material('paint', '#1f2124', 0.2, 0.5)
MACHINED = tx.turned('machined', 0.3, 0.26, scratches=11)
FINE = tx.turned('fine', 0.3, 0.14, scratches=9, marks=0.5)
CAST = tx.cast('cast', 0.52)
for mat, maps, strength in ((STEEL, MACHINED, 1), (PLATE, MACHINED, 1), (BRASS, FINE, 1), (DARK, CAST, 0.6), (WALL, CAST, 1), (SCREW, FINE, 0.8)):
    tx.dress(mat, maps, strength)

FACE = Matrix.Rotation(math.pi / 2, 4, 'X')      # z axis of the parts becomes -y


def put(name, me, grp, at=(0, 0, 0), rot=0.0, ex=(0, 0, 0), win=(0, 1), **extra):
    """Places a part in door coordinates: x right, y up, z towards the viewer."""
    ob = obj(name, me)
    ob.matrix_world = FACE @ Matrix.Translation(at) @ Matrix.Rotation(rot, 4, 'Z')
    bpy.context.view_layer.update()
    e = FACE.to_3x3() @ Vector(ex)
    tag(ob, grp, tuple(e), win)
    for key, value in extra.items():
        ob[key] = value
    return ob


def gear(teeth, m, width, mat, bore, holes=0, hole_r=0, hole_at=0):
    r = teeth * m / 2
    pts = []
    for i in range(teeth):
        a = i * TAU / teeth
        for rr, f in ((r - 1.2 * m, -0.33), (r - 1.2 * m, -0.24), (r - 0.1 * m, -0.135), (r + 0.95 * m, -0.07), (r + 0.95 * m, 0.07), (r - 0.1 * m, 0.135), (r - 1.2 * m, 0.24)):
            pts.append((rr * math.cos(a + f * TAU / teeth), rr * math.sin(a + f * TAU / teeth)))
    loops = [pts, circle(bore, 56)]
    for i in range(holes):
        a = (i + 0.5) * TAU / holes
        loops.append(circle(hole_r, 28, hole_at * math.cos(a), hole_at * math.sin(a)))
    return outline('gear', loops, width, mat, 0.5)


def square(r, k=0.16, n=8):
    """Rounded square as wall plate."""
    pts, c = [], r * (1 - k)
    for q in range(4):
        sx, sy = ((1, 1), (-1, 1), (-1, -1), (1, -1))[q]
        for i in range(n + 1):
            a = q * math.pi / 2 + i / n * math.pi / 2
            pts.append((sx * c + r * k * math.cos(a), sy * c + r * k * math.sin(a)))
    return pts


# Frame in the wall
put('frame', outline('frame', [square(138), circle(104, 96)], 22, WALL, 1.6), 'frame', (0, 0, -10), ex=(0, 0, -150), win=(0.55, 1))
bead = [(118.6 + 1.5 * math.cos(t * TAU / 10), 0.6 + 1.5 * math.sin(t * TAU / 10)) for t in range(10)]
weld = lathe('weld', bead, DARK, 420)
for v in weld.vertices:            # overlapping ripples of a weld seam
    a = math.atan2(v.co.y, v.co.x)
    f = 1 + 0.0042 * abs(math.sin(a * 105)) + 0.0012 * math.sin(a * 23)
    v.co = (v.co.x * f, v.co.y * f, v.co.z * (1 + 0.35 * abs(math.sin(a * 105))))
put('weld', finish(weld), 'frame', ex=(0, 0, -120), win=(0.52, 0.97))
rivet = lathe('rivet', [(0, 3.1), (1.4, 2.9), (2.6, 2.1), (3.3, 0.8), (3.5, 0), (0, 0)][::-1], STEEL, 22, closed=False)
for q in range(4):
    sx, sy = ((1, 1), (-1, 1), (-1, -1), (1, -1))[q]
    tri = [(sx * 131, sy * 131), (sx * 131, sy * 103), (sx * 103, sy * 131)]
    corner = [(outline('corner', [tri], 3.4, DARK, 0.7),)] + [(rivet, (sx * x, sy * y, 1.6)) for x, y in ((126, 113), (113, 126), (125, 125))]
    put(f'corner_{q}', join('corner', corner), 'frame', (0, 0, 2.4), ex=(sx * 60, sy * 60, 40), win=(0.2 + 0.03 * q, 0.7 + 0.03 * q))
put('ring', lathe('ring', rounded([(100, -10), (118, -10), (118, 6), (112, 10), (110.4, 10), (110.4, 9.1), (109.4, 9.1), (109.4, 10), (105.2, 10), (105.2, 9.1), (104.2, 9.1), (104.2, 10), (100, 10)], 0.5), STEEL, 144), 'frame', (0, 0, 0), ex=(0, 0, -95), win=(0.5, 0.95))
head = join('head', [(lathe('h', rounded([(0, 0), (4.6, 0), (4.6, 3.4), (3.6, 4.2), (0, 4.2)], 0.5, 2, False), SCREW, 6, closed=False),), (lathe('w', rounded([(0, -0.6), (6.4, -0.6), (6.4, 0.3), (0, 0.3)], 0.2, 2, False), STEEL, 28, closed=False),)])
for i in range(16):
    a = (i + 0.5) * TAU / 16
    x, y = math.cos(a), math.sin(a)
    put(f'screw_{i}', head, 'frame', (x * 124.5, y * 124.5, 1), rot=i, ex=(x * 70, y * 70, 90), win=(0.02 + 0.012 * i, 0.32 + 0.012 * i), turn=2.0)

# Door leaf, stepped like a plug
leaf = rounded([(0, -34), (86, -34), (86, -20), (92, -20), (92, -8), (98.5, -8), (98.5, 4), (94, 7), (93.2, 7), (93.2, 6.2), (92.4, 6.2), (92.4, 7), (82, 7), (80, 2), (78, 2), (78, 1.2), (77, 1.2), (77, 2), (73.4, 2), (73.4, 1.2), (72.4, 1.2), (72.4, 2), (0, 2)], 0.5, 2, False)
put('leaf', lathe('leaf', leaf, PLATE, 128, closed=False), 'door', ex=(0, 0, -40), win=(0.42, 0.88), door=1)
put('rim', lathe('rim', rounded([(82.5, 6), (87, 6), (87, 9.4), (82.5, 9.4)], 0.7), BRASS, 112), 'door', ex=(0, 0, 160), win=(0.2, 0.6), door=1)

# Scale of the dial: engraved lines, every sixth one longer
marks = []
for i in range(72):
    a = i * TAU / 72
    long = i % 6 == 0
    r = 84.75
    marks.append((box('m', (3.4 if long else 2.1, 0.5 if long else 0.32, 0.5), PAINT, 0), (r * math.cos(a), r * math.sin(a), 9.4), (0, 0, a)))
put('scale', join('scale', marks), 'door', ex=(0, 0, 175), win=(0.18, 0.58), door=1)
flat_head = join('flat', [(lathe('f', rounded([(0, 0), (1.9, 0), (1.9, 0.7), (1.5, 1), (0, 1)], 0.2, 2, False), STEEL, 24, closed=False),), (box('slot', (3.1, 0.55, 0.3), PAINT, 0), (0, 0, 0.95))])
ring_of = [(flat_head, (89.7 * math.cos(a), 89.7 * math.sin(a), 6.9), (0, 0, k * 2.3)) for k, a in enumerate((i + 0.5) * TAU / 24 for i in range(24))]
put('leaf_screws', join('leaf_screws', ring_of), 'door', ex=(0, 0, 120), win=(0.24, 0.66), door=1)

# Locking bolts around the leaf
bolt = join('bolt', [(lathe('b', rounded([(0, 0), (5.6, 0), (5.6, 21), (5, 21.5), (5, 22.5), (5.6, 23), (5.6, 25), (5, 25.5), (5, 26.5), (5.6, 27), (5.6, 34), (4.4, 36), (0, 36)], 0.4, 2, False), STEEL, 32, closed=False),),
                     (lathe('c', rounded([(5.7, 2), (8, 2), (8, 12), (5.7, 12)], 0.5), DARK, 32),)])
for i in range(12):
    a = i * TAU / 12
    x, y = math.cos(a), math.sin(a)
    ob = put(f'bolt_{i}', bolt, 'door', ex=(x * 95, y * 95, 12), win=(0.16 + 0.02 * (i % 6), 0.62 + 0.02 * (i % 6)), door=1)
    ob.matrix_world = FACE @ Matrix.Translation((x * 74, y * 74, -13)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    s = FACE.to_3x3() @ Vector((-x * 15, -y * 15, 0))
    ob['slide'] = [s.x, s.z, -s.y]

# Gear train on the front: one ring gear, four pinions, crank discs
ringgear = gear(56, 1.9, 5.5, BRASS, 40, 8, 4.2, 46)
put('gear_ring', ringgear, 'gear', (0, 0, 6.2), ex=(0, 0, 105), win=(0.12, 0.52), door=1, spin=1.0, axis='z')
pin = join('pinion', [(gear(14, 1.9, 6.5, STEEL, 4.4),), (lathe('shaft', rounded([(0, -6), (4.4, -6), (4.4, 6.5), (0, 6.5)], 0.5, 2, False), DARK, 28, closed=False),)])
for i in range(4):
    a = (i + 0.5) * TAU / 4
    d = (56 + 14) * 1.9 / 2 + 0.2
    # mesh the teeth with the ring gear
    phase = math.pi + a + math.pi / 14 + a * 56 / 14
    put(f'pinion_{i}', pin, 'gear', (d * math.cos(a), d * math.sin(a), 6.2), rot=phase, ex=(math.cos(a) * 60, math.sin(a) * 60, 80), win=(0.1 + 0.03 * i, 0.46 + 0.03 * i), door=1, spin=-4.0, axis='z')
knurl = []
for i in range(96):
    for rr, f in ((17.0, -0.25), (17.9, 0.0), (17.0, 0.25)):
        knurl.append((rr * math.cos((i + f) * TAU / 96), rr * math.sin((i + f) * TAU / 96)))
put('knurl', outline('knurl', [knurl, circle(12, 48)], 4.6, STEEL, 0.25), 'gear', (0, 0, 16.4), ex=(0, 0, 225), win=(0.06, 0.4), door=1)
put('hub', lathe('hub', rounded([(0, 2), (34, 2), (34, 8), (33, 9), (25.5, 9.4), (25.5, 8.6), (24.5, 8.6), (24.5, 9.8), (22, 12), (16, 13), (16, 20), (0, 20)], 0.5, 2, False), PLATE, 96, closed=False), 'gear', ex=(0, 0, 190), win=(0.08, 0.44), door=1)
for i in range(8):
    a = (i + 0.5) * TAU / 8
    put(f'hubscrew_{i}', head, 'gear', (29.6 * math.cos(a), 29.6 * math.sin(a), 8.8), ex=(math.cos(a) * 30, math.sin(a) * 30, 240), win=(0.05, 0.36 + 0.01 * i), door=1, turn=1.5)

# Handwheel
torus = [(44 + 3.4 * math.cos(t * TAU / 16), 3.4 * math.sin(t * TAU / 16)) for t in range(16)]
parts = [(lathe('t', torus, STEEL, 96), (0, 0, 34)), (lathe('n', rounded([(0, 19), (11, 19), (11, 38), (8.5, 41), (0, 41)], 1, 2, False), STEEL, 48, closed=False),), (lathe('k', rounded([(0, 41), (5.6, 41), (5.6, 43.4), (0, 43.4)], 0.6, 2, False), BRASS, 40, closed=False),)]
spoke = lathe('s', [(2.3, 0), (2.9, 0), (2.1, 36), (1.6, 36)], STEEL, 20)
grip = lathe('g', rounded([(0, 0), (3, 0), (3.2, 1.4), (4.2, 4), (4.4, 5.6), (3.9, 6), (3.9, 6.6), (4.5, 7), (4.5, 8.6), (4, 9), (4, 9.6), (4.5, 10), (4.4, 12.6), (3.4, 15.6), (2.2, 17), (0, 17)], 0.35, 2, False), DARK, 28, closed=False)
for i in range(5):
    a = i * TAU / 5 + TAU / 20
    parts.append((spoke, (9 * math.cos(a), 9 * math.sin(a), 33), (0, math.pi / 2, a)))
    parts.append((grip, (46 * math.cos(a), 46 * math.sin(a), 34), (0, math.pi / 2, a)))
for i in range(5):
    a = (i + 0.5) * TAU / 5 + TAU / 20
    parts.append((flat_head, (8.2 * math.cos(a) * 0.86, 8.2 * math.sin(a) * 0.86, 40.6), (0, 0, a)))
for i in range(5):
    a = i * TAU / 5 + TAU / 20
    parts.append((lathe('collar', rounded([(2.6, 0), (4.6, 0), (4.6, 4), (2.6, 4)], 0.5), DARK, 24), (37.6 * math.cos(a), 37.6 * math.sin(a), 34), (0, math.pi / 2, a)))
put('wheel', join('wheel', parts), 'wheel', ex=(0, 0, 330), win=(0, 0.34), door=1, spin=1.0, axis='z')

# Hinges
for i, y in enumerate((52, -52)):
    knuckle = lambda z0, z1, m: (lathe('p', rounded([(0, z0), (6.6, z0), (6.6, z1), (0, z1)], 0.7, 2, False), m, 36, closed=False), (-121, y, 12), (math.pi / 2, 0, 0))
    pin = (lathe('pin', rounded([(0, -16), (2.6, -16), (4, -14.6), (4, 14.6), (2.6, 16), (0, 16)], 0.5, 2, False), BRASS, 28, closed=False), (-121, y, 12), (math.pi / 2, 0, 0))
    h = join('hinge', [(box('a', (34, 19, 8), DARK, 1.6), (-103, y, 11)), (box('b', (15, 23, 3), PLATE, 0.8), (-94, y, 14.4)), knuckle(-13, -4.6, STEEL), knuckle(-3.9, 3.9, DARK), knuckle(4.6, 13, STEEL), pin]
             + [(head, (-94 + dx, y + dy, 15.6), (0, 0, dx + dy)) for dx, dy in ((0, -6.8), (0, 6.8))])
    put(f'hinge_{i}', h, 'frame', ex=(-130, 0, 60), win=(0.1, 0.55))

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
export(os.path.join(root, 'public', 'models', 'vault-door.glb'), 'WEBP', 78)

if '--render' in sys.argv:
    out = sys.argv[sys.argv.index('--render') + 1]
    remember_home()
    studio((0, 0, 0), 900, (-0.28, -1, 0.16), 82, (900, 900), os.path.join(out, 'vault_closed.png'), samples=40, world=0.12)
    explode(1)
    bpy.context.scene.camera.data.lens = 40
    bpy.context.scene.render.filepath = os.path.join(out, 'vault_exploded.png')
    bpy.ops.render.render(write_still=True)

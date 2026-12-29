"""TurtleBot from the autonomous mobile systems lab, simplified after our own photos."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

reset()
PLATE = material('plate', '#26272a', 0.05, 0.46)
BLACK = material('black', '#101113', 0.0, 0.5)
RUBBER = material('rubber', '#1a1a1b', 0.0, 0.82)
STEEL = material('steel', '#c9ccd0', 1.0, 0.24)
GOLD = material('gold', '#d6a74e', 1.0, 0.3)
BLUE = material('pcb_blue', '#14539a', 0.1, 0.36, 0.4)
GREEN = material('pcb_green', '#177a45', 0.1, 0.36, 0.4)
WHITE = material('white', '#e9e9e6', 0.0, 0.5)
RED = material('battery', '#b3202a', 0.05, 0.34, 0.5)
GLASS = material('glass', '#0a1420', 0.2, 0.06, 1.0)
ZF, WHEEL_R = 12, 33


def plate_outline():
    quarter = []
    for i in range(9):  # notch in the middle of the side
        a = math.radians(250 - 140 * i / 8)
        quarter.append((150 + 34 * math.cos(a), 34 * math.sin(a)))
    quarter.append((138, 88))
    for i in range(8):  # concave corner
        a = math.radians(262 - 74 * i / 7)
        quarter.append((144 + 44 * math.cos(a) * 1.0, 144 + 44 * math.sin(a) * 1.0))
    quarter.append((88, 138))
    pts = []
    for k in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][k]
        pts += [(c * x - s * y, s * x + c * y) for x, y in quarter]
    return pts


def inside(poly, x, y, margin):
    odd, near = False, 1e9
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            odd = not odd
        dx, dy = x2 - x1, y2 - y1
        t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
        near = min(near, math.hypot(x - x1 - t * dx, y - y1 - t * dy))
    return odd and near > margin


rim = plate_outline()
loops = [rim, circle(17, 28)]
for i in range(-10, 11):
    for j in range(-10, 11):
        x, y = i * 13, j * 13
        if math.hypot(x, y) < 27 or not inside(rim, x, y, 7.5):
            continue
        if i % 4 == 2 and j % 3 == 0:
            loops.append([(x - 4.4, y - 3.4), (x + 4.4, y - 3.4), (x + 4.4, y + 3.4), (x - 4.4, y + 3.4)])
        else:
            loops.append(circle(2.3, 8, x, y))
PM = outline('plate', loops, 3.4, PLATE)
tag(obj('plate_low', PM, (0, 0, ZF)), 'frame', (0, 0, -118), (0.15, 0.95))
tag(obj('plate_mid', PM, (0, 0, 58)), 'frame', (0, 0, 0), (0, 1))
tag(obj('plate_top', PM, (0, 0, 102)), 'frame', (0, 0, 146), (0.05, 0.85))


def standoff(h):
    return join('post', [(lathe('post', rounded([(1.4, -h / 2), (3.4, -h / 2), (3.4, h / 2), (1.4, h / 2)], 0.4), PLATE, 6),),
                         (lathe('post', rounded([(0, h / 2 + 3.4), (3, h / 2 + 3.4), (3, h / 2 + 5.4), (0, h / 2 + 5.4)], 0.5, 2, False), STEEL, 18, closed=False),)])


low, up = standoff(42), standoff(40)
for i, (x, y) in enumerate([(s * a, t * b) for s in (1, -1) for t in (1, -1) for a, b in ((112, 52), (52, 112))]):
    tag(obj(f'post_low_{i}', low, (x, y, 35)), 'frame', (0, 0, -58), (0.12, 0.92))
    tag(obj(f'post_up_{i}', up, (x, y, 80)), 'frame', (0, 0, 84), (0.08, 0.9))

# Drive: two Dynamixel servos with wheels, two casters
servo = join('servo', [
    (box('servo', (46, 28, 33), BLACK, 1.6, 3),),
    (lathe('servo', rounded([(0, 0), (9, 0), (9, 3), (0, 3)], 0.5, 2, False), STEEL, 32, closed=False), (23, 0, 0), (0, math.pi / 2, 0)),
    *[(lathe('servo', rounded([(0, 0), (1.5, 0), (1.5, 1.2), (0, 1.2)], 0.3, 1, False), STEEL, 10, closed=False), (sx * 19, sy * 11, 16.4)) for sx in (1, -1) for sy in (1, -1)],
])
tread = []
for i in range(44):
    for r, f in ((31.4, -0.5), (31.4, -0.3), (33, -0.22), (33, 0.22), (31.4, 0.3)):
        a = (i + f) * TAU / 44
        tread.append((r * math.cos(a), r * math.sin(a)))
hub = [circle(26.6, 56)] + [circle(5.4, 14, 16.5 * math.cos(k * TAU / 6), 16.5 * math.sin(k * TAU / 6)) for k in range(6)]
wheel = join('wheel', [
    (outline('wheel', [tread, circle(26, 56)], 18, RUBBER, 0.5),),
    (outline('wheel', hub, 11, PLATE, 0.6),),
    (lathe('wheel', rounded([(0, 5), (8, 5), (8, 8), (0, 8)], 0.8, 2, False), STEEL, 28, closed=False),),
])
for s, side in ((1, 'r'), (-1, 'l')):
    tag(obj(f'servo_{side}', servo, (s * 107, -62, 33), (0, 0, 0 if s > 0 else math.pi)), 'drive', (s * 66, 0, -72), (0.15, 0.95))
    tag(obj(f'wheel_{side}', wheel, (s * 151, -62, WHEEL_R), (0, s * math.pi / 2, 0)), 'drive', (s * 128, 0, -72), (0.05, 0.9), spin=1, axis='x')
    caster = join('caster', [(lathe('c', rounded([(6, 0), (11, 0), (11, 9), (6, 9)], 0.8), PLATE, 28), (0, 0, -9)), (ball('c', 7, STEEL, 24, 14), (0, 0, -5))])
    tag(obj(f'caster_{side}', caster, (s * 60, 96, ZF)), 'frame', (0, 0, -156), (0.05, 0.85))

battery = join('battery', [
    (box('b', (138, 44, 24), RED, 2.6, 3),),
    (box('b', (74, 0.4, 15), WHITE, 0), (-8, -22.1, 0)),
    (box('b', (74, 30, 0.4), WHITE, 0), (-8, 0, 12.1)),
    (box('b', (10, 16, 9), GOLD, 1), (73, 0, 3)),
])
tag(obj('battery', battery, (0, 32, ZF + 15)), 'energy', (0, -96, -74), (0.1, 0.9))


def chip(w, d, h, x, y, z=0.8, mat=BLACK, bevel=0.3):
    return (box('p', (w, d, h), mat, bevel, 1), (x, y, z + h / 2))


def header(cols, rows, x, y, step=2.54, vertical=False):
    parts = [chip(*((rows * step, cols * step, 2.4) if vertical else (cols * step, rows * step, 2.4)), x, y)]
    for i in range(cols):
        for j in range(rows):
            u, v = (i - (cols - 1) / 2) * step, (j - (rows - 1) / 2) * step
            parts.append((box('p', (0.7, 0.7, 7), GOLD, 0), (x + (v if vertical else u), y + (u if vertical else v), 4.4)))
    return parts


opencr = join('opencr', [
    (box('p', (105, 75, 1.6), BLUE, 0.4, 1),),
    chip(20, 20, 1.6, 4, -2), chip(8, 8, 1.2, -24, -10), chip(6, 9, 1.4, 30, -8), chip(6, 5, 1.6, -36, 18),
    *header(20, 2, 16, 30), *header(10, 2, -34, 30),
    *[chip(6.4, 8, 6, -44 + 9 * i, -32, 0.8, WHITE, 0.5) for i in range(7)],
    *[(lathe('p', rounded([(0, 0), (3.4, 0), (3.4, 8), (0, 8)], 0.5, 2, False), STEEL, 20, closed=False), (x, y, 0.8)) for x, y in ((-46, 4), (-38, 4), (-46, -8), (-38, -8))],
    chip(9, 14, 10.5, -49, 20, 0.8, BLACK, 0.8), chip(7.5, 5.6, 2.8, 50, 2, 0.8, STEEL),
    *[chip(3.6, 3.6, 1.8, 40, 14 - 7 * i, 0.8, STEEL) for i in range(2)],
    *[chip(1.6, 0.9, 0.7, -14 + 4 * (i % 9), 12 + 3 * (i // 9), 0.8, GOLD, 0) for i in range(18)],
    *[(lathe('p', [(1.7, 0), (3, 0), (3, 0.12), (1.7, 0.12)], GOLD, 18), (sx * 49, sy * 34, 0.82)) for sx in (1, -1) for sy in (1, -1)],
])
tag(obj('opencr', opencr, (-52, 6, 68), (0, 0, math.radians(90))), 'control', (-22, -10, 40), (0.12, 0.92))

pi = join('raspberry', [
    (box('p', (85, 56, 1.5), GREEN, 0.4, 1),),
    chip(14, 14, 1.8, -13, 4, 0.8, STEEL), chip(10, 10, 1.3, 12, 6), chip(8, 8, 1.2, 24, -14),
    *header(20, 2, -10, 24.6),
    chip(17, 13.2, 15.6, 34.6, 18.6, 0.8, STEEL, 0.6), chip(17, 13.2, 15.6, 34.6, 1, 0.8, STEEL, 0.6), chip(21, 16, 13.4, 32.8, -18, 0.8, STEEL, 0.6),
    *[(box('p', (0.6, 11, 4.4), BLACK, 0), (43.2, y, z)) for y in (18.6, 1) for z in (5.6, 12)],
    (box('p', (0.6, 11.4, 8), BLACK, 0), (43.4, -18, 7)),
    chip(14.6, 11.4, 6.4, -10, -23, 0.8, STEEL, 0.5), chip(7.6, 5.6, 2.8, -32, -25.4, 0.8, STEEL), chip(7, 12, 6, 11, -21, 0.8, BLACK, 0.5),
    chip(2.6, 21, 5, -38, 0, 0.8, WHITE, 0.4), chip(2.6, 21, 5, 2, -10, 0.8, WHITE, 0.4),
    *[chip(1.6, 0.9, 0.7, -28 + 3.4 * (i % 6), -8 - 3 * (i // 6), 0.8, GOLD, 0) for i in range(12)],
])
tag(obj('raspberry', pi, (54, 6, 68), (0, 0, math.radians(90))), 'compute', (22, -10, 48), (0.1, 0.9))
peg = lathe('peg', [(1.2, -4), (2.6, -4), (2.6, 4), (1.2, 4)], STEEL, 6)
for i, (x, y) in enumerate([(-84, 54), (-20, 54), (-84, -42), (-20, -42), (30, 30), (78, 30), (30, -30), (78, -30)]):
    tag(obj(f'peg_{i}', peg, (x, y, 63.6)), 'frame', (0, -6, 14), (0.12, 0.92))

# Sensors: camera at the front, rotating LiDAR on top
camera = join('camera', [
    (box('c', (90, 22, 24), BLACK, 6, 4),),
    (box('c', (80, 1.2, 15), GLASS, 0.5), (0, -11, 0)),
    *[(lathe('c', rounded([(0, 0), (4.6, 0), (4.6, 1.6), (3, 1.6), (0, 1)], 0.3, 1, False), GLASS if k % 2 else BLACK, 28, closed=False), (x, -11.4, 0), (math.pi / 2, 0, 0)) for k, x in enumerate((-30, -12, 8, 28))],
    (box('c', (14, 12, 10), STEEL, 1), (0, 0, -16)),
])
tag(obj('camera', camera, (0, -118, 124)), 'sensor', (0, -80, 120), (0, 0.8))

lidar_base = join('lidar_base', [
    (outline('l', [[(-38, -34), (38, -34), (38, 24), (22, 52), (-22, 52), (-38, 24)]], 10, BLACK, 1),),
    (lathe('l', rounded([(0, 0), (9.6, 0), (9.6, 8), (0, 8)], 0.8, 2, False), STEEL, 32, closed=False), (0, 40, 5)),
    *[(lathe('l', [(1.4, -9), (3, -9), (3, 0), (1.4, 0)], STEEL, 6), (x, y, -5)) for x, y in ((-30, -26), (30, -26), (-18, 44), (18, 44))],
])
tag(obj('lidar_base', lidar_base, (0, 6, 118)), 'sensor', (0, 0, 196), (0, 0.8))
head = join('lidar_head', [
    (lathe('l', rounded([(0, 0), (34, 0), (34, 6), (32, 7), (32, 17), (34, 18), (34, 24), (0, 24)], 1, 3, False), BLACK, 72, closed=False),),
    (box('l', (20, 3, 8.6), GLASS, 1), (-11, -31.6, 12)), (box('l', (13, 3, 8.6), GLASS, 1), (14, -30.2, 12), (0, 0, 0.42)),
    (box('l', (22, 14, 0.5), WHITE, 0), (4, 6, 24.2), (0, 0, 0.5)),
    *[(lathe('l', [(0, 0), (1.6, 0), (1.6, 0.6), (0, 0.6)], STEEL, 10, closed=False), (26 * math.cos(k * TAU / 3), 26 * math.sin(k * TAU / 3), 24)) for k in range(3)],
])
tag(obj('lidar_head', head, (0, 6, 124.5)), 'sensor', (0, 0, 238), (0, 0.75), spin=2.4)

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
export(os.path.join(root, 'public', 'models', 'robot.glb'))

if '--render' in sys.argv:
    out = sys.argv[sys.argv.index('--render') + 1]
    remember_home()
    studio((0, 0, 62), 950, (0.62, -1, 0.62), 72, (1500, 1200), os.path.join(out, 'robot_closed.png'))
    explode(1)
    for ob in [o for o in bpy.data.objects if o.type in ('LIGHT', 'CAMERA')]:
        bpy.data.objects.remove(ob)
    studio((0, -20, 88), 1560, (0.62, -1, 0.5), 72, (1200, 1400), os.path.join(out, 'robot_exploded.png'))

"""Four-spindle drill head, main dimensions from our assembly drawing (section A-A, 233.5 mm overall)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

reset()
CAST = material('cast', '#83817d', 0.75, 0.42)
STEEL = material('steel', '#c3c6ca', 1.0, 0.2)
GEAR = material('gear', '#d0a35c', 1.0, 0.3)
RACE = material('race', '#dfe3e8', 1.0, 0.13)
BALLS = material('ball', '#f2f4f6', 1.0, 0.05)
CAGE = material('cage', '#a5773a', 0.9, 0.38)
SEAL = material('seal', '#151516', 0.0, 0.62)
SCREW = material('screw', '#2b2b2d', 0.9, 0.34)
DARK = material('socket', '#080808', 0.2, 0.7)
HATCH = material('hatch', '#d9b27d', 0.0, 0.9)

SPINDLES = [(40, 0), (0, 40), (-40, 0), (0, -40)]
TOOTH = TAU / 32


def split(name, profile, ex, win, r=1.0, bores=()):
    """Housing part as two halves plus a hatched cut face."""
    front, back, cut = halves(name, rounded(profile, r), [(b, x, y) for b in bores for x, y in SPINDLES], CAST, HATCH)
    tag(obj(name + '_back', back), 'housing', ex, win)
    tag(obj(name + '_front', front), 'housing', ex, win, front=1)
    tag(obj(name + '_cut', cut), 'housing', ex, win)


arc = [(105 - 20 * math.sin(math.pi * i / 16) ** 1.5, 34 - 68 * i / 16) for i in range(17)]
split('housing', [(66, -60), (101, -60), (105, -56)] + arc[::-1] + [(105, 56), (101, 60), (66, 60)], (0, 70, 0), (0.15, 0.9), 1.2)
# Bores for bearings, shaft nuts and seals of the spindles
top_bore = [(0, 10), (14, 10), (14, 25), (10.5, 25), (10.5, 37), (8, 41), (0, 41)]
low_bore = [(0, -70), (6.5, -70), (6.5, -58), (14, -58), (14, -38), (17.5, -38), (17.5, -15), (0, -15)]
split('lid_top', [(20, 13), (65, 13), (65, 50), (94, 50), (94, 61), (17, 61), (17, 44), (20, 35)], (0, 0, 104), (0.1, 0.8), 1.0, [top_bore])
split('lid_bottom', [(0, -61), (94, -61), (94, -50), (65, -50), (65, -20), (15, -20), (15, -37), (0, -37)], (0, 0, -92), (0.1, 0.8), 1.0, [low_bore])
split('cover', [(12, 61), (45, 61), (45, 64.5), (12, 64.5)], (0, 0, 150), (0.05, 0.7), 0.6)

# Screws on the pitch circles of the drawing
m6 = cap_screw('m6', 6, 26, SCREW, DARK)
m4 = cap_screw('m4', 4, 9, SCREW, DARK)
for i in range(8):
    a = (i + 0.5) / 8 * TAU
    x, y = 80 * math.cos(a), 80 * math.sin(a)
    tag(obj(f'screw_top_{i}', m6, (x, y, 57)), 'housing', (x * 0.12, y * 0.12, 168), (0.0, 0.62), front=1 if y < 0 else 0)
    tag(obj(f'screw_low_{i}', m6, (x, y, -57), (math.pi, 0, 0)), 'housing', (x * 0.12, y * 0.12, -150), (0.0, 0.62), front=1 if y < 0 else 0)
for i in range(4):
    a = (i + 0.5) / 4 * TAU
    x, y = 32 * math.cos(a), 32 * math.sin(a)
    tag(obj(f'screw_cover_{i}', m4, (x, y, 63.2)), 'housing', (x * 0.3, y * 0.3, 196), (0.0, 0.6), front=1 if y < 0 else 0)


def gear_mesh(teeth=32, pitch=20.0, width=22.0, bore=10.0):
    m = 2 * pitch / teeth
    tip, root = pitch + m, pitch - 1.25 * m
    pts = []
    for i in range(teeth):
        for r, f in ((root, -0.32), (root + 0.35 * m, -0.285), (pitch, -0.235), (pitch + 0.55 * m, -0.175), (tip, -0.11),
                     (tip, 0.11), (pitch + 0.55 * m, 0.175), (pitch, 0.235), (root + 0.35 * m, 0.285), (root, 0.32)):
            a = (i + f) * TAU / teeth
            pts.append((r * math.cos(a), r * math.sin(a)))
    body = outline('gear', [pts, circle(bore, 48)], width, GEAR, 0.35)
    collar = [lathe('gear', rounded([(bore, s * (width / 2 - 0.1)), (13.6, s * (width / 2 - 0.1)), (13.6, s * (width / 2 + 0.9)), (bore, s * (width / 2 + 0.9))], 0.3), GEAR, 48) for s in (1, -1)]
    key = box('key', (4.6, 4, 16), STEEL, 0.5)
    return join('gear', [(body,), (collar[0],), (collar[1],), (key, (10.3, 0, 0))])


def bearing_mesh(name, inner, outer, width, rows=1):
    h, mid, race = width / 2, (inner + outer) / 2, (outer - inner) * 0.24
    n = max(1, rows)
    br = min((outer - inner) * 0.27, width / n * 0.4)
    count = int(TAU * mid / (br * 2.45))
    parts = [(lathe(name, rounded([(outer - race, -h), (outer, -h), (outer, h), (outer - race, h)], 0.6), RACE, 56),),
             (lathe(name, rounded([(inner, -h), (inner + race, -h), (inner + race, h), (inner, h)], 0.6), RACE, 56),)]
    sphere = ball(name, br, BALLS, 14, 8)
    for r in range(n):
        z = 0 if n == 1 else (r - 0.5) * width / 2
        parts.append((lathe(name, [(mid - br * 0.35, z - br * 0.3), (mid + br * 0.35, z - br * 0.3), (mid + br * 0.35, z + br * 0.3), (mid - br * 0.35, z + br * 0.3)], CAGE, 40),))
        for i in range(count):
            a = (i + 0.5 * r) / count * TAU
            parts.append((sphere, (mid * math.cos(a), mid * math.sin(a), z)))
    return join(name, parts)


def lock_nut(name, inner, outer, width):
    """Slotted shaft nut that clamps the bearing."""
    pts = []
    for i in range(4):
        base = i * TAU / 4
        for r, f in ((outer, -0.42), (outer, -0.22), (outer, -0.08), (outer * 0.86, -0.08), (outer * 0.86, 0.08), (outer, 0.08), (outer, 0.22), (outer, 0.42)):
            a = base + f * TAU / 4
            pts.append((r * math.cos(a), r * math.sin(a)))
    return outline(name, [pts, circle(inner, 36)], width, SCREW, 0.3)


def ring_mesh(name, inner, outer, h, mat):
    return lathe(name, rounded([(inner, -h / 2), (outer, -h / 2), (outer, h / 2), (inner, h / 2)], 0.4), mat, 48)


GM = gear_mesh()

# Drive shaft with Morse taper
drive = rounded([(0, -32), (7.5, -32), (7.5, -18), (10, -18), (10, 40), (9, 40), (9, 67), (7.8, 67), (9, 70), (7.5, 131), (0, 132)], 0.7, 2, False)
tag(obj('drive_shaft', lathe('drive', drive, STEEL, 64, closed=False)), 'shaft', (0, 0, 62), (0.3, 1), spin=1)
tag(obj('drive_gear', GM, (0, 0, -4)), 'gear', (0, 0, 0), (0.3, 1), spin=1)
tag(obj('drive_bearing_top', bearing_mesh('b_drive', 10, 20, 16, 2), (0, 0, 27)), 'bearing', (0, 0, 34), (0.25, 0.95))
tag(obj('drive_nut', lock_nut('nut_l', 9, 15, 6), (0, 0, 41)), 'bearing', (0, 0, 52), (0.2, 0.9), spin=1)
tag(obj('drive_seal', ring_mesh('seal_l', 9, 17, 7, SEAL), (0, 0, 54)), 'bearing', (0, 0, 72), (0.18, 0.85))
tag(obj('drive_bearing_low', bearing_mesh('b_low', 7.5, 15, 7), (0, 0, -25)), 'bearing', (0, 0, -16), (0.3, 1))

spindle = rounded([(0, -103), (3.6, -103), (5, -101), (5, -60), (7.5, -60), (7.5, -46), (8.75, -46), (8.75, -18), (10, -18), (10, 10), (7, 10), (7, 32), (0, 32)], 0.6, 2, False)
SM = lathe('spindle', spindle, STEEL, 48, closed=False)
B1, B2 = bearing_mesh('b_sp_top', 7, 14, 7), bearing_mesh('b_sp_low', 8.75, 17.5, 14, 2)
N1, S1 = lock_nut('nut_s', 7.6, 13, 5), ring_mesh('seal_s', 5, 14, 7, SEAL)
for i, (x, y) in enumerate(SPINDLES):
    out = (x * 0.62, y * 0.62)
    w = (0.22 + 0.04 * i, 0.9 + 0.03 * i)
    tag(obj(f'spindle_{i}', SM, (x, y, 0)), 'shaft', (*out, -52), w, spin=-1)
    g = obj(f'spindle_gear_{i}', GM, (x, y, -4), (0, 0, TOOTH / 2))
    tag(g, 'gear', (*out, 0), w, spin=-1)
    tag(obj(f'spindle_bearing_top_{i}', B1, (x, y, 21)), 'bearing', (*out, 26), w)
    tag(obj(f'spindle_bearing_low_{i}', B2, (x, y, -31)), 'bearing', (*out, -16), w)
    tag(obj(f'spindle_nut_{i}', N1, (x, y, -43)), 'bearing', (*out, -27), w, spin=-1)
    tag(obj(f'spindle_seal_{i}', S1, (x, y, -54.5)), 'bearing', (*out, -40), w)

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
export(os.path.join(root, 'public', 'models', 'drill-head.glb'))

if '--render' in sys.argv:
    out = sys.argv[sys.argv.index('--render') + 1]
    # Hatching for the still image
    nt = HATCH.node_tree
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.bands_direction = 'DIAGONAL'
    wave.inputs['Scale'].default_value = 0.045
    coord = nt.nodes.new('ShaderNodeTexCoord')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.12, 0.2
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (0.62, 0.42, 0.2, 1), (0.05, 0.045, 0.04, 1)
    nt.links.new(coord.outputs['Object'], wave.inputs['Vector'])
    nt.links.new(wave.outputs['Color'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    for ob in list(bpy.data.objects):
        if ob.get('front') and not ob.name.startswith('screw'):
            ob.hide_render = True
    remember_home()
    explode(1)
    studio((0, 20, 14), 1150, (0.42, -1, 0.34), 78, (1200, 1500), os.path.join(out, 'drill_exploded.png'))

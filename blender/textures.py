"""Seamless surface textures, computed with numpy so that no third-party images are needed.
Every function returns (colour or None, normal, orm) as Blender images. ORM: green roughness, blue metal."""
import bpy
import numpy as np

rng = np.random.default_rng(7)


def noise(n, fx, fy=None, octaves=4, seed=None):
    """Seamless noise with fx by fy cells, values about 0..1."""
    r = rng if seed is None else np.random.default_rng(seed)
    fy = fy or fx
    out, amp, total = np.zeros((n, n)), 1.0, 0.0
    for _ in range(octaves):
        if max(fx, fy) > n:
            break
        g = r.random((fy, fx))
        y, x = np.arange(n) * fy / n, np.arange(n) * fx / n
        y0, x0 = y.astype(int), x.astype(int)
        ty, tx = y - y0, x - x0
        ty, tx = (ty * ty * (3 - 2 * ty))[:, None], (tx * tx * (3 - 2 * tx))[None, :]
        y1, x1 = (y0 + 1) % fy, (x0 + 1) % fx
        a = g[y0][:, x0] * (1 - tx) + g[y0][:, x1] * tx
        b = g[y1][:, x0] * (1 - tx) + g[y1][:, x1] * tx
        out += amp * (a * (1 - ty) + b * ty)
        total += amp
        amp *= 0.5
        fx, fy = fx * 2, fy * 2
    return out / total


def image(name, rgb, colour=True):
    n = rgb.shape[0]
    img = bpy.data.images.new(name, n, n, alpha=False)
    img.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
    px = np.ones((n, n, 4), dtype=np.float32)
    px[..., :3] = np.clip(rgb, 0, 1)
    img.pixels.foreach_set(px.ravel())
    img.pack()
    return img


def normal(name, h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    l = np.sqrt(dx * dx + dy * dy + 1)
    return image(name, np.stack([-dx / l, -dy / l, 1 / l], -1) * 0.5 + 0.5, False)


def orm(name, rough, metal=0.0):
    return image(name, np.stack([np.ones_like(rough), rough, np.full_like(rough, metal)], -1), False)


def rgb(hexa):
    return np.array([int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def tint(a, b, t):
    return rgb(a) * (1 - t[..., None]) + rgb(b) * t[..., None]


def brick(name, colours, mortar, n=1024, cols=10, rows=32):
    y, x = np.mgrid[0:n, 0:n] / n
    row = np.floor(y * rows).astype(int)
    u = x * cols + (row % 2) * 0.5
    col = np.floor(u).astype(int) % cols
    fu, fv = u % 1, (y * rows) % 1
    wob = (noise(n, 64) - 0.5) * 0.05
    edge = np.minimum(np.minimum(fu, 1 - fu) * (rows / cols), np.minimum(fv, 1 - fv)) + wob
    body = np.clip((edge - 0.07) / 0.08, 0, 1)
    pick, shade = rng.random((rows, cols))[row, col], rng.random((rows, cols))[row, col]
    c = np.array([rgb(k) for k in colours])[(pick * len(colours)).astype(int)]
    c = c * (0.86 + 0.26 * shade[..., None]) * (0.86 + 0.28 * noise(n, 40)[..., None])
    m = rgb(mortar) * (0.85 + 0.3 * noise(n, 90)[..., None])
    c = c * body[..., None] + m * (1 - body[..., None])
    c *= (0.8 + 0.36 * noise(n, 3, 2, 3))[..., None]        # weathering over the whole wall
    h = body * 0.8 + noise(n, 128, octaves=2) * 0.25
    return image(name, c), normal(name + '_n', h, 2.4), orm(name + '_o', 0.8 + 0.16 * noise(n, 60))


def plates(name, a, b, joint, nx, ny, n=512, gap=0.02, stain=0.4, grain=0.2, bump=1.2):
    """Slabs, roofing sheets or concrete with joints and stains."""
    y, x = np.mgrid[0:n, 0:n] / n
    fx, fy = (x * nx) % 1, (y * ny) % 1
    d = np.minimum(np.minimum(fx, 1 - fx) / nx, np.minimum(fy, 1 - fy) / ny)
    body = np.clip((d - gap / nx / 2) / (gap / nx / 2), 0, 1) if gap else np.ones_like(d)
    tone = rng.random((ny, nx))[(y * ny).astype(int), (x * nx).astype(int)]
    t = np.clip(stain * (noise(n, 4) - 0.5) * 2.4 + 0.35 * tone + 0.3, 0, 1)
    c = tint(a, b, t) * (1 - grain / 2 + grain * noise(n, 170, octaves=1))[..., None]
    c = c * body[..., None] + rgb(joint) * (1 - body[..., None])
    return image(name, c), normal(name + '_n', body * 0.7 + 0.35 * noise(n, 128, octaves=2), bump), orm(name + '_o', 0.78 + 0.2 * noise(n, 24))


def grass(name, n=512):
    t = noise(n, 6)
    fine = noise(n, 128, 256, 1) * 0.6 + noise(n, 256, 128, 1) * 0.4
    c = tint('#4d5f2f', '#8b9656', np.clip((t - 0.3) * 1.8, 0, 1)) * (0.62 + 0.75 * fine)[..., None]
    return image(name, c), normal(name + '_n', fine, 2.2), orm(name + '_o', np.full((n, n), 0.95))


def turned(name, base, spread, n=512, metal=1.0, marks=1.0, scratches=26):
    """Machined metal: fine grooves along u, a few scratches and dull fingerprints."""
    groove = noise(n, 2, 256, 1) * 0.6 + noise(n, 6, 512, 1) * 0.4
    dull = noise(n, 5, octaves=5)
    rough = base + spread * (groove - 0.5) + 0.3 * np.clip(dull - 0.56, 0, 1)
    h = groove * 0.16 * marks
    yy, xx = np.mgrid[0:n, 0:n]
    for _ in range(scratches):
        cx, cy, ang, half = rng.random() * n, rng.random() * n, rng.random() * np.pi, 6 + rng.random() ** 2 * 90
        dx, dy = (xx - cx + n / 2) % n - n / 2, (yy - cy + n / 2) % n - n / 2
        along, across = dx * np.cos(ang) + dy * np.sin(ang), -dx * np.sin(ang) + dy * np.cos(ang)
        s = np.exp(-(across / 0.65) ** 2) * np.clip(1 - np.abs(along) / half, 0, 1)
        h -= s * 0.3
        rough += s * 0.14
    return None, normal(name + '_n', h, 1.5), orm(name + '_o', np.clip(rough, 0.08, 1), metal)


def cast(name, base, n=512, metal=0.9, bump=2.2):
    """Cast and painted steel with an orange-peel surface, pits and worn spots."""
    peel = noise(n, 48, octaves=3)
    pits = np.clip(noise(n, 90, octaves=2) - 0.72, 0, 1) * 3
    wear = np.clip(noise(n, 7, octaves=5) - 0.55, 0, 1)
    return None, normal(name + '_n', peel * 0.55 - pits, bump), orm(name + '_o', np.clip(base + 0.22 * (peel - 0.5) - wear * 0.7, 0.12, 1), metal)


def dress(mat, maps, strength=1.0):
    """Connects the maps with the material so that the glTF exporter recognises them."""
    colour, nor, o = maps
    nt = mat.node_tree
    b = nt.nodes['Principled BSDF']

    def tex(img):
        node = nt.nodes.new('ShaderNodeTexImage')
        node.image = img
        return node
    if colour:
        nt.links.new(tex(colour).outputs[0], b.inputs['Base Color'])
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nm.inputs['Strength'].default_value = strength
    nt.links.new(tex(nor).outputs[0], nm.inputs['Color'])
    nt.links.new(nm.outputs[0], b.inputs['Normal'])
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(tex(o).outputs[0], sep.inputs[0])
    nt.links.new(sep.outputs[1], b.inputs['Roughness'])
    nt.links.new(sep.outputs[2], b.inputs['Metallic'])
    return mat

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


def concrete(name, a, b, n=1024, nx=3, ny=2):
    """Cast concrete: panels with fine joints and tie holes, pores, clouds of cement and streaks of rain."""
    y, x = np.mgrid[0:n, 0:n] / n
    fx, fy = (x * nx) % 1, (y * ny) % 1
    joint = np.clip(1 - np.minimum(np.minimum(fx, 1 - fx) / nx, np.minimum(fy, 1 - fy) / ny) * n / 2.2, 0, 1)
    tone = rng.random((ny, nx))[(y * ny).astype(int), (x * nx).astype(int)]
    cloud, grain = noise(n, 5, octaves=6), noise(n, 256, octaves=2)
    streak = np.clip(noise(n, 70, 2, 3) - 0.5, 0, 1) * 2
    pores = np.clip(noise(n, 150, octaves=2, seed=5) - 0.74, 0, 1) * 5
    holes = np.zeros((n, n))
    for hx in (0.2, 0.8):
        for hy in (0.25, 0.75):
            holes = np.maximum(holes, np.clip(2.2 - np.hypot((fx - hx) / nx, (fy - hy) / ny) * n / 2.6, 0, 1))
    c = tint(a, b, np.clip(0.15 + (cloud - 0.5) * 1.9 + 0.3 * tone + 0.35, 0, 1)) * (0.88 + 0.24 * grain)[..., None]
    c = c * (1 - 0.14 * streak - 0.45 * pores - 0.35 * joint - 0.5 * holes)[..., None]
    h = grain * 0.35 - pores * 0.7 - joint * 0.8 - holes
    return image(name, c), normal(name + '_n', h, 1.6), orm(name + '_o', np.clip(0.8 + 0.16 * cloud - 0.1 * streak, 0, 1))


def picture(name, rgba):
    """Colour image with transparency, may be wider than high."""
    h, w = rgba.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=True)
    img.pixels.foreach_set(np.clip(rgba, 0, 1).astype(np.float32).ravel())
    img.pack()
    return img


def twig(name, dark, light, seed, n=512, count=230, bloom=None):
    """A bunch of single leaves with stalk and midrib on a transparent ground."""
    r = np.random.default_rng(seed)
    out = np.zeros((n, n, 4))
    out[..., :3] = rgb(dark) * 0.8                       # what shows at the edges in small mipmaps
    yy, xx = np.mgrid[0:n, 0:n] / n - 0.5
    for k in range(count):
        depth = k / count                               # the later, the further in front and the brighter
        ang, rad = r.random() * 2 * np.pi, 0.4 * np.sqrt(r.random()) * (1 - 0.12 * r.random())
        cx, cy = np.cos(ang) * rad, np.sin(ang) * rad
        turn = ang + r.normal(0, 0.8)
        long, thin = r.uniform(0.045, 0.075), r.uniform(0.42, 0.6)
        u = ((xx - cx) * np.cos(turn) + (yy - cy) * np.sin(turn)) / long
        v = (-(xx - cx) * np.sin(turn) + (yy - cy) * np.cos(turn)) / long
        width = thin * np.clip(1 - u * u, 0, 1) * (1 - 0.25 * u)
        mask = (np.abs(u) < 1) & (np.abs(v) < width)
        tone = rgb(dark) * (1 - depth) + rgb(light) * depth
        tone = tone * r.uniform(0.75, 1.2) * np.array([r.uniform(0.9, 1.18), 1, r.uniform(0.75, 1.05)])
        if bloom and depth > 0.5 and k % 3 == 0:         # five petals instead of a leaf
            q = np.hypot(u, v)
            mask = q < 0.36 + 0.14 * np.cos(np.arctan2(v, u) * 5)
            tone = rgb(bloom) * r.uniform(0.85, 1.05)
        shade = 1 + 0.22 * np.sign(v) * r.choice([-1, 1]) - 0.3 * (np.abs(v) < 0.05)
        out[mask, :3] = (tone * shade[..., None])[mask]
        out[mask, 3] = 1
    return picture(name, out)


def rooms(name, n=1024, cells=4):
    """Sixteen looks behind a window: dark rooms, ceiling lights, blinds, curtains, plants on the sill."""
    r = np.random.default_rng(12)
    out = np.ones((n, n, 4))
    m = n // cells
    y, x = np.mgrid[0:m, 0:m] / m                         # y runs upwards
    for k in range(cells * cells):
        wall = rgb(('#2b3036', '#34332f', '#262c30', '#3b3833')[k % 4]) * r.uniform(0.55, 1)
        c = np.ones((m, m, 3)) * wall * (0.55 + 0.6 * y)[..., None]
        c[y > 0.8] = wall * 1.7                           # ceiling
        for lx in (0.22, 0.62):
            if k % 3 != 1:
                c[(np.abs(y - 0.87 - 0.05 * (x - lx)) < 0.018) & (x > lx) & (x < lx + 0.22)] = rgb('#fff0d2') * (1 if k % 5 == 0 else 0.5)
        for _ in range(4):                                # shelves, screens, backs of chairs
            bx, bw, bh = r.random(), r.uniform(0.08, 0.26), r.uniform(0.12, 0.42)
            c[(np.abs(x - bx) < bw / 2) & (y < bh)] = wall * r.uniform(0.25, 1.5)
        if k % 4 == 1:                                    # blind with slats
            low = r.uniform(0.25, 0.7)
            slats = rgb('#c4beb2') * (0.7 + 0.3 * ((y * 26) % 1))[..., None]
            c = np.where((y > low)[..., None], slats, c)
        if k % 4 == 2:                                    # curtains
            side = r.uniform(0.14, 0.3)
            folds = rgb('#b9b1a2') * (0.62 + 0.3 * np.sin(x * 95) ** 2)[..., None]
            c = np.where(((x < side) | (x > 1 - side * 0.8))[..., None], folds, c)
        if k % 5 == 3:                                    # plant
            leaf = (np.hypot((x - 0.68) / 0.15, (y - 0.2) / 0.17) + 0.45 * np.sin(np.arctan2(y - 0.2, x - 0.68) * 9)) < 0.9
            c[leaf] = rgb('#3f5a34')
        j, i = divmod(k, cells)
        out[j * m:(j + 1) * m, i * m:(i + 1) * m, :3] = c
    return picture(name, out)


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

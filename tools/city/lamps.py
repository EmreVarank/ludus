"""Lift the street lamps out of the night painting and put their flames out.

The day painting has no lamps, so the morning and afternoon need them as an overlay.
Run `python tools/city/lamps.py` (Pillow, NumPy), then renew the pictures with index.html.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parents[2]
size = (1586, 992)
night = np.asarray(Image.open(root / 'src/art/night.webp').convert('RGB').resize(size, 3), float)
day = np.asarray(Image.open(root / 'src/art/town.webp').convert('RGB'), float)
fine = 4  # Shapes are drawn larger, then reduced for soft edges.

# centre x, finial top, eaves, bottom of the glass, foot, half width of the eaves and of the
# foot, last visible row (something stands in front below it), length of the shadow
lamps = [
    (493, 427, 450, 476, 558, 17, 14, 999, 52),
    (617.5, 349, 368, 391, 472, 14.5, 12, 999, 40),
    (986.4, 350, 369.5, 393, 474, 14.5, 12, 470, 0),
    (1066.4, 415, 432, 455, 526, 14, 12, 999, 40),
    (1043.6, 541, 563, 589, 655, 16.5, 14.5, 999, 40),
    (679, 606, 634, 667, 788, 20.5, 22, 698, 0),
    (880.4, 714, 739, 777, 906, 23.5, 20, 999, 0),
    (539, 306, 322, 341, 394, 11, 9, 367, 0),
    (1077.8, 311, 326, 346, 398, 11, 9, 392, 0),
]

# The armourer's stall hides one lamp. Its foot shows on both sides of the corner post.
gaps = [
    [(672.5, 725), (680, 737), (680, 790), (672.5, 790)],
    [(692.4, 700), (710, 700), (710, 790), (692.4, 790)],
]


def outline(cx, top, eaves, low, foot, wide, base, *_):
    """Right-hand silhouette from the finial to the foot, mirrored for the left."""
    head, pole = eaves - top, foot - low
    side = [
        (0, top), (wide * 0.13, top + head * 0.1), (wide * 0.12, top + head * 0.2),
        (wide * 0.27, top + head * 0.34), (wide * 0.2, top + head * 0.52), (wide * 0.3, top + head * 0.58),
        (wide, eaves - 1), (wide, eaves + 1.5), (wide * 0.8, eaves + 3), (wide * 0.68, low - 3),
        (wide * 0.76, low - 1), (wide * 0.72, low + 1.5), (wide * 0.34, low + pole * 0.08),
        (wide * 0.36, low + pole * 0.13), (wide * 0.25, low + pole * 0.15), (wide * 0.25, low + pole * 0.6),
        (wide * 0.35, low + pole * 0.63), (wide * 0.42, low + pole * 0.7), (base * 0.8, low + pole * 0.88),
        (base, low + pole * 0.92), (base, foot - 1), (base * 0.8, foot),
    ]
    return [(cx + x, y) for x, y in side] + [(cx - x, y) for x, y in reversed(side)]


def cover(points, soft=0):
    sheet = Image.new('L', (size[0] * fine, size[1] * fine))
    ImageDraw.Draw(sheet).polygon([(x * fine, y * fine) for x, y in points], fill=255)
    sheet = sheet.resize(size, Image.BOX)
    return np.asarray(sheet.filter(ImageFilter.GaussianBlur(soft)) if soft else sheet, float) / 255


def ramp(level, stops):
    keys = [s[0] for s in stops]
    return np.stack([np.interp(level, keys, [s[1][i] for s in stops]) for i in range(3)], -1)


bronze = [(0, (26, 15, 13)), (40, (62, 40, 30)), (95, (134, 92, 58)), (165, (206, 156, 98)), (255, (255, 234, 188))]
light = night @ (0.3, 0.59, 0.11)
rows, columns = np.mgrid[0 : size[1], 0 : size[0]] + 0.5
colour, alpha = np.zeros((size[1], size[0], 3)), np.zeros((size[1], size[0]))

for lamp in lamps:
    cx, top, eaves, low, foot, wide, base, last, reach = lamp
    if reach:
        # The painted shadows of the square run to the right and slightly down.
        tip, drop = cx + reach, foot - 3 + reach * 0.3
        shade = cover([(cx, foot - 5), (tip, drop - 4), (tip + 7, drop), (tip, drop + 3), (cx - 3, foot)], 1)
        body = np.maximum(shade, cover([(cx - base, foot - 3), (cx + base + 4, foot - 2), (cx + base, foot + 2), (cx - base, foot + 1)], 1))
        alpha = np.maximum(alpha, body * 0.5)
        colour[body > 0] = (70, 48, 78)
    seen = np.clip(last - rows + 0.5, 0, 1)
    if foot == 788:
        for gap in gaps:
            seen = np.maximum(seen, cover(gap))
    shape = cover(outline(*lamp)) * seen
    if last < 999:
        # Sunlit leaves in the day painting stay in front of the post.
        leaf = (day[..., 1] > day[..., 2] + 45) & (day[..., 1] > day[..., 0] - 12) & (rows > last - 7)
        leaf |= (day[..., 1] > day[..., 0] + 14) & (day[..., 1] > day[..., 2] + 14) & (rows > 720)
        shape = shape * ~leaf
    skin = ramp(np.clip(light * 1.25, 0, 255), bronze)
    # Unlit glass: cool, a little dusty, with the sky in its upper left panes.
    top_y, end = eaves + 3.5, low - 2.5
    pane = cover([(cx - wide * 0.76, top_y), (cx + wide * 0.76, top_y), (cx + wide * 0.64, end), (cx - wide * 0.64, end)])
    u, v = (columns - cx) / wide, (rows - top_y) / (end - top_y)
    sky = np.clip(1.15 - 0.55 * v - 0.55 * (u + 0.5), 0, 1)
    glass = np.array((92, 106, 110)) + sky[..., None] * np.array((92, 92, 84))
    glint = np.exp(-(((u + 0.36 + 0.22 * (v - 0.5)) / 0.07) ** 2)) * np.clip(1.1 - v, 0, 1)
    glass += glint[..., None] * 58
    # The frame crosses the glass at the corners of the eight-sided lantern.
    narrow = 0.76 - 0.12 * np.clip(v, 0, 1)
    bars = np.zeros_like(u)
    for at in (-0.93, -0.42, 0.42, 0.93):
        bars = np.maximum(bars, np.clip(1.35 - np.abs(u - at * narrow) * wide / 1.0, 0, 1))
    glass = glass * (1 - bars[..., None]) + np.array((62, 41, 31)) * bars[..., None]
    # A burnt wick, so the lantern reads as put out and not as empty.
    wick = np.clip(1.4 - np.abs(u) * wide / 1.1, 0, 1) * np.clip((v - 0.62) * 9, 0, 1)
    glass = glass * (1 - wick[..., None] * 0.75) + np.array((52, 40, 36)) * wick[..., None] * 0.75
    skin = skin * (1 - pane[..., None]) + glass * pane[..., None]
    mixed = shape + alpha * (1 - shape)
    weight = np.divide(shape, mixed, out=np.zeros_like(shape), where=mixed > 0)[..., None]
    colour = np.where(shape[..., None] > 0, skin * weight + colour * (1 - weight), colour)
    alpha = mixed

out = np.dstack([np.clip(colour, 0, 255), alpha * 255]).round().astype('uint8')
target = root / 'tools/city/lamps.webp'
Image.fromarray(out).save(target, lossless=True, quality=100)
print(target.name, target.stat().st_size, 'bayt')

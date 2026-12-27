"""Arenanın ikindi ve gece çizimlerini gündüz çiziminden üretir.

    python tools/arena/hours.py

Yalnızca renk ve ışık değişir. Hiçbir nesne eklenmez veya silinmez, bu yüzden katmanlar üst üste oturur.
Işık, oyunun çizdiği iki meşalenin yerinden gelir (`src/arena/terraces.ts`).
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parents[2] / 'src' / 'art'
BRAZIERS = (0.118, 0.882)


def blur(mask, radius):
    return np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(radius))) / 255


def sky_mask(rgb):
    """Mavi gökyüzü ve ona değen beyaz bulutlar. Taş ve kumaş sıcak renkli olduğu için dışarıda kalır."""
    h, w, _ = rgb.shape
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    y = np.arange(h)[:, None] / h
    blue = (b > r + 0.1) & (b > 0.42) & (y < 0.29)
    cloud = (rgb.min(-1) > 0.66) & (b >= r - 0.035) & (y < 0.2)
    near = blur(blue.astype(float), 14) > 0.04
    return blur((blue | (cloud & near)).astype(float), 0.8)


def lift(x, low, high):
    return np.clip((x - low) / (high - low), 0, 1)


def paint(rgb, hour):
    h, w, _ = rgb.shape
    y, x = np.mgrid[0:h, 0:w]
    x, y = x / w, y / h
    sky = sky_mask(rgb)[..., None]
    cloud = lift(rgb[..., 0], 0.1, 0.95)[..., None]
    grey = (rgb @ [0.299, 0.587, 0.114])[..., None]
    height = lift(y, 0, 0.27)[..., None]
    if hour == 'afternoon':
        ground = rgb ** 1.08 * [1.03, 0.86, 0.7]
        # Alçak güneş soldan gelir, sağ kanat ve kum biraz daha kızıl kalır.
        ground *= (1.08 - 0.2 * x)[..., None]
        deep = np.array([0.5, 0.47, 0.6]) * (1 - height) + np.array([0.98, 0.62, 0.36]) * height
        puff = np.array([1.0, 0.68, 0.48]) * (1 - height) + np.array([1.0, 0.8, 0.54]) * height
        air = deep * (1 - cloud) + puff * cloud
    else:
        flat = grey * 0.35 + rgb * 0.65
        light = np.ones((h, w, 1)) * [0.25, 0.31, 0.54]
        for at in BRAZIERS:
            d = np.hypot((x - at) * 1.6, (y - 0.63) * 1.15)
            light = light + (np.exp(-((d / 0.27) ** 2)) * 1.0 + np.exp(-((d / 0.62) ** 2)) * 0.27)[..., None] * [1.0, 0.6, 0.27]
        ground = flat ** 1.05 * light
        deep = np.array([0.02, 0.045, 0.16]) * (1 - height) + np.array([0.06, 0.12, 0.32]) * height
        air = deep + cloud ** 1.4 * [0.1, 0.13, 0.22]
        stars = np.random.default_rng(7)
        dots = np.zeros((h, w))
        for _ in range(260):
            sx, sy = stars.integers(2, w - 2), stars.integers(2, int(h * 0.27))
            power = stars.uniform(0.35, 1)
            dots[sy, sx] = power
            if power > 0.85:
                dots[sy - 1 : sy + 2, sx] = dots[sy, sx - 1 : sx + 2] = np.maximum(power * 0.5, dots[sy, sx - 1 : sx + 2])
                dots[sy, sx] = 1
        air = air + (dots * (cloud[..., 0] < 0.3))[..., None] * [0.85, 0.9, 1]
    return np.clip(ground * (1 - sky) + air * sky, 0, 1)


if __name__ == '__main__':
    for name in ('arena', 'seats'):
        rgb = np.asarray(Image.open(ART / f'{name}.webp').convert('RGB')) / 255
        for hour in ('afternoon', 'night'):
            out = ART / f'{name}-{hour}.webp'
            Image.fromarray((paint(rgb, hour) * 255).round().astype('uint8')).save(out, quality=82, method=6)
            print(out.name, out.stat().st_size)

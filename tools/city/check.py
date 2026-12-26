"""Every lamp of the night must also stand, unlit, in the two day pictures."""
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
read = lambda name: np.asarray(Image.open(root / name).convert('RGB').resize((1586, 992), 3), float)
night = read('src/art/city-night.webp')
# centre x, middle of the glass, middle of the roof
lamps = [
    (493, 463, 445), (617, 380, 364), (986, 381, 365), (1066, 444, 428), (1044, 576, 558),
    (679, 651, 628), (880, 759, 733), (539, 332, 318), (1078, 337, 322),
]
missing = []
for name in ('city-morning', 'city-afternoon'):
    picture = read(f'src/art/{name}.webp')
    for x, y, top in lamps:
        spot = np.s_[y - 5 : y + 5, x - 3 : x + 4]
        r, g, b = picture[spot].mean((0, 1))
        roof = picture[top - 2 : top + 3, x - 3 : x + 4].mean()
        glows = night[spot][..., 0].mean() - night[spot][..., 2].mean() > 80
        ok = glows and roof < 125 and r - b < 70
        print(name, (x, y), 'cam', *(round(v) for v in (r, g, b)), 'çatı', round(roof), 'var' if ok else 'YOK')
        if not ok:
            missing.append((name, x, y))
raise SystemExit(f'Eksik lamba: {missing}' if missing else 0)

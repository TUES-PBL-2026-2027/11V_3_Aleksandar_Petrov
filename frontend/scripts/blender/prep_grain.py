"""pack six CC0 surface scans into two grain pictures for src/scene/grain.ts (needs Pillow and numpy).
usage: python prep_grain.py <download_dir>   with the 1K diffuse jpgs named <asset>.jpg
each colour channel holds one surface as grey detail round 0.5, its broad light and dark patches taken out, so repeats don't show"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / "public" / "assets" / "textures"
SIZE = 768
FILES = {
    "grain_hard": ["concrete_wall_008", "asphalt_04", "plastered_wall"],
    "grain_soft": ["gravel_floor", "hill_color", "gravelly_sand"],
}


def detail(name: str) -> np.ndarray:
    path = src / f"{name}.jpg"
    im = Image.open(path if path.exists() else out / f"{name}.jpg").convert("L").resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    y = np.asarray(im, dtype=np.float64)
    # gaussian blur that wraps round the edges, so the result still tiles
    f = np.fft.fftfreq(SIZE)
    blur = np.exp(-2 * (np.pi * SIZE * 0.07) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    y = y - np.fft.ifft2(np.fft.fft2(y) * blur).real
    y = y / y.std()
    return np.clip(127.5 + 33 * np.clip(y, -3.8, 3.8), 0, 255)


for name, surfaces in FILES.items():
    im = Image.fromarray(np.stack([detail(s) for s in surfaces], axis=-1).round().astype(np.uint8), mode="RGB")
    im.save(out / f"{name}.jpg", quality=72, optimize=True, subsampling=0)
    print(name, (out / f"{name}.jpg").stat().st_size)

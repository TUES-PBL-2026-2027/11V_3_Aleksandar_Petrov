"""turn CC0 ground scans into the tiling colour pictures of the ground, public/assets/textures/ground_*.webp (needs Pillow and numpy).
usage: python prep_ground.py <download_dir>   with the 1K colour pictures named <asset>.jpg
broad light and dark patches are taken out so repeats don't show, the colour stays. prints the mean in linear light: divide by it to tint"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / "public" / "assets" / "textures"
# name: asset, pixels, metres of one repeat, how much of the patches to keep
GROUND = {
    "ground_lawn": ("Grass004", 512, 2.0, 0.0),
    "ground_wild": ("Ground037", 768, 2.6, 0.25),
    "ground_wood": ("forrest_ground_01", 512, 2.0, 0.2),
    "ground_soil": ("park_dirt", 512, 3.0, 0.1),
    "ground_gravel": ("gravel_ground_01", 512, 3.0, 0.1),
    "ground_aerial": ("aerial_grass_rock", 1024, 15.0, 0.35),
}
linear = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)

for name, (asset, size, metres, keep) in GROUND.items():
    a = np.asarray(Image.open(src / f"{asset}.jpg").convert("RGB").resize((size, size), Image.Resampling.LANCZOS), dtype=np.float64)
    # gaussian blur that wraps round the edges, so the result still tiles
    f = np.fft.fftfreq(size)
    blur = np.exp(-2 * (np.pi * size * 0.09) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    broad = np.stack([np.fft.ifft2(np.fft.fft2(a[..., c]) * blur).real for c in range(3)], axis=-1)
    a = np.clip(a - (1 - keep) * (broad - a.mean(axis=(0, 1))), 0, 255)
    Image.fromarray(a.round().astype(np.uint8)).save(out / f"{name}.webp", quality=72, method=6)
    b = np.asarray(Image.open(out / f"{name}.webp").convert("RGB")) / 255
    print(f"{name:14s} {asset:18s} {size}px {metres} m  {(out / f'{name}.webp').stat().st_size} B  linear mean {linear(b).mean(axis=(0, 1)).round(3)}")

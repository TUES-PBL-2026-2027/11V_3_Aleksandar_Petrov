"""recompress downloaded ambientCG 1K JPG maps into public/assets/textures (needs Pillow).
usage: python prep_textures.py <download_dir>  (dir holds Grass005/ and Concrete034/ unzips)"""
import sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / "public" / "assets" / "textures"
out.mkdir(parents=True, exist_ok=True)

JOBS = [
    ("Grass005", "Color", "grass_color", 86),
    ("Grass005", "NormalGL", "grass_normal", 82),
    ("Concrete034", "Color", "concrete_color", 82),
    ("Concrete034", "NormalGL", "concrete_normal", 82),
]
for asset, channel, name, quality in JOBS:
    with Image.open(src / asset / f"{asset}_1K-JPG_{channel}.jpg") as source:
        im = source.convert("RGB")
    dst = out / f"{name}.jpg"
    im.save(dst, quality=quality, optimize=True)
    print(dst.name, im.size, dst.stat().st_size)

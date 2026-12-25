"""recompress and normalize downloaded CC0 texture maps into public/assets/textures (needs Pillow and numpy).
usage: python prep_textures.py <download_dir>
processes whichever source folders are present under <download_dir>:
  Grass005/, Concrete034/, Metal038/ (ambientCG)
  concrete_pavement/, rubberized_track/ (Poly Haven)"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / "public" / "assets" / "textures"
out.mkdir(parents=True, exist_ok=True)


def save_jpg(im: Image.Image, name: str, quality: int):
    dst = out / f"{name}.jpg"
    im.convert("RGB").save(dst, quality=quality, optimize=True, subsampling=0)
    arr = np.asarray(Image.open(dst), dtype=np.float32)
    print(f"{dst.name:22s} {str(im.size):12s} {dst.stat().st_size:7d} B  mean={arr.mean(axis=(0, 1)).round(1)}")


def luma(im: Image.Image) -> np.ndarray:
    arr = np.asarray(im.convert("RGB"), dtype=np.float32)
    return 0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]


def gray_rgb(y: np.ndarray) -> Image.Image:
    u = np.clip(np.rint(y), 0, 255).astype(np.uint8)
    return Image.fromarray(np.stack([u, u, u], axis=-1), mode="RGB")


def prep_normal(path: Path, size: int, strength: float = 1.0) -> Image.Image:
    with Image.open(path) as im:
        im = im.convert("RGB")
        if im.size != (size, size):
            im = im.resize((size, size), Image.Resampling.LANCZOS)
        arr = np.asarray(im, dtype=np.float32) / 127.5 - 1.0
    nx = arr[..., 0] * strength
    ny = arr[..., 1] * strength
    nz = np.maximum(arr[..., 2], 0.05)
    length = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx /= length
    ny /= length
    nz /= length
    out_arr = np.clip(np.rint((np.stack([nx, ny, nz], axis=-1) + 1.0) * 127.5), 0, 255).astype(np.uint8)
    return Image.fromarray(out_arr, mode="RGB")


# existing grass & concrete jobs
LEGACY = [
    ("Grass005", "Color", "grass_color", 86),
    ("Grass005", "NormalGL", "grass_normal", 82),
    ("Concrete034", "Color", "concrete_color", 82),
    ("Concrete034", "NormalGL", "concrete_normal", 82),
]
for asset, channel, name, quality in LEGACY:
    p = src / asset / f"{asset}_1K-JPG_{channel}.jpg"
    if p.exists():
        with Image.open(p) as im:
            save_jpg(im, name, quality)

# metal: ambientCG Metal038 -> neutral galvanized/coated steel midtone (target sRGB 165-190) + clamped roughness
m_dir = src / "Metal038"
if m_dir.exists():
    with Image.open(m_dir / "Metal038_1K-JPG_Color.jpg") as im:
        y = luma(im)
        # gently boost micro-contrast around neutral midtone ~176
        y = 176.0 + (y - y.mean()) * 1.45
        y = np.clip(y, 118.0, 228.0)
        save_jpg(gray_rgb(y), "metal_color", 84)
    save_jpg(prep_normal(m_dir / "Metal038_1K-JPG_NormalGL.jpg", 512, 0.9), "metal_normal", 84)
    with Image.open(m_dir / "Metal038_1K-JPG_Roughness.jpg") as im:
        im = im.convert("L").resize((512, 512), Image.Resampling.LANCZOS)
        r = np.asarray(im, dtype=np.float32)
        p5, p95 = np.percentile(r, [5, 95])
        norm = np.clip((r - p5) / max(p95 - p5, 1.0), 0.0, 1.0)
        # linear roughness 0.48..0.78 (limits specular spikes on metal roofs/cladding)
        rough = (0.48 + norm * 0.30) * 255.0
        save_jpg(gray_rgb(rough), "metal_roughness", 82)

# paving: Poly Haven concrete_pavement -> neutral cast concrete slab (target sRGB 135-160)
p_dir = src / "concrete_pavement"
if p_dir.exists():
    with Image.open(p_dir / "concrete_pavement_Diffuse_1k.jpg") as im:
        y = luma(im)
        y = 148.0 + (y - y.mean()) * 1.05
        y = np.clip(y, 38.0, 218.0)
        save_jpg(gray_rgb(y), "paving_color", 82)
    save_jpg(prep_normal(p_dir / "concrete_pavement_nor_gl_1k.jpg", 1024, 0.9), "paving_normal", 82)

# rubber: Poly Haven rubberized_track -> neutral fine stippled track grain (target sRGB 145-170)
r_dir = src / "rubberized_track"
if r_dir.exists():
    with Image.open(r_dir / "rubberized_track_Diffuse_1k.jpg") as im:
        im = im.resize((512, 512), Image.Resampling.LANCZOS)
        y = luma(im)
        y = 158.0 + (y - y.mean()) * 1.15
        y = np.clip(y, 88.0, 220.0)
        save_jpg(gray_rgb(y), "rubber_color", 84)
    save_jpg(prep_normal(r_dir / "rubberized_track_nor_gl_1k.jpg", 512, 0.72), "rubber_normal", 82)

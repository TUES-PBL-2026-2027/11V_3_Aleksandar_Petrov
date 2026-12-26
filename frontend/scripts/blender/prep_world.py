"""packs the pictures of make_trees.py and make_facades.py for the viewer
usage: python prep_world.py <trees folder> <facades folder> <out folder>   -> trees.webp (4 x 4, every tree fills its cell; prints width / height of each), facade-<kind>.webp and facade-<kind>-mask.webp"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
trees, facades, out = sys.argv[1:]
CELL = 384
ORDER = [f'{n}-{y}' for n in ('linden', 'maple', 'chestnut', 'birch', 'acacia', 'poplar') for y in (0, 130)] + ['shrub-0', 'fir_tree_01_a_LOD1-0', 'fir_tree_01_a_LOD1-130', 'pine_tree_01_b_LOD2-0']
sheet = Image.new('RGBA', (CELL * 4, CELL * 4)); shape = []
for k, name in enumerate(ORDER):
    im = Image.open(f'{trees}/{name}.png'); a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > 40); half = max(256 - xs.min(), xs.max() - 256) + 1; top = ys.min()
    im = im.crop((256 - half, top, 256 + half, 512)); shape.append(round(float(2 * half / (512 - top)), 2))
    im = im.resize((CELL - 8, CELL - 4), Image.LANCZOS); px = np.asarray(im).copy()
    # the colour of the leaves runs on under the see-through part, or the edges get a halo
    solid = px[..., 3] > 100; near = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True); px[..., :3] = np.where(solid[..., None], px[..., :3], px[..., :3][near[0], near[1]])
    sheet.paste(Image.fromarray(px), (k % 4 * CELL + 4, k // 4 * CELL + 4))
sheet.save(f'{out}/trees.webp', quality=66, alpha_quality=45, method=6, exact=True)
print('TREE_SHAPE', shape)
for k in ('panel', 'flats', 'house', 'office', 'hall'):
    Image.open(f'{facades}/{k}.png').convert('RGB').save(f'{out}/facade-{k}.webp', quality=78, method=6)
    m = np.asarray(Image.open(f'{facades}/{k}-mask.png').convert('RGB')); Image.fromarray(((m > 110) * 255).astype(np.uint8)).save(f'{out}/facade-{k}-mask.webp', lossless=True, method=6)

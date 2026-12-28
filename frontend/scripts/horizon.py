"""real mountain skylines around each city, from the open terrain tiles on aws; prints src/demo/horizons.ts
usage: python scripts/horizon.py > src/demo/horizons.ts"""
import base64, io, math, urllib.request
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from PIL import Image

CITIES = {'sofia': (23.346, 42.692), 'plovdiv': (24.7645, 42.13996), 'razgrad': (26.52761, 43.53462), 'varna': (27.92, 43.217), 'pernik': (23.02337, 42.60659), 'burgas': (27.4704, 42.5124), 'staraZagora': (25.6153, 42.4327), 'ruse': (25.9630, 43.8480), 'dobrich': (27.8268, 43.5560), 'kardzhali': (25.3780, 41.6412), 'velikoTarnovo': (25.620268, 43.0772107), 'vratsa': (23.5687, 43.2008), 'montana': (23.2254, 43.3984), 'lovech': (24.7248, 43.1431), 'gabrovo': (25.3197, 42.8602), 'blagoevgrad': (23.1002, 42.0267), 'pazardzhik': (24.3227, 42.2108), 'dupnitsa': (23.1357, 42.2754), 'gornaOryahovitsa': (25.6805, 43.1236)}
Z, SAMPLES, STEP = 10, 1440, 150
LAYERS = {'far': (17000, 75000)}  # nearer than that the real land is modelled
MAX_DEG = 13
EARTH = 6371000 * 7 / 6  # refraction bends sight a little past the curve

@lru_cache(None)
def tile(x, y):
    url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'
    return Image.open(io.BytesIO(urllib.request.urlopen(url, timeout=30).read())).convert('RGB').load()

def pixel(lng, lat):
    n = 256 * 2 ** Z
    r = math.radians(lat)
    return (lng + 180) / 360 * n, (1 - math.asinh(math.tan(r)) / math.pi) / 2 * n

def dot(x, y):
    r, g, b = tile(x // 256, y // 256)[x % 256, y % 256]
    return r * 256 + g + b / 256 - 32768

def height(lng, lat):
    # between the four nearest points, or close mountains turn into stairs
    x, y = (v - 0.5 for v in pixel(lng, lat))
    i, j = int(x), int(y)
    u, v = x - i, y - j
    return (dot(i, j) * (1 - u) + dot(i + 1, j) * u) * (1 - v) + (dot(i, j + 1) * (1 - u) + dot(i + 1, j + 1) * u) * v

def skyline(lng, lat, near, far):
    eye = height(lng, lat) + 10
    out = bytearray()
    for i in range(SAMPLES):
        a = 2 * math.pi * i / SAMPLES
        best = 0.0
        for d in range(near, far, STEP):
            p = lat + math.degrees(d * math.cos(a) / 6371000)
            q = lng + math.degrees(d * math.sin(a) / 6371000 / math.cos(math.radians(lat)))
            best = max(best, math.degrees(math.atan((height(q, p) - eye - d * d / 2 / EARTH) / d)))
        out.append(min(255, round(best / MAX_DEG * 255)))
    return base64.b64encode(out).decode()

def warm(lng, lat):
    dlat, dlng = 0.72, 0.98
    x0, y0 = pixel(lng - dlng, lat + dlat)
    x1, y1 = pixel(lng + dlng, lat - dlat)
    with ThreadPoolExecutor(16) as pool:
        list(pool.map(lambda t: tile(*t), [(x, y) for x in range(int(x0) // 256, int(x1) // 256 + 1) for y in range(int(y0) // 256, int(y1) // 256 + 1)]))

print('// made by scripts/horizon.py: skyline height clockwise from north, one byte per step, 255 = HORIZON_MAX_DEG')
print(f'export const HORIZON_MAX_DEG = {MAX_DEG}')
print('export const horizons = {')
for name, at in CITIES.items():
    warm(*at)
    print(f'  {name}: {{')
    for layer, reach in LAYERS.items():
        print(f"    {layer}: '{skyline(*at, *reach)}',")
    print('  },')
print('}')

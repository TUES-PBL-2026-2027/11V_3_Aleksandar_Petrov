"""the real place round each stadium -> public/assets/world/<id>.json, from the raw files that shots/world/fetch.py, osmapi.py, wsf.py, far.py, country.py and mask.mjs leave in <raw>/<id>/
buildings and streets: openstreetmap, gaps filled from microsoft's footprints. unknown heights: dlr's settlement heights and the floors of the neighbours. trees: meta's 1 m canopy heights. hills: the open terrain tiles on aws.
all positions are scene metres from the middle of the pitch, stored in decimetres
usage: python scripts/world.py <raw> [ids]   (needs numpy scipy shapely pillow)"""
import base64, hashlib, json, math, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely.prepared import prep

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = f'{HERE}/../public/assets/world'
RAW = sys.argv[1]
VENUES = {m[4]: (float(m[1]), float(m[2]), float(m[3])) for m in re.finditer(r'coords: \[([\d.]+), ([\d.]+)\], bearing: ([\d.]+).*?OUTLINES\[.([\w-]+)', open(f'{HERE}/../src/venues.ts', encoding='utf-8').read())}
FIXES = json.load(open(f'{HERE}/world-fixes.json', encoding='utf-8'))
NEAR, FAR = 640, 950
EDGE = 2300
FLOOR = 2.9
KINDS = ['house', 'panel', 'flats', 'office', 'hall', 'shed', 'church']
AREAS = ['grass', 'wood', 'field', 'yard', 'paved', 'parking', 'water', 'pitch', 'court', 'track', 'sand', 'rock', 'rail', 'industrial', 'canal']
# floors by mean height of the block and by footprint, medians of the 10 136 buildings here whose floors osm knows
TYPICAL = [[2, 2, 3, 2], [2, 3, 4, 5], [2, 4, 5, 6], [2, 5, 5, 6], [2, 5, 6, 7], [2, 6, 6, 7], [2, 6, 8, 8]]
# terrain grid: 10 m steps by the stadium, wider and wider steps out to the hills
AXIS = list(range(0, 401, 10))
while AXIS[-1] < 3000: AXIS.append(AXIS[-1] + max(20, (AXIS[-1] - 380) // 6))
AXIS = [-v for v in AXIS[:0:-1]] + AXIS

def merc(lon, lat, z):
    n = 256 * 2 ** z
    return (lon + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n

def seeded(key): return int(hashlib.md5(str(key).encode()).hexdigest()[:8], 16)

class Place:
    def __init__(self, id):
        self.id, self.dir = id, f'{RAW}/{id}'
        self.lon, self.lat, b = VENUES[id]
        self.s, self.c = math.sin(math.radians(b)), math.cos(math.radians(b))
        self.kx, self.ky = 111320 * math.cos(math.radians(self.lat)), 111132
        self.fix = FIXES.get(id, {})
    def xz(self, lon, lat):
        return self.level((lon - self.lon) * self.kx, (lat - self.lat) * self.ky)
    def level(self, e, n): return e * self.s + n * self.c, e * self.c - n * self.s
    def turn(self, e, n): return e * self.c - n * self.s, e * self.s + n * self.c
    def ll(self, x, z):
        e, n = x * self.s + z * self.c, x * self.c - z * self.s
        return self.lon + e / self.kx, self.lat + n / self.ky
    def load(self, name): return json.load(open(f'{self.dir}/{name}', encoding='utf-8'))

def poly(pts):
    if len(pts) < 4: return None
    p = Polygon(pts)
    if not p.is_valid: p = p.buffer(0)
    if p.geom_type == 'MultiPolygon': p = max(p.geoms, key=lambda q: q.area)
    return p if p.geom_type == 'Polygon' and p.area > 4 else None

def own_ground(place):
    """the part that is already modelled: [ground of any kind, things that stand up], 2 m cells"""
    H = np.array(place.load('mask.json')).reshape(300, 300) / 10
    return H > -90, H > 1.2

def cells_to_shape(mask, grow):
    m = ndimage.binary_dilation(mask, iterations=2)
    m = ndimage.binary_erosion(ndimage.binary_fill_holes(m), iterations=2)
    boxes = []
    for j in range(300):
        row = np.flatnonzero(np.diff(np.concatenate([[0], m[j].astype(int), [0]])))
        boxes += [box((a - 150) * 2, (j - 150) * 2, (b - 150) * 2, (j - 149) * 2) for a, b in zip(row[::2], row[1::2])]
    return unary_union(boxes).buffer(grow + 5).buffer(-5).simplify(1.6)

def landmarks(place, base):
    """the well-known tall things of world-fixes.json that are seen from here: x, z, foot, scale, parts. one past the built ground stands on its edge, as much smaller"""
    out = []
    for f in FIXES['landmarks']:
        x, z = place.xz(f['lon'], f['lat']); d = math.hypot(x, z); top = max(p[1] for p in f['parts'])
        if d > 14000 or (d > EDGE and top / d < .012): continue
        s = min(1, EDGE / d); foot = None if s == 1 else round((f['ground'] - base) * s, 1)
        turn = math.radians(f.get('turn', 0)); parts = []
        for y0, y1, r0, r1, sides, colour, *off in f['parts']:
            u, v = place.level(*off) if off else (0, 0)
            parts.append([y0, y1, r0, r1, sides, colour, round(u, 1), round(v, 1)])
        out.append([round(x * s, 1), round(z * s, 1), foot, round(s, 4), round(math.degrees(math.atan2(*place.level(math.cos(turn), math.sin(turn))[::-1])), 1), parts])
    return out

def terrain(place, own):
    im = np.asarray(Image.open(f'{place.dir}/dem.png').convert('RGB')).astype(float)
    m = place.load('dem.json')
    dem = ndimage.gaussian_filter(im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768, 1.6)
    dem = np.maximum(dem, 0)  # the sea bed is in there too
    X, Z = np.meshgrid(AXIS, AXIS)
    def at(x, z):
        px, py = merc(*place.ll(np.asarray(x, float), np.asarray(z, float)), m['z'])
        return ndimage.map_coordinates(dem, [py - m['y0'] - .5, px - m['x0'] - .5], order=1, mode='nearest')
    # level with the ground right outside the stadium, not with the pitch, which can lie in a hollow
    ring = own.buffer(14).exterior if own.geom_type == 'Polygon' else own.convex_hull.buffer(14).exterior
    pts = [ring.interpolate(t, normalized=True) for t in np.linspace(0, 1, 60)]
    base = float(np.median(at([p.x for p in pts], [p.y for p in pts]))) + place.fix.get('base', 0)
    G = at(X, Z) - base
    d = np.array([[own.distance(Point(x, z)) if abs(x) < 500 and abs(z) < 500 else 500 for x in AXIS] for z in AXIS])
    near, far = place.fix.get('level', [6, 70])
    k = np.clip((d - near) / (far - near), 0, 1); k = k * k * (3 - 2 * k)
    H = G * k
    for r in place.fix.get('rim', []):
        # raise the park ground outside a cut-into-slope stand so it meets the top walkway smoothly
        cx = np.clip(X, -r['a'], r['a'])
        rad = np.hypot(X - cx, Z - r['cz'])
        ang = np.degrees(np.arctan2(Z - r['cz'], X - cx))
        da = np.abs(((ang - r['angle'] + 180) % 360) - 180)
        wa = np.clip((r['half'] + r['soft'] - da) / r['soft'], 0, 1); wa = wa * wa * (3 - 2 * wa)
        w_in = np.clip((rad - r['rIn']) / max(r['rOut'] - r['rIn'], 1), 0, 1); w_in = w_in * w_in * (3 - 2 * w_in)
        w_out = np.clip(1 - (rad - r['rOut']) / r['fade'], 0, 1); w_out = w_out * w_out * (3 - 2 * w_out)
        w = wa * w_in * w_out
        H = H * (1 - w) + r['y'] * w
    return H, base

def sampler(place):
    im = np.asarray(Image.open(f'{place.dir}/sat.jpg').convert('RGB')).astype(float)
    m = place.load('sat.json')
    res = 156543.034 * math.cos(math.radians(place.lat)) / 2 ** m['z']
    # tree crowns, hedgerows and orchards on the satellite: green foliage with dark crown shadows and local texture
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    lum = (r + g + b) / 3.0
    k7 = max(3, int(round(6.2 / res)) | 1)
    k5 = max(3, int(round(4.4 / res)) | 1)
    mean_l = ndimage.uniform_filter(lum, size=k7)
    std_l = np.sqrt(np.maximum(0, ndimage.uniform_filter(lum * lum, size=k7) - mean_l * mean_l))
    min_l = ndimage.minimum_filter(lum, size=k5)
    canopy = (g >= r - 2) & (g > b + 3) & (lum < 95) & (((min_l < 52) & (std_l > 9.5)) | ((lum < 60) & (g > r + 4)))
    it = max(1, int(round(0.9 / res)))
    canopy = ndimage.binary_closing(ndimage.binary_opening(canopy, iterations=it), iterations=it)
    def f(x, z):
        """a colour per point, 255 255 255 outside the picture"""
        px, py = merc(*place.ll(np.asarray(x, float), np.asarray(z, float)), m['z'])
        i, j = (px - m['x0']).astype(int), (py - m['y0']).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < im.shape[1]) & (j < im.shape[0])
        out = np.full((len(i), 3), 255.); out[ok] = im[j[ok], i[ok]]; return out
    def sat_tree(x, z):
        if place.fix.get('soil') is False: return np.zeros(len(x), bool)
        px, py = merc(*place.ll(np.asarray(x, float), np.asarray(z, float)), m['z'])
        i, j = (px - m['x0']).astype(int), (py - m['y0']).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < im.shape[1]) & (j < im.shape[0])
        out = np.zeros(len(i), bool); out[ok] = canopy[j[ok], i[ok]]; return out
    f.canopy = sat_tree
    return f

def num(s):
    m = re.search(r'[\d.]+', str(s or ''))
    return float(m[0]) if m else None

def buildings(place, stands, sat, local_height):
    rows = []
    for e in place.load('osm.json')['elements']:
        t = e['tags']
        if 'building' not in t or t['building'] in ('no', 'roof', 'stadium', 'grandstand', 'ruins', 'construction') or t.get('location') == 'underground' or t.get('layer', '0')[0] == '-': continue
        rings = [e['geometry']] if e['type'] == 'way' else [m['geometry'] for m in e.get('members', []) if m['role'] == 'outer'] if e['type'] == 'relation' else []
        for r in rings:
            p = poly([place.xz(q['lon'], q['lat']) for q in r])
            if p: rows.append((p, t, f"{e['type'][0]}{e['id']}"))
    tree = STRtree([r[0] for r in rows])
    for i, b in enumerate(place.load('ms.json')):
        p = poly([place.xz(*q) for q in b['c']])
        if p and p.area > 18 and not any(rows[k][0].intersects(p.buffer(-.5)) for k in tree.query(p)): rows.append((p, {'building': 'yes'}, f'm{i}'))
    known = [(r[0].centroid, r[0].area, num(r[1].get('building:levels'))) for r in rows if num(r[1].get('building:levels'))]
    kx = np.array([[c.x, c.y, math.log(a) * 60] for c, a, _ in known] or [[1e9, 1e9, 0]]); kl = np.array([l for *_, l in known] or [2])
    out = []
    solid = prep(stands)
    for p, t, key in rows:
        c, a = p.centroid, p.area
        r = math.hypot(c.x, c.y)
        if r > FAR: continue
        if solid.intersects(p) and p.intersection(stands).area > .12 * a: continue
        use, long = t['building'], None
        q = p.minimum_rotated_rectangle.exterior.coords
        sides = sorted((math.dist(q[0], q[1]), math.dist(q[1], q[2])))
        x0, z0, x1, z1 = p.bounds
        gx, gz = np.meshgrid(np.linspace(x0, x1, 9), np.linspace(z0, z1, 9)); pp = prep(p.buffer(-.6))
        inside = [(x, z) for x, z in zip(gx.ravel(), gz.ravel()) if pp.contains(Point(x, z))] or [(c.x, c.y)]
        px = sat([i[0] for i in inside], [i[1] for i in inside])
        rgb = np.median(px, 0) if r < 600 else np.array([130, 118, 112.])
        red = rgb[0] > rgb[2] * 1.18 and rgb[0] > rgb[1] * 1.06
        levels, height, guess = num(t.get('building:levels')), num(t.get('height')), False
        if use in ('garage', 'garages', 'shed', 'hut', 'kiosk', 'carport', 'greenhouse', 'service') or a < 26: kind = 'shed'
        elif use in ('church', 'chapel', 'cathedral', 'mosque') or t.get('amenity') == 'place_of_worship': kind = 'church'
        elif use in ('industrial', 'warehouse', 'hangar', 'supermarket', 'sports_hall', 'manufacture', 'farm_auxiliary', 'transportation', 'train_station') or t.get('leisure') in ('sports_centre', 'sports_hall'): kind = 'hall'
        elif use in ('office', 'commercial', 'hotel', 'retail', 'hospital', 'university', 'public', 'government', 'school', 'kindergarten', 'civic', 'college', 'dormitory') or t.get('amenity') in ('school', 'university', 'hospital', 'kindergarten'): kind = 'office'
        elif use in ('house', 'detached', 'semidetached_house', 'residential') and a < 260 and (levels or 2) < 4: kind = 'house'
        elif use == 'apartments': kind = 'flats'
        else: kind = None
        if not levels and not height:
            guess = True
            if len(known) > 25:
                d = np.hypot(np.hypot(kx[:, 0] - c.x, kx[:, 1] - c.y), kx[:, 2] - math.log(a) * 60); k = np.argsort(d)[:7]
                near_levels = float(np.average(kl[k], weights=1 / (d[k] + 25))) if d[k[0]] < 170 else None
            else: near_levels = None
            area_h = local_height(*place.ll(c.x, c.y))
            if kind == 'shed': levels = 1
            elif kind == 'hall': height = 5.5 if a < 500 else 8
            elif kind == 'office': levels = near_levels or (2 if a < 500 else 3)
            elif near_levels and not (red and a < 260 and near_levels > 3): levels = near_levels
            elif a > 900 and sides[0] > 24 and area_h < 20: height = 7
            else:
                levels = TYPICAL[sum(area_h >= v for v in (5, 8, 11, 14, 18, 24))][sum(a >= v for v in (160, 280, 700))]
                if levels > 3: levels += seeded(key) % 3 - 1
            levels = levels and max(1, round(levels))
        height = height or levels * FLOOR + (0.4 if levels == 1 else .9)
        levels = levels or max(1, round(height / (4.2 if kind == 'hall' else FLOOR)))
        if kind is None: kind = 'shed' if a < 40 and levels == 1 else 'house' if a < 260 and levels <= 3 else 'hall' if a > 900 and levels <= 2 else 'panel' if levels >= 5 else 'flats'
        if kind == 'flats' and levels >= 8 and sides[0] < 17: kind = 'panel'
        shape = {'flat': 0, 'gabled': 1, 'hipped': 2, 'pyramidal': 2, 'half-hipped': 2}.get(t.get('roof:shape'))
        boxy = a / (sides[0] * sides[1] + .01) > .8 and sides[0] < 17
        if shape is None: shape = 0 if not boxy or kind in ('shed', 'hall', 'office') and not red or levels > 6 or not red and kind != 'house' else (2 if seeded(key) % 3 else 1)
        if not boxy: shape = 0
        q = p.simplify(.35 if r < 300 else .8)
        ring = [(round(x * 10), round(z * 10)) for x, z in (q.exterior.coords[:-1] if q.exterior.is_ccw else q.exterior.coords[:0:-1])]
        if len(ring) < 3: continue
        if r > NEAR and height < 11: continue
        out.append(dict(key=key, c=(c.x, c.y), r=r, area=a, k=KINDS.index(kind), h=height, l=int(levels), roof=shape, tone=[int(v) for v in rgb], ring=ring, guess=guess, name=t.get('name'), colour=t.get('building:colour')))
    known = [(place.xz(f['lon'], f['lat']), f['clear']) for f in FIXES['landmarks']]
    out = [b for b in out if all(math.dist(b['c'], at) > r for at, r in known)]
    for f in place.fix.get('buildings', []):
        at = [b for b in out if (b['key'] == f['key'] if 'key' in f else math.dist(b['c'], f['at']) < f.get('near', 6))]
        if not at and 'ring' not in f and not f.get('drop'): print('  no building for', f); continue
        for b in at:
            if f.get('drop'): out.remove(b); continue
            for a, v in f.items():
                if a == 'levels': b['l'], b['h'] = v, v * FLOOR + .9
                elif a == 'height': b['h'] = v
                elif a == 'kind': b['k'] = KINDS.index(v)
                elif a in ('wall', 'tone', 'roof'): b[a] = v
            if 'height' in f and 'levels' in f: b['l'], b['h'] = f['levels'], f['height']
            b['guess'] = False
        if 'ring' in f and not at:
            p = Polygon(f['ring']); out.append(dict(key='fix', c=(p.centroid.x, p.centroid.y), r=0, area=p.area, k=KINDS.index(f['kind']), h=f['height'], l=f.get('levels', 1), roof=f.get('roof', 0), tone=f.get('tone', [130, 128, 126]), wall=f.get('wall'), ring=[(round(x * 10), round(z * 10)) for x, z in (f['ring'] if p.exterior.is_ccw else f['ring'][::-1])], guess=False, name=None, colour=None))
    return out

ROADS = {'motorway': 11, 'trunk': 11, 'primary': 10, 'secondary': 9, 'tertiary': 7.5, 'motorway_link': 5, 'trunk_link': 5, 'primary_link': 5, 'secondary_link': 5, 'tertiary_link': 5, 'residential': 6, 'unclassified': 6, 'living_street': 5, 'service': 3.6, 'pedestrian': 5, 'footway': 1.8, 'path': 1.3, 'cycleway': 2, 'steps': 2, 'track': 2.6}
def streets(place, stands):
    out, lamps = [], []
    for e in place.load('osm.json')['elements']:
        t = e['tags']
        if e['type'] == 'node' and t.get('highway') == 'street_lamp': lamps.append(place.xz(e['lon'], e['lat']))
        if e['type'] != 'way' or t.get('tunnel', 'no') != 'no' or t.get('area') == 'yes': continue
        w = ROADS.get(t.get('highway')); kind = None
        if w:
            wide = num(t.get('width')); lanes = num(t.get('lanes'))
            w = wide if wide and wide < 30 else lanes * 3.2 if lanes and w > 4.5 else w
            kind = 0 if t['highway'] not in ('footway', 'path', 'cycleway', 'steps', 'track', 'pedestrian') else 1 if t['highway'] not in ('path', 'track') or t.get('surface') in ('asphalt', 'paved', 'concrete', 'paving_stones') else 2
        elif t.get('railway') in ('rail', 'tram', 'light_rail', 'narrow_gauge'): w, kind = (3.4, 3)
        elif t.get('waterway') in ('river', 'stream', 'canal'): w, kind = num(t.get('width')) or {'river': 6, 'canal': 4, 'stream': 2}[t['waterway']], 4
        if kind is None: continue
        line = LineString([place.xz(q['lon'], q['lat']) for q in e['geometry']]) if len(e['geometry']) > 1 else None
        if line is None: continue
        line = line.intersection(box(-FAR, -FAR, FAR, FAR)).simplify(.4)
        for g in getattr(line, 'geoms', [line]):
            if g.geom_type == 'LineString' and g.length > 2 and not (kind in (1, 2) and g.centroid.distance(Point(0, 0)) > NEAR):
                out.append(dict(w=w, k=kind, big=t.get('highway') in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary'), p=[(round(x * 10), round(z * 10)) for x, z in g.coords], g=g, lit=t.get('lit') != 'no' and t.get('highway') in ('trunk', 'primary', 'secondary', 'tertiary', 'residential', 'living_street', 'pedestrian', 'unclassified')))
    return out, lamps

def areas(place):
    out = []
    for e in place.load('osm.json')['elements']:
        t = e['tags']; k = None
        if t.get('tunnel', 'no') != 'no' or t.get('location') == 'underground': continue
        lu, le, na, am, su = (t.get(x) for x in ('landuse', 'leisure', 'natural', 'amenity', 'surface'))
        if le == 'pitch': k = 'court' if su in ('asphalt', 'concrete', 'clay', 'tartan', 'acrylic', 'hard') or t.get('sport') in ('tennis', 'basketball', 'volleyball', 'multi') else 'pitch'
        elif na == 'water' or t.get('waterway') == 'riverbank' or le == 'swimming_pool': k = 'canal' if t.get('intermittent') == 'yes' or t.get('water') in ('canal', 'drain') else 'water'
        elif am == 'parking': k = 'parking'
        elif na == 'wood' or lu == 'forest': k = 'wood'
        elif lu in ('grass', 'meadow', 'village_green', 'recreation_ground', 'cemetery') or le in ('park', 'garden', 'dog_park') or na in ('grassland', 'scrub', 'heath'): k = 'grass'
        elif lu in ('farmland', 'orchard', 'vineyard', 'allotments', 'plant_nursery'): k = 'field'
        elif lu in ('industrial', 'commercial', 'retail', 'construction', 'garages', 'brownfield'): k = 'industrial'
        elif lu in ('residential',): k = 'yard'
        elif lu == 'railway': k = 'rail'
        elif t.get('highway') in ('pedestrian', 'service', 'footway') and t.get('area') == 'yes' or t.get('place') == 'square': k = 'paved'
        elif na in ('sand', 'beach') or le == 'playground': k = 'sand'
        elif na in ('bare_rock', 'scree', 'cliff'): k = 'rock'
        if not k or e['type'] == 'node': continue
        for r in ([e['geometry']] if e['type'] == 'way' else [m['geometry'] for m in e.get('members', []) if m['role'] == 'outer']):
            p = poly([place.xz(q['lon'], q['lat']) for q in r])
            if not p: continue
            p = p.intersection(box(-FAR * 1.4, -FAR * 1.4, FAR * 1.4, FAR * 1.4)).simplify(.6)
            for g in getattr(p, 'geoms', [p]):
                if g.geom_type == 'Polygon' and g.area > 12: out.append((AREAS.index(k), g))
    for f in place.fix.get('areas', []):
        if 'ring' in f: out.append((AREAS.index(f['kind']), Polygon(f['ring']))); continue
        # the smallest shape round the point, as the map has it wrong or out of date
        k = min((i for i, a in enumerate(out) if a[1].contains(Point(f['at'])) and AREAS[a[0]] not in ('yard', 'industrial')), key=lambda i: out[i][1].area, default=None)
        if k is None: print('  no area for', f); continue
        out[k] = (AREAS.index(f['kind']), out[k][1])
    out.sort(key=lambda a: ((a[0] in (3, 13)) and -2 or (a[0] in (0, 1, 2)) and -1 or 0, -a[1].area))
    return out

def paint(shapes, r, cell):
    """true where one of the shapes covers a cell of the +-r m square"""
    n = int(2 * r / cell); im = Image.new('L', (n, n)); d = ImageDraw.Draw(im)
    for q in shapes:
        for g in getattr(q, 'geoms', [q]): d.polygon([((x + r) / cell, (z + r) / cell) for x, z in g.exterior.coords], fill=1)
    return np.asarray(im) > 0

# the canopy map reads grown trees too low: 11 m where photos of ticha show 15-17 next to an eight storey block
TALLER = 1.4
def trees(place, own, blds, roads, open_ground, sat):
    """crown tops in the canopy heights first, then the rest of every wood filled in where the canopy or the land cover says trees"""
    C = np.load(f'{place.dir}/chm.npy'); x0, y0, x1, y1 = place.load('chm.json'); n = C.shape[0]
    wood = np.load(f'{place.dir}/cover.npy') == 10
    S = ndimage.gaussian_filter(C, .8); high = ndimage.maximum_filter(C, size=7)
    j, i = np.nonzero((S == ndimage.maximum_filter(S, size=5)) & (S > 2.6))
    mx, my = x0 + (i + .5) * (x1 - x0) / n, y1 - (j + .5) * (y1 - y0) / n
    x, z = place.xz(np.degrees(mx / 6378137), np.degrees(2 * np.arctan(np.exp(my / 6378137)) - math.pi / 2)); order = np.argsort(-high[j, i])
    tops = np.stack([x[order], z[order], high[j, i][order]], 1)
    # a jittered grid over the woods, denser near the stadium
    rng = np.random.default_rng(seeded(place.id)); fill = []
    for step, lo, hi in ((6.2, 0, 420), (8.5, 420, 660), (12, 660, 900)):
        g = np.arange(-hi, hi, step); X, Z = np.meshgrid(g, g); X = X + rng.uniform(-.42, .42, X.shape) * step; Z = Z + rng.uniform(-.42, .42, Z.shape) * step; r = np.hypot(X, Z); ok = (r >= lo) & (r < hi); fill.append(np.stack([X[ok], Z[ok], rng.uniform(0, 1, ok.sum())], 1))
    fill = np.concatenate(fill); lon, lat = place.ll(fill[:, 0], fill[:, 1])
    px, py = np.radians(lon) * 6378137, np.arcsinh(np.tan(np.radians(lat))) * 6378137
    ci, cj = np.clip(((px - x0) / (x1 - x0) * n).astype(int), 0, n - 1), np.clip(((y1 - py) / (y1 - y0) * n).astype(int), 0, n - 1)
    e, nn = fill[:, 0] * place.s + fill[:, 1] * place.c, fill[:, 0] * place.c - fill[:, 1] * place.s
    w = wood[np.clip(((3000 - nn) / 20).astype(int), 0, 299), np.clip(((e + 3000) / 20).astype(int), 0, 299)]
    under, near_top = C[cj, ci], high[cj, ci]
    # the canopy map misses some (especially hedgerows and orchards), the satellite has them dark, green and textured
    f = np.hypot(fill[:, 0], fill[:, 1]) < 600; px = sat(fill[:, 0], fill[:, 1])
    dark = (px.sum(1) < 285) & (px[:, 1] >= px[:, 0])
    hedgerow = sat.canopy(fill[:, 0], fill[:, 1])
    keep = (under > 2.5) | w & (near_top > 3) | w & dark | w & ~f & (fill[:, 2] < .8) | hedgerow
    fill = np.stack([fill[:, 0], fill[:, 1], np.where(near_top > 4, near_top * (.75 + .3 * fill[:, 2]), np.where(hedgerow & ~w, 5 + 4.5 * fill[:, 2], 6 + 6 * fill[:, 2]))], 1)[keep]
    R, CELL = 920, 1.0
    taken = paint(blds, R, CELL) | paint([r['g'].buffer(r['w'] / 2 + .4) for r in roads if r['k'] in (0, 3, 4) and r['w'] > 3] + open_ground, R, CELL) | paint([own], R, CELL)
    out, grid = [], {}
    for source, (a, b, t) in [(0, q) for q in tops] + [(1, q) for q in fill]:
        r = math.hypot(a, b)
        if r > 900 or taken[int((b + R) / CELL), int((a + R) / CELL)]: continue
        gap = (max(2.6, t * .36) if source == 0 else 4.6) * (1 if r < 420 else 1.35 if r < 660 else 1.9); cell = (int(a // 9), int(b // 9))
        if any(math.hypot(a - u, b - v) < gap for ci in (-1, 0, 1) for cj in (-1, 0, 1) for u, v in grid.get((cell[0] + ci, cell[1] + cj), ())): continue
        grid.setdefault(cell, []).append((a, b)); out.append((a, b, float(t)))
    inside = prep(own); extra = []
    for e in place.load('osm.json')['elements']:
        if e['type'] == 'node' and e['tags'].get('natural') == 'tree':
            a, b = place.xz(e['lon'], e['lat'])
            if math.hypot(a, b) < NEAR and not inside.contains(Point(a, b)) and not any(math.hypot(a - u, b - v) < 4 for ci in (-1, 0, 1) for cj in (-1, 0, 1) for u, v in grid.get((int(a // 9) + ci, int(b // 9) + cj), ())): extra.append((a, b, num(e['tags'].get('height')) or 10, e['tags'].get('leaf_type')))
    for a, b, t in place.fix.get('trees', []): extra.append((a, b, t))
    cut = [prep(Polygon(c)) for c in place.fix.get('no_trees', [])]
    res = []
    for t in [(a, b, t * TALLER) for a, b, t in out] + extra:
        if any(c.contains(Point(t[0], t[1])) for c in cut): continue
        # dark and bluish from above means a conifer
        c = sat([t[0]], [t[1]]); needles = len(t) > 3 and t[3] == 'needleleaved' or c[0].sum() < 175 and c[0][2] >= c[0][0] * .95
        res.append((t[0], t[1], min(t[2], 30), int(bool(needles))))
    return res

BAY, DEEP, AISLE = 2.55, 5.1, 6.2
def cars(place, A, roads, blds, T, own):
    """parked cars in every car park: bays along both sides of the aisles, under half of them taken, fewer away from the stadium. x, z, degrees from x towards z, height in cm or LYING on the land"""
    LYING, out, rng = -32768, [], np.random.default_rng(seeded(place.id + 'cars'))
    lots = [g for k, g in A if AREAS[k] == 'parking']
    shut = [poly([place.xz(q['lon'], q['lat']) for q in e['geometry']]) for e in place.load('osm.json')['elements'] if e['type'] == 'way' and e['tags'].get('parking') in ('underground', 'multi-storey', 'rooftop')]
    ways = [r['g'].buffer(max(r['w'], AISLE - .6 if r['k'] == 0 and r['w'] < 4 else 0) / 2 + .2) for r in roads if r['k'] in (0, 3)] + [r['g'].buffer(r['w'] / 2) for r in roads if r['k'] == 1]
    solid = unary_union([own.buffer(.6)] + [b.buffer(.5) for b in blds] + ways + [p for p in shut if p] + [Point(x, z).buffer(.7) for x, z, h, _ in T] + [Polygon(c) for c in place.fix.get('no_cars', [])])
    def bays(free, x0, z0, x1, z1, shift):
        """the bays of one layout, rows along x: a row, the aisle, two rows back to back, the aisle"""
        got, z, facing = [], z0 + shift, 1
        while z + DEEP <= z1 + .1:
            row = [((x + .5) * BAY + x0, z + DEEP / 2, facing) for x in range(int((x1 - x0) / BAY))]
            got += [b for b in row if free.contains(box(b[0] - BAY / 2 + .15, z + .1, b[0] + BAY / 2 - .15, z + DEEP - .1))]
            z += DEEP + (AISLE if facing > 0 else 0); facing = -facing
        return got
    def fill(got, back, chance, y=LYING):
        # people park next to each other and leave holes
        crowd = rng.uniform(.75, 1.25)
        for x, z, facing in got:
            a, b = back(x, z)
            if rng.random() > chance(a, b) * crowd * (1.25 if math.sin(x * .55 + crowd * 40) > 0 else .7): continue
            a, b = back(x + rng.normal(0, .07), z + rng.normal(0, .16)); u, v = back(x, z + (facing if rng.random() < .7 else -facing))
            c, d = back(x, z); out.append((a, b, (math.degrees(math.atan2(v - d, u - c)) + rng.normal(0, 1.2)) % 360, y))
    taken = []
    for lot in sorted(lots, key=lambda g: -g.area):
        if lot.distance(Point(0, 0)) > NEAR or lot.area < 40: continue
        free = lot.buffer(.4).difference(solid)
        if taken: free = free.difference(unary_union(taken))
        taken.append(lot)
        for part in getattr(free, 'geoms', [free]):
            if part.geom_type != 'Polygon' or part.area < 25: continue
            q = list(part.minimum_rotated_rectangle.exterior.coords); lines = [r['g'].intersection(lot) for r in roads if r['k'] == 0 and r['g'].intersects(lot)]
            along = max(zip(q, q[1:]), key=lambda s: math.dist(*s)); turn = math.degrees(math.atan2(along[1][1] - along[0][1], along[1][0] - along[0][0]))
            best = []
            for t in (turn, turn + 90):
                flat = affinity.rotate(part, -t, origin=(0, 0)); x0, z0, x1, z1 = flat.bounds; ready = prep(flat)
                if z1 - z0 < 3.4:
                    # too narrow to stand across: one behind the other
                    found = [((x + .5) * 5.9 + x0, (z0 + z1) / 2, 0) for x in range(int((x1 - x0) / 5.9))]
                    found = [b for b in found if ready.contains(box(b[0] - 2.3, b[1] - .9, b[0] + 2.3, b[1] + .9))]
                    if len(found) > len(best): best, frame = found, t
                    continue
                for shift in np.arange(0, 2 * DEEP + AISLE, 1.3):
                    # from the first aisle's other side too, for a lot that starts with a double row
                    found = bays(ready, x0, z0, x1, z1, shift - (DEEP + AISLE if shift else 0))
                    if len(found) > len(best): best, frame = found, t
            if not best: continue
            back = lambda x, z, c=math.cos(math.radians(frame)), s=math.sin(math.radians(frame)): (x * c - z * s, x * s + z * c)
            if best[0][2] == 0:
                for x, z, _ in best:
                    if rng.random() < .5: a, b = back(x, z); out.append((a, b, (frame + (180 if rng.random() < .3 else 0)) % 360, LYING))
                continue
            fill(best, back, lambda a, b: np.interp(math.hypot(a, b), [90, 250, 600], [.52, .42, .34]))
    # car parks that are part of the modelled ground: rows of bays from one corner to the next, nose to the left of the way there
    for f in place.fix.get('cars', []):
        (ax, az), (bx, bz) = f['from'], f['to']; n = round(math.dist(f['from'], f['to']) / f.get('bay', BAY)); a = math.atan2(bz - az, bx - ax)
        fill([((i + .5) * math.dist(f['from'], f['to']) / n, 0, 1) for i in range(n)], lambda x, z: (ax + x * math.cos(a) - z * math.sin(a), az + x * math.sin(a) + z * math.cos(a)), lambda a, b: .5, round(f['y'] * 100))
    return out

SOIL = 12  # metres of one step
def soil(place, sat, blocked):
    """what colour the open ground really is, averaged over tens of metres: 100 x 100 rgb over +-600 m, without the trees, houses and streets"""
    g = np.arange(-600, 600, 2) + 1.; X, Z = np.meshgrid(g, g); got = sat(X.ravel(), Z.ravel())
    if place.fix.get('soil') is False: return ''
    im = got.reshape(600, 600, 3); lum = im.sum(2) / 3
    ok = ~blocked & (lum > 62) & (lum < 215); total, weight = np.zeros_like(im), np.zeros((600, 600))
    for sigma, w in ((3, 1), (9, .02), (30, .0004)):
        k = ndimage.gaussian_filter(ok.astype(float), sigma); weight += w * k
        for c in range(3): total[..., c] += w * ndimage.gaussian_filter(im[..., c] * ok, sigma)
    im = total / np.maximum(weight, 1e-9)[..., None]; im = im.reshape(100, 6, 100, 6, 3).mean((1, 3))
    return b64(np.clip(im * 118 / np.median(im.mean(2)), 0, 255), 'u1')

COVER = {10: 1, 20: 2, 30: 2, 40: 3, 50: 4, 60: 5, 80: 6, 90: 2, 95: 1, 100: 2}
def cover(place):
    """kinds of land on a 256 x 256 grid over +-3000 m of the scene, from esa worldcover: 1 wood 2 grass 3 field 4 town 5 bare 6 water"""
    C = np.load(f'{place.dir}/cover.npy'); n = C.shape[0]
    X, Z = np.meshgrid((np.arange(256) + .5) / 256 * 6000 - 3000, (np.arange(256) + .5) / 256 * 6000 - 3000)
    e, nn = X * place.s + Z * place.c, X * place.c - Z * place.s
    i, j = ((e + 3000) / 6000 * n).astype(int), ((3000 - nn) / 6000 * n).astype(int); ok = (i >= 0) & (j >= 0) & (i < n) & (j < n)
    out = np.zeros((256, 256), np.uint8); out[ok] = np.vectorize(lambda v: COVER.get(int(v), 2))(C[j[ok], i[ok]]); return out

COUNTRY = 17000
def country(place, base):
    """the land past the modelled square, out to COUNTRY metres each way: heights in dm on 129 x 129 points as they look from the stadium, kinds of land on 256 x 256 cells"""
    d = np.load(f'{place.dir}/country.npz'); C, D = d['cover'], np.maximum(d['dem'], 0); n = C.shape[0]; R = 24200
    def at(a, v):
        X, Z = np.meshgrid(v, v); e, nn = X * place.s + Z * place.c, X * place.c - Z * place.s
        return ndimage.map_coordinates(a, [(R - nn) / (2 * R) * n - .5, (e + R) / (2 * R) * n - .5], order=0 if a is C else 1, mode='nearest')
    v = np.linspace(-COUNTRY, COUNTRY, 129); X, Z = np.meshgrid(v, v)
    # the earth curves away, a little less for light than for a ruler
    H = at(ndimage.gaussian_filter(D.astype(float), .8), v) - base - (X * X + Z * Z) / (2 * 6371000 * 7 / 6)
    kinds = at(C, (np.arange(256) + .5) / 256 * 2 * COUNTRY - COUNTRY)
    return dict(land=b64(np.round(H * 10), '<i2'), cover=b64(np.vectorize(lambda k: COVER.get(int(k), 6))(kinds), 'u1'))  # no map at all is open sea

def distant(place, local_height, have):
    """buildings past the modelled ones as plain boxes: x, z, long, short (dm), degrees, height (dm)"""
    out = []
    for lon, lat, a, b, angle in place.load('msfar.json'):
        x, z = place.xz(lon, lat); r = math.hypot(x, z)
        if not 640 < r < 2600 or r < FAR and (round(x / 8), round(z / 8)) in have or r > 1700 and a * b < 110: continue
        # clockwise from the scene's x: footprints come with degrees from east
        t = math.degrees(math.atan2(*place.turn(math.cos(math.radians(angle)), math.sin(math.radians(angle))))) % 180; area = a * b; h = local_height(lon, lat)
        l = 2 if area < 160 and h < 14 else TYPICAL[sum(h >= v for v in (5, 8, 11, 14, 18, 24))][sum(area >= v for v in (160, 280, 700))]
        if area > 900 and b > 24: l = 2.4
        out.append([round(x * 10), round(z * 10), round(a * 10), round(b * 10), round(t), round((l * FLOOR + .9) * 10)])
    return out

def b64(a, dtype): return base64.b64encode(np.asarray(a, dtype).tobytes()).decode()

def make(id):
    place = Place(id); local_height = heights(place); ground, up = own_ground(place)
    own, stands = cells_to_shape(ground, 0), cells_to_shape(up, 1.2)
    sat = sampler(place)
    H, base = terrain(place, own)
    B = buildings(place, stands, sat, local_height)
    roads, lamps = streets(place, own)
    shapes = [Polygon([(x / 10, z / 10) for x, z in b['ring']]).buffer(.4) for b in B]
    A = areas(place)
    T = trees(place, own.buffer(place.fix.get('clear', 1.5)), shapes, roads, [g for k, g in A if AREAS[k] in ('water', 'pitch', 'court', 'canal')], sat)
    C = cars(place, A, roads, shapes, T, own)
    blocked = paint(shapes + [r['g'].buffer(r['w'] / 2 + 1.5) for r in roads if r['w'] > 2.5] + [own] + [g for k, g in A if AREAS[k] in ('water', 'pitch', 'court', 'canal', 'parking')], 600, 2) | paint([Point(x, z).buffer(h * .4) for x, z, h, _ in T], 600, 2)
    if len(lamps) < 25:
        for r in roads:
            if not r['lit']: continue
            step = 34 if r['big'] else 42
            for k, s in enumerate(np.arange(step / 2, r['g'].length, step)):
                p, q = r['g'].interpolate(s), r['g'].interpolate(min(s + 1, r['g'].length)); d = math.hypot(q.x - p.x, q.y - p.y) or 1; side = (r['w'] / 2 + .9) * (1 if k % 2 or not r['big'] else -1)
                lamps.append((p.x - (q.y - p.y) / d * side, p.y + (q.x - p.x) / d * side))
    keep = prep(own.buffer(2)); lamps = [l for l in lamps if math.hypot(*l) < NEAR and not keep.contains(Point(l))]
    have = {(round(b['c'][0] / 8) + i, round(b['c'][1] / 8) + j) for b in B for i in (-1, 0, 1) for j in (-1, 0, 1)}
    masts = []
    for e in place.load('osm.json')['elements']:
        t = e['tags']
        if t.get('man_made') in ('chimney', 'tower', 'water_tower', 'mast', 'silo', 'storage_tank') and 'building' not in t:
            at = (e['lon'], e['lat']) if e['type'] == 'node' else tuple(np.mean([(q['lon'], q['lat']) for q in e['geometry']], 0)) if e.get('geometry') else None
            if at and math.hypot(*place.xz(*at)) < 1300 and not keep.contains(Point(place.xz(*at))): masts.append([*[round(v, 1) for v in place.xz(*at)], num(t.get('height')) or {'chimney': 35, 'tower': 25, 'water_tower': 25, 'mast': 28, 'silo': 16, 'storage_tank': 9}[t['man_made']], t['man_made']])
    masts += place.fix.get('masts', [])
    data = dict(
        axis=AXIS, land=b64(np.round(H * 10), '<i2'),
        buildings=[[b['k'], round(b['h'] * 10), b['l'], b['roof'], b['tone'], b.get('wall') or 0, [v for q in b['ring'] for v in q]] for b in sorted(B, key=lambda b: b['r'])],
        trees=b64([[round(x * 10), round(z * 10), round(h * 10) * 2 + k] for x, z, h, k in sorted(T, key=lambda t: math.hypot(t[0], t[1]))], '<i2'),
        roads=[[r['k'], round(r['w'], 1), int(r['big']), [v for q in r['p'] for v in q]] for r in sorted(roads, key=lambda r: ((4, 2, 1, 0, 3).index(r['k']), r['w']))],
        areas=[[k, [round(v * 10) for q in g.exterior.coords[:-1] for v in q]] for k, g in A],
        cover=b64(cover(place), 'u1'), country=country(place, base), soil=soil(place, sat, blocked), far=b64(distant(place, local_height, have), '<i2'),
        cars=b64([[round(x * 10), round(z * 10), round(t) % 360, y] for x, z, t, y in C], '<i2'), lamps=b64([[round(x * 10), round(z * 10)] for x, z in lamps], '<i2'), masts=masts, landmarks=landmarks(place, base),
        own=[[round(v * 10) for q in g.exterior.coords[:-1] for v in q] for g in getattr(own, 'geoms', [own]) if g.area > 60])
    os.makedirs(OUT, exist_ok=True)
    text = json.dumps(data, separators=(',', ':')); open(f'{OUT}/{id}.json', 'w', newline='').write(text)
    json.dump([dict(key=b['key'], at=[round(v) for v in b['c']], r=round(b['r']), kind=KINDS[b['k']], levels=b['l'], h=round(b['h'], 1), area=round(b['area']), guess=b['guess'], name=b['name']) for b in sorted(B, key=lambda b: b['r'])], open(f'{place.dir}/buildings.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(f"{id:24} houses {len(B):5} (guessed {sum(b['guess'] for b in B):4}) trees {len(T):5} roads {len(roads):4} areas {len(A):4} lamps {len(lamps):4} cars {len(C):4} masts {len(masts):2} land {H.min():6.1f}..{H.max():6.1f} near {np.abs(H[60:-60, 60:-60]).max():.0f}  {len(text) // 1024} KB", flush=True)

def heights(place):
    """mean building height in a 90 m cell, from dlr's world settlement footprint 3d"""
    w = place.load('wsf.json'); a = np.array(w['h']) / 10
    def f(lon, lat):
        j, i = int((w['y0'] - lat) / w['step']), int((lon - w['x0']) / w['step'])
        near = a[max(0, j - 1):j + 2, max(0, i - 1):i + 2]
        if not near.size or not (near > 0).any(): return 6
        here = a[j, i] if 0 <= j < a.shape[0] and 0 <= i < a.shape[1] and a[j, i] > 0 else 0
        return float(here or np.median(near[near > 0]))
    return f

if __name__ == '__main__':
    for id in sys.argv[2:] or VENUES: make(id)

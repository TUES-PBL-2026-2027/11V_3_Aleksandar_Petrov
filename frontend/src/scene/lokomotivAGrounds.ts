import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Matrix4, Path, PlaneGeometry, Shape, ShapeGeometry } from 'three'
import { A_TUNNEL, TRACK, TURF_PATCHES } from '../demo/lokomotivSofia'
import { boxMatrix } from './band'

export type GroundsMat = 'track' | 'turf' | 'wallConcrete' | 'banner' | 'embankment' | 'steel' | 'wireFence' | 'gateYellow'
export type GroundsBag = Record<GroundsMat, BufferGeometry[]>

const emptyBag = (): GroundsBag => ({
  track: [], turf: [], wallConcrete: [], banner: [], embankment: [], steel: [], wireFence: [], gateYellow: [],
})

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rotY = 0) => {
  const g = new BoxGeometry(1, 1, 1)
  g.applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz))
  return g
}

// build a closed ribbon / wall strip along a polyline of [x, z] points
function wallAlong(pts: [number, number][], y0: number, h: number, thick: number, bag: BufferGeometry[], mat?: BufferGeometry[], bannerH = 0.72) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i]
    const [x1, z1] = pts[i + 1]
    const dx = x1 - x0
    const dz = z1 - z0
    const len = Math.hypot(dx, dz)
    if (len < 0.01) continue
    const rotY = Math.atan2(dx, dz)
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    bag.push(box(cx, y0 + h / 2, cz, thick, h, len + 0.05, rotY))
    if (mat) {
      // offset slightly inward toward pitch center
      const nx = -dz / len
      const nz = dx / len
      const sign = cx * nx + cz * nz > 0 ? -1 : 1
      const bx = cx + nx * sign * (thick / 2 + 0.03)
      const bz = cz + nz * sign * (thick / 2 + 0.03)
      // plane facing inward with aspect-correct repeating UVs (one 9.5m tile per repeat)
      const card = new PlaneGeometry(len, bannerH)
      const uv = card.getAttribute('uv')
      const reps = Math.max(1, len / 9.5)
      for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * reps)
      const faceYaw = Math.atan2(nx * sign, nz * sign)
      card.applyMatrix4(new Matrix4().makeRotationY(faceYaw).setPosition(bx, y0 + h - bannerH / 2 - 0.06, bz))
      mat.push(card)
    }
  }
}

// sloped grass embankment band sitting directly behind a curve polyline
function embankmentAlong(pts: [number, number][], yInner: number, yOuter: number, width: number): BufferGeometry {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  let u = 0
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i]
    const [px, pz] = pts[Math.max(0, i - 1)]
    const [nxp, nzp] = pts[Math.min(pts.length - 1, i + 1)]
    const tx = nxp - px
    const tz = nzp - pz
    const len = Math.hypot(tx, tz) || 1
    // outward normal pointing away from pitch centre (0, 0)
    let ox = -tz / len
    let oz = tx / len
    if (x * ox + z * oz < 0) {
      ox = -ox
      oz = -oz
    }
    if (i > 0) u += Math.hypot(x - px, z - pz)
    pos.push(x, yInner, z, x + ox * width, yOuter, z + oz * width)
    uv.push(u / 10, 0, u / 10, 1)
    if (i < pts.length - 1) {
      const a = i * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// mirror curve polyline south/west as [x, z] and extend smoothly to meet the stands
function outerCurveLoop(): [number, number][] {
  const north = TRACK.north.map(([x, z]): [number, number] => [x, z])
  const south = [...TRACK.south].reverse().map(([x, z]): [number, number] => [x, z])
  // join bottom ends across the front of Сектор В (z = 44.1)
  return [...north, [94, 44.1], [-94, 44.1], ...south]
}

/** builds the weathered grey athletics track oval, warm-up turf patches, open curve embankments/walls & front fences */
export function buildLokomotivAGrounds(): GroundsBag {
  const bag = emptyBag()

  // --- 1. Weathered Grey Athletics Track Oval (y = -0.14, cleanly outside Pitch ±55.5 x ±37) ---
  const loop = outerCurveLoop()
  const shape = new Shape()
  loop.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z)
    else shape.lineTo(x, -z)
  })
  shape.closePath()
  // hole for the pitch grass rectangle (Pitch.tsx AREA = 111 x 74 -> ±55.5 x ±37)
  const hole = new Path()
  hole.moveTo(-55.4, -36.9)
  hole.lineTo(55.4, -36.9)
  hole.lineTo(55.4, 36.9)
  hole.lineTo(-55.4, 36.9)
  hole.closePath()
  shape.holes.push(hole)
  const trackGeo = new ShapeGeometry(shape, 1)
  trackGeo.rotateX(-Math.PI / 2)
  trackGeo.translate(0, -0.12, 0)
  // convert world xz directly to planar UVs in metres
  const tPos = trackGeo.getAttribute('position')
  const tUv = trackGeo.getAttribute('uv')
  for (let i = 0; i < tPos.count; i++) tUv.setXY(i, tPos.getX(i), tPos.getZ(i))
  bag.track.push(trackGeo)

  // --- 2. Warm-up Green Turf Patches (4 front + 2 behind goals from vesti-aerial.jpg / sat-esri) ---
  const turfY = -0.09
  for (const [x0, x1, z0, z1] of TURF_PATCHES) {
    bag.turf.push(box((x0 + x1) / 2, turfY, (z0 + z1) / 2, x1 - x0, 0.04, z1 - z0))
  }
  // 2 behind-goal warm-up turf strips clearly visible in vesti-aerial.jpg and sat-grid-esri.png
  const goalStrips: [number, number, number, number][] = [
    [-68.2, -64.0, -24.5, -6.5],
    [64.2, 68.4, -22.5, -4.5],
  ]
  for (const [x0, x1, z0, z1] of goalStrips) {
    bag.turf.push(box((x0 + x1) / 2, turfY, (z0 + z1) / 2, x1 - x0, 0.04, z1 - z0))
  }

  // --- 3. Open Curve Retaining Walls, Club Banners & Sloping Grass Embankments ---
  const northPts = TRACK.north.map(([x, z]): [number, number] => [x, z])
  const southPts = TRACK.south.map(([x, z]): [number, number] => [x, z])
  // low weathered concrete retaining walls (~1.15 m high)
  wallAlong(northPts, -0.14, 1.15, 0.32, bag.wallConcrete, bag.banner, 0.72)
  wallAlong(southPts, -0.14, 1.15, 0.32, bag.wallConcrete, bag.banner, 0.72)
  // steel top rail along both open curves
  for (const pts of [northPts, southPts]) {
    wallAlong(pts, 1.05, 0.08, 0.08, bag.steel)
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i]
      bag.steel.push(box(x, 0.55, z, 0.08, 1.25, 0.08))
    }
  }
  // gentle dark grass embankment sloping from top of retaining wall down outside to ground level
  bag.embankment.push(embankmentAlong(northPts, 0.75, -0.22, 8.5))
  bag.embankment.push(embankmentAlong(southPts, 0.75, -0.22, 8.5))

  // --- 4. Front Fences & Steward Gates along Сектор А (z = -54.25, low ~1.05 m to keep sightlines clear) ---
  const fenceZ = -54.25
  const fenceH = 1.05
  const tunnelGap0 = A_TUNNEL.x - A_TUNNEL.half - 0.1
  const tunnelGap1 = A_TUNNEL.x + A_TUNNEL.half + 0.1
  const runs: [number, number][] = [[-52.6, tunnelGap0], [tunnelGap1, 52.6]]
  for (const [x0, x1] of runs) {
    const w = x1 - x0
    const cx = (x0 + x1) / 2
    // wire mesh fence panel (low, clear sightlines)
    bag.wireFence.push(box(cx, -0.1 + fenceH / 2, fenceZ, w, fenceH - 0.1, 0.03))
    // top & bottom horizontal rails
    bag.steel.push(box(cx, -0.1 + fenceH, fenceZ, w, 0.06, 0.06))
    bag.steel.push(box(cx, -0.05, fenceZ, w, 0.06, 0.06))
    // vertical fence posts roughly every 4.2 m
    const posts = Math.max(2, Math.round(w / 4.2))
    for (let i = 0; i <= posts; i++) {
      const px = x0 + (i * w) / posts
      bag.steel.push(box(px, -0.1 + fenceH / 2, fenceZ, 0.06, fenceH + 0.06, 0.06))
    }
  }
  // yellow steward gates flanking the tunnel opening and near outer stairs
  for (const gx of [-31.5, -3.2, 2.6, 31.1]) {
    bag.gateYellow.push(box(gx, 0.42, fenceZ + 0.04, 1.35, 0.92, 0.06))
  }

  return bag
}

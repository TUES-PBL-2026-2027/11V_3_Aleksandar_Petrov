import { BufferGeometry, ExtrudeGeometry, Matrix4, Shape } from 'three'
import { WALLS } from '../demo/bistritsa'
import { type Bag, STAND } from './bistritsaMainKit'

const CORNER_HOUSE: [number, number][] = [
  [-45.3, -51.7],
  [-38.6, -51.9],
  [-38.0, -43.0],
  [-42.3, -42.8],
  [-45.3, -45.0],
]

/** curved shelter shell oriented along x, opening towards +z */
function archedShelter(bag: Bag, x0: number, x1: number, zBack: number, zFront: number, h: number, mode: 'team' | 'booth') {
  const width = x1 - x0
  const depth = zFront - zBack
  const segs = 10
  const midX = (x0 + x1) / 2
  const arcPoint = (i: number): [number, number] => {
    const t = i / segs
    const z = zBack + t * depth
    // smooth rising arch toward pitch lip
    const y = 0.55 + Math.sin(t * Math.PI * 0.68) * (h - 0.55)
    return [z, y]
  }

  // curved top roof wrap (upright & left-to-right seen from the stand)
  for (let i = 0; i < segs; i++) {
    const [z0, y0] = arcPoint(i)
    const [z1, y1] = arcPoint(i + 1)
    const v0 = i / segs
    const v1 = (i + 1) / segs
    bag.quad(
      mode === 'team' ? 'shelterTop' : 'boothTop',
      [x0, y0, z0],
      [x0, y1, z1],
      [x1, y1, z1],
      [x1, y0, z0],
      [1, v0, 1, v1, 0, v1, 0, v0],
    )
    // dark underside liner
    bag.quad(
      'dark',
      [x0, y0 - 0.04, z0],
      [x1, y0 - 0.04, z0],
      [x1, y1 - 0.04, z1],
      [x0, y1 - 0.04, z1],
    )
  }

  // rear vertical panel
  bag.box('dark', [midX, 0.35, zBack], width, 0.7, 0.08)

  // dark steel structural arches (only end ribs on booth so the crest stays clear)
  const bays = mode === 'team' ? 5 : 1
  for (let b = 0; b <= bays; b++) {
    const bx = x0 + (width * b) / bays
    bag.beam('dark', [bx, 0, zBack], [bx, arcPoint(0)[1], zBack], 0.07)
    for (let i = 0; i < segs; i++) {
      const [z0, y0] = arcPoint(i)
      const [z1, y1] = arcPoint(i + 1)
      bag.beam('dark', [bx, y0 - 0.02, z0], [bx, y1 - 0.02, z1], 0.065)
    }
    if (b === 0 || b === bays) {
      bag.beam('dark', [bx, 0, zFront], [bx, arcPoint(segs)[1], zFront], 0.07)
    }
  }

  // green-tinted translucent side end panels
  for (const sx of [x0 + 0.02, x1 - 0.02]) {
    bag.quad('greenGlass', [sx, 0, zBack], [sx, h * 0.85, zBack], [sx, h * 0.9, zFront], [sx, 0, zFront])
  }

  // interior bench seat
  bag.box('darkGreen', [midX, 0.45, zBack + 0.45], width - 0.3, 0.08, 0.42)
  bag.box('dark', [midX, 0.22, zBack + 0.45], width - 0.5, 0.44, 0.12)
}

/** builds the SSE-WSW white corner house from the exact verified polygon */
function buildCornerHouse(bag: Bag) {
  const h = 3.1
  const wallShape = new Shape()
  CORNER_HOUSE.forEach(([x, z], i) => {
    if (i === 0) wallShape.moveTo(x, -z)
    else wallShape.lineTo(x, -z)
  })
  wallShape.closePath()

  const geom: BufferGeometry = new ExtrudeGeometry(wallShape, { depth: h, bevelEnabled: false })
  geom.rotateX(-Math.PI / 2)
  bag.add('white', geom)

  // dark flat roof recessed slightly beneath the white parapet rim
  const roofShape = new Shape()
  CORNER_HOUSE.forEach(([x, z], i) => {
    if (i === 0) roofShape.moveTo(x, -z)
    else roofShape.lineTo(x, -z)
  })
  roofShape.closePath()
  const roofGeom = new ExtrudeGeometry(roofShape, { depth: 0.08, bevelEnabled: false })
  roofGeom.rotateX(-Math.PI / 2)
  roofGeom.applyMatrix4(new Matrix4().makeTranslation(0, h + 0.02, 0))
  bag.add('dark', roofGeom)

  // white parapet walls around roof perimeter
  for (let i = 0; i < CORNER_HOUSE.length; i++) {
    const a = CORNER_HOUSE[i]
    const b = CORNER_HOUSE[(i + 1) % CORNER_HOUSE.length]
    bag.beam('white', [a[0], h + 0.22, a[1]], [b[0], h + 0.22, b[1]], 0.24, 0.42)
  }

  // small dark windows and door facing the pitch/corner
  bag.box('dark', [-38.18, 1.15, -45.5], 0.08, 2.1, 1.0)
  bag.box('dark', [-38.1, 1.55, -48.6], 0.08, 1.1, 1.4)
  bag.box('dark', [-40.1, 1.55, -42.88], 1.2, 1.0, 0.08)
}

function dashedLine(bag: Bag, x0: number, z0: number, x1: number, z1: number, dash = 0.7, gap = 0.5) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  const step = dash + gap
  for (let d = 0; d < len; d += step) {
    const t0 = d / len
    const t1 = Math.min(len, d + dash) / len
    bag.beam(
      'dash',
      [x0 + (x1 - x0) * t0, 0.032, z0 + (z1 - z0) * t0],
      [x0 + (x1 - x0) * t1, 0.032, z0 + (z1 - z0) * t1],
      0.08,
      0.016,
    )
  }
}

/** front wall boards, dark-green welded-mesh fence, steward gates, technical pad, dugouts & corner house */
export function buildPitchSide(bag: Bag) {
  const { xMin, xMax } = STAND
  const wallZ = WALLS.main

  // low red club pitch-side boards along Сектор А front wall (leaving small opening at A-1 pit)
  const boardSegments: [number, number][] = [[xMin, -33.6], [-28.5, xMax]]
  for (const [bx0, bx1] of boardSegments) {
    bag.quad(
      'board',
      [bx0, 0.05, wallZ + 0.14],
      [bx1, 0.05, wallZ + 0.14],
      [bx1, 0.92, wallZ + 0.14],
      [bx0, 0.92, wallZ + 0.14],
      [0, 0, (bx1 - bx0) / 14, 0, (bx1 - bx0) / 14, 1, 0, 1],
    )
    bag.box('darkRed', [(bx0 + bx1) / 2, 0.48, wallZ + 0.08], bx1 - bx0, 0.86, 0.08)
  }

  // dark-green welded-mesh fence (~1.85 m high above the 0.9 m wall) with steward gates
  const fY0 = 0.9
  const fY1 = 2.72
  const fZ = wallZ - 0.06
  bag.quad('fence', [xMin, fY0, fZ], [xMax, fY0, fZ], [xMax, fY1, fZ], [xMin, fY1, fZ], [0, 0, 1, 0, 1, 1, 0, 1])
  for (const y of [fY0 + 0.04, (fY0 + fY1) / 2, fY1]) {
    bag.beam('darkGreen', [xMin, y, fZ], [xMax, y, fZ], 0.045)
  }
  for (let x = xMin; x <= xMax + 0.05; x += 2.35) {
    bag.beam('darkGreen', [Math.min(x, xMax), fY0, fZ], [Math.min(x, xMax), fY1 + 0.04, fZ], 0.055)
  }
  // 3 steward gates framed in dark green
  for (const gx of [-31.05, -0.65, 29.0]) {
    bag.beam('darkGreen', [gx - 0.65, fY0, fZ + 0.02], [gx - 0.65, fY1, fZ + 0.02], 0.065)
    bag.beam('darkGreen', [gx + 0.65, fY0, fZ + 0.02], [gx + 0.65, fY1, fZ + 0.02], 0.065)
    bag.beam('darkGreen', [gx - 0.65, fY1 - 0.05, fZ + 0.02], [gx + 0.65, fY1 - 0.05, fZ + 0.02], 0.055)
  }

  // technical pad dark mat (x -27.7..28.3, z -40.6..-36.3)
  bag.box('pad', [0.3, 0.015, -38.45], 56.0, 0.03, 4.3)
  // white dashed technical areas around both team dugouts
  for (const [tx0, tx1] of [[-17.8, -3.5], [4.6, 19.0]]) {
    dashedLine(bag, tx0, -40.4, tx0, -36.5)
    dashedLine(bag, tx1, -40.4, tx1, -36.5)
    dashedLine(bag, tx0, -36.5, tx1, -36.5)
  }
  // 4th-official dashed box
  dashedLine(bag, -2.2, -39.5, -2.2, -36.8, 0.55, 0.4)
  dashedLine(bag, 3.3, -39.5, 3.3, -36.8, 0.55, 0.4)
  dashedLine(bag, -2.2, -36.8, 3.3, -36.8, 0.55, 0.4)

  // two team dugouts + central 4th-official booth
  archedShelter(bag, -16.8, -4.5, -41.9, -39.8, 2.05, 'team')
  archedShelter(bag, 5.6, 18.0, -41.9, -39.8, 2.05, 'team')
  archedShelter(bag, -1.6, 2.7, -41.9, -39.8, 1.95, 'booth')

  // white SSE-WSW corner house
  buildCornerHouse(bag)
}

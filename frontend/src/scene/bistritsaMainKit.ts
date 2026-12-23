import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { MAIN_STAIRS, mainTier, WALLS } from '../demo/bistritsa'
import { beamMatrix, boxMatrix } from './band'

export type V = [x: number, y: number, z: number]

/** stand geometry derived from bistritsa.ts */
export const STAND = {
  wallZ: WALLS.main,
  row1Z: WALLS.main - mainTier.d0,
  rowDepth: mainTier.rowDepth,
  rise: mainTier.rise,
  y0: mainTier.h0,
  rows: mainTier.rows,
  topZ: WALLS.main - mainTier.d0 - mainTier.rows * mainTier.rowDepth,
  topY: mainTier.h0 + (mainTier.rows - 1) * mainTier.rise,
  galleryBackZ: -53.5,
  xMin: MAIN_STAIRS[0] - mainTier.aisle!,
  xMax: MAIN_STAIRS[MAIN_STAIRS.length - 1] + mainTier.aisle!,
}

export const ROOF = {
  xMin: -36.8,
  xMax: 34.2,
  frontZ: -43.8,
  backZ: -58.6,
  frontY: 7.3,
  backY: 8.0,
  fasciaH: 0.82,
  postZ: -52.0,
  postH: 1.85,
  colZ: -53.5,
  frames: [-33.5, -26.5, -19.5, -13, -6.3, 0.5, 7, 13.8, 20.3, 27.2],
  tvBoxes: [-35.5, 3, 32],
}

export const roofY = (z: number) => ROOF.frontY + (ROOF.backY - ROOF.frontY) * ((ROOF.frontZ - z) / (ROOF.frontZ - ROOF.backZ))
export const rowFloorY = (row: number) => STAND.y0 + (row - 1) * STAND.rise
export const rowFrontZ = (row: number) => STAND.row1Z - (row - 1) * STAND.rowDepth

const NAMES = [
  'white', 'paleGreen', 'darkGreen', 'teal', 'dark', 'darkRed', 'concrete',
  'pad', 'dash', 'roofTop', 'roofUnder', 'board', 'shelterTop', 'boothTop', 'glass', 'greenGlass', 'fence',
] as const
export type Name = (typeof NAMES)[number]

/** material palette with subtle night bounce emissive values */
export const FLAT: [Name, string, number, number?][] = [
  ['white', '#dfe3df', 0.14, 0.88],
  ['paleGreen', '#94b18d', 0.14, 0.78],
  ['darkGreen', '#1f3e2d', 0.12, 0.72],
  ['teal', '#4fae9a', 0.14, 0.7],
  ['dark', '#1c2220', 0.1, 0.82],
  ['darkRed', '#7a1820', 0.14, 0.78],
  ['concrete', '#c8c6c0', 0.14, 0.92],
  ['pad', '#202624', 0.06, 0.9],
  ['dash', '#d6dad6', 0.12, 0.85],
]

export function mainBag() {
  const pieces = Object.fromEntries(NAMES.map((n) => [n, []])) as unknown as Record<Name, BufferGeometry[]>
  const add = (name: Name, g: BufferGeometry) => { pieces[name].push(g) }
  const box = (name: Name, [x, y, z]: V, sx: number, sy: number, sz: number, rotY = 0) => {
    add(name, new BoxGeometry().applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz)))
  }
  const beam = (name: Name, a: V, b: V, w: number, h = w) => {
    add(name, new BoxGeometry().applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), w, h)))
  }
  const quad = (name: Name, a: V, b: V, c: V, d: V, uv?: [number, number, number, number, number, number, number, number]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
    const coords = uv ?? [0, 0, 1, 0, 1, 1, 0, 1]
    g.setAttribute('uv', new Float32BufferAttribute([
      coords[0], coords[1], coords[2], coords[3], coords[4], coords[5],
      coords[0], coords[1], coords[4], coords[5], coords[6], coords[7],
    ], 2))
    g.computeVertexNormals()
    add(name, g)
  }
  return { pieces, add, box, beam, quad }
}
export type Bag = ReturnType<typeof mainBag>

/** rail with posts, top bar, mid bar and optional vertical pickets */
export function railing(bag: Bag, name: Name, line: V[], height = 0.9, postStep = 1.8, pickets = false) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const len = Math.hypot(b[0] - a[0], b[2] - a[2])
    const at = (t: number, up: number): V => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t + up,
      a[2] + (b[2] - a[2]) * t,
    ]
    bag.beam(name, at(0, height), at(1, height), 0.045)
    bag.beam(name, at(0, height * 0.45), at(1, height * 0.45), 0.032)
    const posts = Math.max(1, Math.ceil(len / postStep))
    for (let k = 0; k <= posts; k++) {
      bag.beam(name, at(k / posts, 0), at(k / posts, height), 0.055)
    }
    if (pickets) {
      const n = Math.floor(len / 0.18)
      for (let k = 1; k < n; k++) {
        bag.beam(name, at(k / n, 0.05), at(k / n, height), 0.02)
      }
    }
  }
}

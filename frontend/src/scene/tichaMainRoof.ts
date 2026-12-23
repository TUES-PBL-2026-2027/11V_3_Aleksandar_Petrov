import { BufferGeometry, Float32BufferAttribute } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { mainTerrace } from '../demo/ticha'
import { rng } from '../rng'
import { tierFront } from '../stadium/geometry'
import { stadium } from '../store'
import { band, boxMatrix, type Path } from './band'
import { paint } from './canvasTextures'
import { type Bag, main, type V, WALK } from './tichaMainKit'

const VAULTS = 9
const HALF = 27.5
const WIDE = (2 * HALF) / VAULTS
const FRONT = -47
const DEEP = 14
const RISE = 1.2
/** the circle through both springing points and the crown */
const R = ((WIDE / 2) ** 2 + RISE ** 2) / (2 * RISE)
const PHI = Math.asin(WIDE / 2 / R)
const RIBS = 24
const WAVE = 0.035
/** the columns stand behind the top row, a second row of them under the back of the roof */
export const COLUMNS = [-54.5, -58.8]

const COLUMN = 0.42
const GIRDER = 0.3
/** metres behind the front wall */
const behind = (z: number) => -z - (stadium.shape.b + stadium.shape.r0) - tierFront(mainTerrace)

const spring = (z: number) => 8.6 + (0.3 * (FRONT - z)) / DEEP
const edge = (i: number) => -HALF + i * WIDE
/** a point of vault i, u running 0..1 across it, `under` metres below the sheet's middle line */
function arc(i: number, u: number, z: number, under = 0): V {
  const a = PHI * (2 * u - 1)
  return [edge(i) + WIDE / 2 + (R - under) * Math.sin(a), spring(z) + (R - under) * Math.cos(a) - (R - RISE), z]
}

/** one corrugated sheet per vault; the ribs run front to back, so the front edge comes out wavy */
function sheets() {
  const list: BufferGeometry[] = []
  for (let i = 0; i < VAULTS; i++) {
    const line = (z: number): Path => Array.from({ length: RIBS * 4 + 1 }, (_, k) => {
      const u = k / (RIBS * 4)
      const [x, y] = arc(i, u, z, -WAVE * Math.sin((k * Math.PI) / 2))
      return [x, z, y]
    })
    const g = band([{ paths: [line(FRONT)], y: 0 }, { paths: [line(FRONT - DEEP)], y: 0 }])
    const at = g.getAttribute('position')
    const uv: number[] = []
    for (let v = 0; v < at.count; v++) uv.push((at.getX(v) + HALF) / (2 * HALF), (FRONT - at.getZ(v)) / DEEP)
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    list.push(g)
  }
  return mergeGeometries(list)
}

// the rusty sheets, read off the straight-down picture rNm.png and given in its pixels: left, top (back), right, bottom (front)
const PICTURE = { left: 155, top: 113, width: 1545, height: 397 }
const RUST = [
  [393, 220, 413, 335],
  [607, 338, 627, 440], [586, 437, 627, 505],
  [800, 115, 862, 180], [738, 150, 800, 175], [780, 160, 884, 245], [798, 245, 884, 335], [886, 115, 948, 175],
  [928, 340, 948, 505], [905, 408, 928, 505],
]
/** weathered patches on the old sheets of vault 5 */
const STAINS = [[843, 338, 892, 505], [477, 190, 499, 505]]
const SPECKLED = { left: 1184, right: 1700, top: 118, bottom: 250 }

export function roofTexture() {
  return paint(2048, 512, (g) => {
    const rand = rng(1913)
    g.scale(g.canvas.width / PICTURE.width, g.canvas.height / PICTURE.height)
    g.translate(-PICTURE.left, -PICTURE.top)
    g.fillStyle = '#d3d6d6'
    g.fillRect(PICTURE.left, PICTURE.top, PICTURE.width, PICTURE.height)
    // rib shading and the slightly different tone of every sheet
    for (let x = PICTURE.left; x < PICTURE.left + PICTURE.width; x += 7.2) {
      g.fillStyle = `rgba(60,66,72,${0.08 + rand() * 0.07})`
      g.fillRect(x, PICTURE.top, 2.2, PICTURE.height)
    }
    const sheet = (x0: number, y0: number, x1: number, y1: number, color: string) => {
      g.fillStyle = color
      g.fillRect(x0, y0, x1 - x0, y1 - y0)
      for (let x = x0 + 2; x < x1; x += 7.2) {
        g.fillStyle = 'rgba(40,14,8,0.28)'
        g.fillRect(x, y0, 2.2, y1 - y0)
      }
    }
    for (const [x0, y0, x1, y1] of RUST) sheet(x0, y0, x1, y1, '#8c4532')
    for (const [x0, y0, x1, y1] of STAINS) {
      for (let k = 0; k < 260; k++) {
        g.fillStyle = `rgba(${120 + rand() * 40},${62 + rand() * 30},48,${0.25 + rand() * 0.5})`
        g.fillRect(x0 + rand() * (x1 - x0 - 8), y0 + rand() * (y1 - y0 - 8), 3 + rand() * 9, 3 + rand() * 12)
      }
    }
    for (let x = SPECKLED.left; x < SPECKLED.right; x += 14.4) {
      for (let y = SPECKLED.top; y < SPECKLED.bottom; y += 10) {
        if (rand() < 0.3) continue
        g.fillStyle = `rgba(126,66,52,${0.35 + rand() * 0.5})`
        g.fillRect(x + rand() * 4, y + rand() * 5, 4, 8 + rand() * 12)
      }
    }
  })
}

export function buildRoof(bag: Bag) {
  const roof = sheets()
  bag.add('roofTop', roof)
  bag.add('roofUnder', roof)
  const lamps = []
  const back = FRONT - DEEP
  for (let i = 0; i < VAULTS; i++) {
    // arch ribs under the sheet, the front one heavier, and purlins running back
    for (const z of [FRONT - 0.08, -50.5, COLUMNS[0], back + 0.08]) {
      for (let k = 0; k < 12; k++) bag.beam('steel', arc(i, k / 12, z, 0.12), arc(i, (k + 1) / 12, z, 0.12), 0.09, z > FRONT - 1 ? 0.16 : 0.1)
    }
    for (const u of [0.22, 0.5, 0.78]) bag.beam('steel', arc(i, u, FRONT - 0.1, 0.11), arc(i, u, back + 0.1, 0.11), 0.08, 0.1)
    // the flat tie under the arch, its hanger and the floodlight in the middle
    const x = edge(i) + WIDE / 2
    const tie = spring(FRONT) - 0.08
    bag.beam('steel', [edge(i), tie, FRONT - 0.08], [edge(i + 1), tie, FRONT - 0.08], 0.05, 0.07)
    bag.beam('steel', [x, tie, FRONT - 0.08], [x, tie + RISE - 0.1, FRONT - 0.08], 0.05)
    bag.box('steel', [x, tie - 0.16, FRONT - 0.1], 0.6, 0.3, 0.22)
    lamps.push(boxMatrix(x, tie - 0.19, FRONT + 0.03, 0, 0.4, 0.16, 0.04))
  }
  for (let i = 0; i <= VAULTS; i++) {
    const x = edge(i)
    const top = (z: number): V => [x, spring(z) - 0.1, z]
    for (const z of COLUMNS) bag.beam('steel', [x, WALK, z], top(z), COLUMN)
    // a solid girder under the gutter, deepest over the front column and thinning out to both tips
    const under = ([z, deep]: [number, number]): [number, number] => [behind(z), spring(z) - deep]
    const [tip, tail] = [FRONT - 0.15, back + 0.15]
    bag.add('steel', main.prism([
      [behind(tip), spring(tip) - 0.02], [behind(tail), spring(tail) - 0.02],
      ...([[tail, 0.4], [COLUMNS[1], 0.7], [COLUMNS[0], 1], [tip, 0.35]] as [number, number][]).map(under),
    ], x - GIRDER / 2, GIRDER))
    // the gutter in the valley, rusted along most of the right-hand vaults
    if (i > 0 && i < VAULTS) bag.beam(i === 2 || i >= 6 ? 'rust' : 'sheet', [x, spring(FRONT) + 0.06, FRONT], [x, spring(back) + 0.06, back], 0.2, 0.06)
  }
  // the two horizontal rods tying the whole front together
  for (const y of [7.85, 8.2]) bag.beam('steel', [-HALF, y, FRONT - 0.2], [HALF, y, FRONT - 0.2], 0.035)
  for (let i = 0; i <= VAULTS; i++) bag.beam('steel', [edge(i), 7.8, FRONT - 0.18], [edge(i), spring(FRONT), FRONT - 0.12], 0.06)
  return lamps
}

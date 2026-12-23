import { PlaneGeometry, type BufferGeometry } from 'three'
import { aleksandarShalamanov, SLAVIA_MAIN } from '../demo/aleksandarShalamanov'
import { tierBack, tierFront, tierTop } from '../stadium/geometry'
import { RIBBON } from './layout'
import { paint } from './canvasTextures'
import { kit } from './standKit'

const [left, right] = SLAVIA_MAIN.buildingX
const frame = kit('N')
const origin = frame.at(0, 0, 0).z
const back = (z: number) => origin - z
const [roofBack, roofFront] = SLAVIA_MAIN.canopyZ.map(back)
const [rearY, noseY] = SLAVIA_MAIN.canopyY
const street = back(SLAVIA_MAIN.buildingBack)
const width = right - left
const center = (left + right) / 2
const bayCount = 18
const bay = width / bayCount
const bayX = (index: number) => left + index * bay
const upper = aleksandarShalamanov.tiers[1]
const rearWalk = tierBack(upper) + 1.65
const upperEdge = tierTop(upper)
const soffit = rearY - 0.2
const fasciaBottom = 13.55
const windowSill = 4.15
const windowInset = 0.83
const gateDepth = 8.7
const crestY = 3.17
const wall = 0.24
const fasciaColor = '#d1d0c8'

export const slaviaSurfaces = {
  concrete: '#b5b4af',
  facade: fasciaColor,
  plinth: '#575a5e',
  steel: '#303238',
  window: '#34404a',
  mullion: '#aeb4b6',
  roof: '#555b65',
  soffit: '#c4c0af',
  paving: '#88847e',
  grass: '#46503d',
  apron: '#506844',
  ribbon: '#17191b',
} as const

type Surface = keyof typeof slaviaSurfaces
type Point = Parameters<typeof frame.beam>[0]

export function slaviaMainParts() {
  const solids = new Map<Surface, BufferGeometry[]>()
  const boxes = new Map<Surface, ReturnType<typeof frame.box>[]>()
  const add = (name: Surface, geometry: BufferGeometry) => {
    const pieces = solids.get(name) ?? []
    pieces.push(geometry)
    solids.set(name, pieces)
  }
  const member = (name: Surface, matrix: ReturnType<typeof frame.box>) => {
    const matrices = boxes.get(name) ?? []
    matrices.push(matrix)
    boxes.set(name, matrices)
  }
  const box = (name: Surface, x: number, y: number, d: number, w: number, h: number, depth: number) =>
    member(name, frame.box(x, y, d, w, h, depth))
  const span = (name: Surface, x: number, w: number, bottom: number, top: number, front: number, rear: number) =>
    box(name, x, (bottom + top) / 2, (front + rear) / 2, w, top - bottom, rear - front)
  const beam = (name: Surface, a: Point, b: Point, w: number, h = w) => member(name, frame.beam(a, b, w, h))
  const prism = (name: Surface, outline: Parameters<typeof frame.prism>[0], x: number, w: number) =>
    add(name, frame.prism(outline, x, w))
  return { solids, boxes, add, box, span, beam, prism }
}

export type SlaviaMainParts = ReturnType<typeof slaviaMainParts>

function canopy(parts: SlaviaMainParts) {
  const { prism, span, box } = parts
  const yAt = (d: number) => noseY + (rearY - noseY) * (d - roofFront) / (roofBack - roofFront)
  prism('roof', [[roofFront, noseY], [roofBack, rearY], [roofBack, soffit], [roofFront, noseY - 0.2]], left, width)
  prism('soffit', [[roofFront + 0.1, yAt(roofFront + 0.1) - 0.19], [roofBack - 0.12, yAt(roofBack - 0.12) - 0.19],
    [roofBack - 0.12, yAt(roofBack - 0.12) - 0.25], [roofFront + 0.1, yAt(roofFront + 0.1) - 0.25]], left, width)
  box('roof', center, noseY - 0.1, roofFront, width, 0.29, 0.16)

  for (let i = 0; i <= bayCount; i++) {
    const x = bayX(i)
    const edge = i === 0 || i === bayCount
    const w = edge ? wall : 0.34
    const at = edge ? (i === 0 ? x : x - w) : x - w / 2
    // a tapered cantilever flares where it bends down into the rear pier
    const knee = rearWalk - 2.4
    prism(edge ? 'facade' : 'steel', [
      [roofFront + 0.13, yAt(roofFront + 0.13) - 0.17], [roofBack - 0.1, yAt(roofBack - 0.1) - 0.17],
      [roofBack - 0.1, soffit - 0.57], [rearWalk + 0.3, upperEdge + 0.12],
      [rearWalk - 0.35, upperEdge + 0.12], [rearWalk - 0.64, upperEdge + 1.52],
      [rearWalk - 1.28, yAt(rearWalk) - 1.03], [knee, yAt(knee) - 0.62], [roofFront + 0.13, noseY - 0.37],
    ], at, w)
  }

  span('concrete', center, width, upperEdge - upper.fascia, upperEdge, tierBack(upper), rearWalk + 0.2)
  span('concrete', center, width - 2 * wall, upperEdge, upperEdge + 0.84, rearWalk + 0.015, rearWalk + 0.29)
  for (let i = 0; i < bayCount; i++) {
    const x = bayX(i + 0.5)
    const w = bay - 0.44
    const bottom = upperEdge + 0.84
    const top = yAt(rearWalk) - 0.35
    span('window', x, w, bottom, top, rearWalk + 0.035, rearWalk + 0.1)
    for (const offset of [-w / 2, 0, w / 2]) span('mullion', x + offset, 0.048, bottom, top, rearWalk, rearWalk + 0.065)
    for (const y of [bottom, top]) box('mullion', x, y, rearWalk + 0.024, w, 0.055, 0.064)
  }
  box('ribbon', center, upperEdge + 0.45, rearWalk - 0.025, width * 0.26, 0.42, RIBBON.depth)

  const upperFront = tierFront(upper)
  const outerFace = 0.025
  for (const x of [left - outerFace, right - wall + outerFace]) {
    prism('facade', [[upperFront, 0], [street, 0], [street, soffit], [rearWalk + 0.15, yAt(rearWalk) - 0.6],
      [rearWalk + 0.15, upperEdge + 0.6], [tierBack(upper), upperEdge + 0.48], [upperFront, upper.h0 + 0.62]], x, wall)
  }
}

function exterior(parts: SlaviaMainParts) {
  const { span, box } = parts
  span('facade', center, width, fasciaBottom, soffit, street - windowInset, street)
  span('facade', center, width, 2.34, windowSill, street - windowInset, street)
  span('plinth', center, width, 0, 0.27, street - windowInset, street)
  span('paving', center, width + 3.2, -0.035, 0.045, street - 0.05, street + gateDepth + 0.3)
  for (let i = 0; i <= bayCount; i++) {
    const w = i === 0 || i === bayCount ? wall : 0.36
    const x = Math.min(right - w / 2, Math.max(left + w / 2, bayX(i)))
    span('facade', x, w, windowSill, fasciaBottom, street - windowInset, street)
    span('plinth', x, w, 0.27, 2.34, street - windowInset, street - 0.08)
  }
  for (let i = 0; i < bayCount; i++) {
    const x = bayX(i + 0.5)
    const w = bay - 0.36
    const top = fasciaBottom - 1.55
    const plane = street - windowInset
    span('window', x, w, windowSill, top, plane - 0.04, plane)
    span(i % 2 ? 'facade' : 'plinth', x, w, top, fasciaBottom, plane - 0.10, plane - 0.02)
    for (const s of [-0.5, 0.14, 0.5]) span('mullion', x + w * s, 0.045, windowSill, top, plane, plane + 0.022)
    for (const t of [0, 0.08, 0.34, 0.43, 0.7, 0.78, 1]) {
      box('mullion', x, windowSill + (top - windowSill) * t, plane + 0.015, w, 0.043, 0.04)
    }

    const entry = i < 3 || Math.abs(i + 0.5 - bayCount / 2) < 2 || i >= bayCount - 3
    span(entry ? 'window' : 'plinth', x, w, 0.27, 2.34, plane - 0.06, plane)
    if (entry) {
      for (const offset of [-w / 2, 0, w / 2]) span('mullion', x + offset, 0.055, 0.27, 2.34, plane, plane + 0.03)
      box('mullion', x, 1.98, plane + 0.02, w, 0.06, 0.05)
    }
    if (i % 3 === 1) {
      const edge = x - w * 0.28
      box('mullion', edge, windowSill + 0.43, plane + 0.18, 0.56, 0.78, 0.36)
      for (const y of [windowSill + 0.28, windowSill + 0.58]) {
        for (let j = -2; j <= 2; j++) box('steel', edge, y + j * 0.041, plane + 0.365, 0.33, 0.018, 0.018)
      }
    }
  }

  const gateWidth = width + 2.4
  const gates = 14
  const spacing = gateWidth / gates
  const gateLine = street + gateDepth
  for (let i = 0; i <= gates; i++) {
    const x = center - gateWidth / 2 + i * spacing
    span('steel', x, 0.09, 0.045, 1.96, gateLine - 0.045, gateLine + 0.045)
    if (i === gates) break
    for (const y of [0.19, 1.82]) box('steel', x + spacing / 2, y, gateLine, spacing - 0.09, 0.055, 0.05)
    for (let j = 1; j < 20; j++) box('steel', x + spacing * j / 20, 1.005, gateLine, 0.026, 1.62, 0.032)
  }
}

export function buildSlaviaBuilding(parts: SlaviaMainParts) {
  canopy(parts)
  exterior(parts)
  const lettering = new PlaneGeometry(width, soffit - fasciaBottom).rotateY(Math.PI)
    .translate(center, (soffit + fasciaBottom) / 2, SLAVIA_MAIN.buildingBack - 0.015)
  const crest = new PlaneGeometry(1.38, 1.38).rotateY(Math.PI)
    .translate(center, crestY, SLAVIA_MAIN.buildingBack - 0.017)
  return { lettering, crest }
}

export function slaviaFasciaText() {
  return paint(2048, 128, (g) => {
    g.fillStyle = '#303137'
    g.font = '700 84px Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    Array.from('СЛАВИЯ').forEach((letter, i) => g.fillText(letter, 1024 + (i - 2.5) * 167, 69))
  })
}

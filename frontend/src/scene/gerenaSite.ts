import { ambulanceBay, cornerStand } from '../demo/georgiAsparuhov'
import { pathPoint, slotLength, tierBack, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import type { Path } from './band'

const { shape } = stadium

/** where the painted ground texture reaches, in metres across, and its pixels per metre */
export const GROUND = { size: 264, px: 8 }

// degrees round the north-east bend from the straight next to the main stand
const turn = (degrees: number) => degrees / 90
/** the seated corner: a small blue block, then a grey one twice as wide */
export const CORNER = { s0: turn(51), mid: turn(61), s1: turn(81) }

/** the perimeter fence and the ring road outside it, as radii round the bends */
export const RING = { fence: shape.r0 + 36, road: [shape.r0 + 37, shape.r0 + 44.5] as const }
const FENCE_D = RING.fence - shape.r0

/** where the grass behind the stands meets the ground: just under the paving, then a little further so rounding cannot lift it */
const toe = (d: number): [number, number][] => [[d, -0.3], [d + 2, -0.3]]

// the grass embankment round the north end: (distance behind the front line, height). its plateau carries the scoreboard, level with the top row of the corner stand
const PLATEAU_Y = tierTop(cornerStand)
export const BANK: [d: number, y: number][] = [[0, 0], [4, 1.6], [11, PLATEAU_Y * 0.46], [17, PLATEAU_Y * 0.81], [21, PLATEAU_Y], [28, PLATEAU_Y], ...toe(35.5)]
export const PLATEAU = { from: 21, to: 28, y: PLATEAU_Y }
/** the bank beside the corner stand: already at the plateau's height where the stand's back is */
export const SHOULDER: [number, number][] = [[0, 0], [4, 1.6], [11, PLATEAU_Y * 0.55], [tierBack(cornerStand), PLATEAU_Y], [PLATEAU.to, PLATEAU_Y], ...toe(35.5)]

export const CREST = { width: 16.4, d: [3.6, 18.5] as const }
/** the club-blue hoarding along the foot of the bank, from G's last row round to the main terraces */
export const HOARDING = { height: 1.1, tile: 6, off: 0.3, blue: '#1d3c9e', segs: [{ slot: 'NE' as const, s0: CORNER.s1, s1: 1 }, { slot: 'SE' as const, s0: 0, s1: ambulanceBay.s0 }] }

/** the narrow grass strip behind a terrace: level with the top row, then steeply down to the ground */
export const bermProfile = (back: number, top: number): [number, number][] => [[back, top], [back + 1, top], ...toe(back + 8)]
/** the strip's wider shoulder that the kiosk stands on */
export const padProfile = (back: number, top: number): [number, number][] => [[back, top], [back + 5, top], ...toe(back + 9.5)]
/** behind the seated corner: the path at the top row's height, then the slope */
export const cornerBerm: [number, number][] = [[tierBack(cornerStand), PLATEAU_Y], [22, PLATEAU_Y], ...toe(30)]

/** height of a piecewise-linear profile with its corners rounded */
export function profileY(profile: [number, number][], d: number, round = 1.6) {
  const at = (q: number) => {
    const c = Math.min(Math.max(q, profile[0][0]), profile[profile.length - 1][0])
    const i = Math.max(1, profile.findIndex(([x]) => c <= x))
    const [[d0, y0], [d1, y1]] = [profile[i - 1], profile[i]]
    return y0 + ((y1 - y0) * (c - d0)) / (d1 - d0)
  }
  return (at(d - round) + 2 * at(d) + at(d + round)) / 4
}

const ringPoints = (slot: SlotId, s0: number, s1: number, step = 1.2): [number, number][] => {
  const n = Math.max(1, Math.ceil((slotLength(shape, slot, FENCE_D) * (s1 - s0)) / step))
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = pathPoint(shape, slot, s0 + ((s1 - s0) * i) / n, FENCE_D)
    return [p.x, p.z]
  })
}

// the fence leaves the main stand just inside its end walls and runs round the bend, the old stands and the other bend
const half = shape.northHalfLength ?? shape.a
const reachX = half - 2
const sEnd = Math.asin((reachX - shape.a) / RING.fence) / (Math.PI / 2)
const mainTiers = stadium.blocks.filter((b) => b.slot === 'N').map((b) => b.profile)
const mainFront = -(Math.max(...mainTiers.map(tierBack)) + shape.r0 + 13.2)

/** the whole fence as one dense polyline, from the main stand's north-east end to its south-west end */
const ring: [number, number][] = [
  [reachX + 1, mainFront],
  ...ringPoints('NE', sEnd, 1),
  ...ringPoints('SE', 0, 1).slice(1),
  ...ringPoints('S', 0, 1).slice(1),
  // the south-west bend runs on past its slot to the main stand's other end
  ...ringPoints('SW', 0, 2 - sEnd).slice(1),
  [-reachX - 1, mainFront],
]

const BAY_GATE: [SlotId, number] = ['SE', (ambulanceBay.s0 + ambulanceBay.s1) / 2]
const GATE_AT: [SlotId, number][] = [['SW', 0.67], ['SW', 1.33], ['S', 0.125], ['S', 0.5], ['S', 0.875], BAY_GATE, ['NE', 0.55]]
export const GATE_GAP = 11

/** gate centres on the fence, facing outwards. the ambulance's is left open */
export const GATES = GATE_AT.map((gate) => {
  const p = pathPoint(shape, gate[0], gate[1], FENCE_D)
  return { x: p.x, z: p.z, rot: Math.atan2(p.nx, p.nz), open: gate === BAY_GATE }
})

/** the fence in runs between the gates */
export const FENCE: Path[] = (() => {
  const runs: Path[] = [[]]
  for (const [x, z] of ring) {
    if (GATES.some((g) => Math.hypot(g.x - x, g.z - z) < GATE_GAP / 2)) {
      if (runs[runs.length - 1].length) runs.push([])
    } else runs[runs.length - 1].push([x, z])
  }
  return runs.filter((r) => r.length > 1)
})()


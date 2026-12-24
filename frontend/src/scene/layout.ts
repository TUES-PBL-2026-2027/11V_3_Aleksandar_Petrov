import { COLORS } from '../colors'
import { PARAPET, PITCH, SLOTS, isCorner, pathPoint, slotAt, slotLength, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { Block, SlotId, TierProfile } from '../stadium/types'
import { stadium } from '../store'
import type { Cut } from './band'

const custom = stadium.dressing ?? {}
const { shape, roof, blocks } = stadium
export const nationalStadium = stadium.id === 'vasil-levski'
export const koleja = stadium.id === 'hristo-botev'
export const openAir = !!custom.openAir
export const ownFence = !!custom.ownFence
/** the old track apron of gerena: an open walk out of the stand, dugouts set this far from the touchline, technical areas ending on the asphalt */
export const apron = custom.dugoutSetback ? { dugoutSetback: custom.dugoutSetback, y: -0.2 } : null
const clubBlue = '#1d3c9e'
const aisle = custom.look?.aisle ?? (nationalStadium ? '#aa8d43' : koleja ? '#e0ac18' : openAir ? '#f2c300' : COLORS.nosing)
/** colours and finishes of the shared scenery */
export const look = {
  bareWalls: openAir,
  weathered: openAir,
  trim: koleja ? '#1b1d22' : '#89939e',
  club: nationalStadium ? '#aa8d43' : openAir ? clubBlue : '#c4202a',
  screen: nationalStadium ? '#0072bc' : koleja ? '#231d0e' : openAir ? clubBlue : undefined,
  seats: undefined,
  concrete: undefined,
  boardBack: '#0b0d10',
  shelter: apron ? { color: '#1d3f98', opacity: 1 } : { color: '#a9c3d4', opacity: 0.2 },
  ...custom.look,
  aisle: (slot: SlotId) => (typeof aisle === 'string' ? aisle : aisle[slot] ?? COLORS.nosing),
}

const profilesOf = (slot: SlotId) => blocks.filter((b) => b.slot === slot).map((b) => b.profile)
/** the terrace whose front row is nearest the pitch on a slot */
export const frontOf = (slot: SlotId) => profilesOf(slot).reduce((m, p) => (p.d0 < m.d0 ? p : m))
/** the terrace reaching furthest back, which sets the rear wall under the roof */
export const rear = blocks.reduce<TierProfile>((m, b) => (tierBack(b.profile) > tierBack(m) ? b.profile : m), blocks[0].profile)

// the roof deck, its edge and the rear wall closing the gap between the top row and the roof
export const DECK = 0.32
export const FASCIA_DROP = 0.55
export const deckUnderside = (d: number) => roof.hInner - DECK + (roof.hOuter - roof.hInner) * (d - roof.inner) / (roof.outer - roof.inner)
export const WALL = { face: tierBack(rear) + PARAPET.thick, thick: 0.45, plinth: 2.4 }
export const parapetTop = tierTop(rear) + PARAPET.height
export const ledgeTop = parapetTop + WALL.plinth + 0.14

// the hospitality stand has glazing instead of the ribbon screen, the tunnel on its straight side and gates opposite
export const boxSlots = SLOTS.filter((s) => blocks.some((b) => b.standId === (custom.boxStand ?? 'A') && b.slot === s))
export const ribbonSlots = nationalStadium ? [] : custom.ribbonSlots ?? SLOTS.filter((s) => !boxSlots.includes(s))
export const videoCorners = (custom.videoCorners ?? ['NE', 'SW']).filter((s) => isCorner(s) && (koleja || ribbonSlots.includes(s)))
export const tunnelSlot = custom.tunnelSlot ?? boxSlots.find((s) => !isCorner(s))
/** where a box slot stacks two terraces, the hospitality level fills the gap between them */
export const boxDecks = new Map<SlotId, { lower: TierProfile; upper: TierProfile }>(boxSlots.flatMap((slot) => {
  const lower = frontOf(slot)
  const elevated = profilesOf(slot).filter((p) => p.d0 > lower.d0)
  const upper = nationalStadium
    ? elevated.reduce<TierProfile | undefined>((m, p) => !m || p.d0 < m.d0 ? p : m, undefined) ?? lower
    : elevated.reduce((m, p) => p.d0 > m.d0 ? p : m, lower)
  return lower === upper ? [] : [[slot, { lower, upper }] as const]
}))

// the ribbon hangs from the roof's inner edge, under its fascia and clear of the underside members; further back it would hide behind the edge from the seats
const ribbonTop = roof.hInner - FASCIA_DROP - 0.25
export const RIBBON = { d: roof.inner, top: ribbonTop, bottom: ribbonTop - 2.7, depth: 0.18 }
export const VIDEO = koleja ? { width: 10.5, height: 5.6 } : { width: 6, height: 3.5 }

// the old track apron starts three metres beyond the pitch
export const TURF: NonNullable<typeof custom.turf> = custom.turf ?? (openAir ? { x: PITCH.length / 2 + 3, z: PITCH.width / 2 + (nationalStadium ? 2.5 : 3) } : {
  x: shape.a + shape.r0 + Math.max(frontOf('E').d0, frontOf('W').d0),
  z: shape.b + shape.r0 + Math.max(frontOf('N').d0, frontOf('S').d0),
})
const gap = openAir ? shape.b + shape.r0 + tierFront(frontOf('N')) - PITCH.width / 2 : Math.min(shape.a + shape.r0 + frontOf('E').d0 - PITCH.length / 2, shape.b + shape.r0 + frontOf('N').d0 - PITCH.width / 2)
const boardsOff = custom.boardsOff ?? (nationalStadium ? 2.5 : Math.min(5.5, Math.max(1, gap - 2)))
export const BOARDS = { off: boardsOff, ends: custom.boardsEnds ?? boardsOff, height: nationalStadium ? 0.9 : 1, depth: 0.14 }

export const TUNNEL_WIDTH = 4.6
export const GATE_WIDTH = 2.4
/** distance from the front wall of a straight slot to the pitch line in front of it */
export const toLine = (slot: SlotId) => (slot === 'N' || slot === 'S' ? shape.b + shape.r0 - PITCH.width / 2 : shape.a + shape.r0 - PITCH.length / 2) + tierFront(frontOf(slot))
const across: SlotId = tunnelSlot === 'N' ? 'S' : 'N'
const gates = custom.gates ?? [{ slot: across, s: 0.15 }, { slot: across, s: 0.4 }]
export const GATES: Cut[] = gates.map((g) => ({ ...g, width: GATE_WIDTH }))
/** where the players come out of a notch in the terrace, its width at the front wall; the stadium's own scenery builds the way out */
const notched = blocks.filter((b) => b.slot === tunnelSlot && b.cutouts?.some((c) => c.open))
const notch = notched.length
  ? (Math.max(...notched.flatMap((b) => b.cutouts!.map((c) => c.s1))) - Math.min(...notched.flatMap((b) => b.cutouts!.map((c) => c.s0)))) * slotLength(shape, notched[0].slot, notched[0].profile.d0)
  : undefined
export const TUNNEL: Cut[] = tunnelSlot ? [{ slot: tunnelSlot, s: 0.5, width: notch ?? TUNNEL_WIDTH }] : []
const cutSpec = custom.trackCut
const cutBlock = cutSpec && blocks.find((b) => b.id === cutSpec.block)
export const trackCutSteps = cutSpec && cutBlock ? [3, 2, 1].map((rows, i) => {
  const at = (k: number) => cutBlock.s0 + (cutBlock.s1 - cutBlock.s0) * (cutSpec.from + k * cutSpec.step)
  return { rows, s0: at(i), s1: at(i + 1) }
}) : []
export const trackCut = cutBlock && {
  block: cutBlock.id,
  slot: cutBlock.slot,
  s0: trackCutSteps[0].s0,
  s1: trackCutSteps[trackCutSteps.length - 1].s1,
  profile: cutBlock.profile,
}
export const serviceWidth = 14
export const serviceDepth = 12
export const frontRecesses: Cut[] = nationalStadium ? [
  { slot: 'S', s: 0.5, width: serviceWidth },
  ...(trackCut ? [{
    slot: trackCut.slot, s: (trackCut.s0 + trackCut.s1) / 2,
    width: (trackCut.s1 - trackCut.s0) * slotLength(shape, trackCut.slot, -0.3),
  }] : []),
] : []
export const GOAL_GAPS: Cut[] = (['E', 'W'] as const).map((slot) => ({ slot, s: 0.5, width: 16 }))

/** the front of a stand as a frame: x runs along the wall, z from the wall face towards the pitch */
const frameOf = (slot: SlotId) => {
  const front = frontOf(slot)
  const p = pathPoint(shape, slot, slotAt(shape, slot, 0), tierFront(front))
  const rot = Math.atan2(-p.nx, -p.nz)
  const [cos, sin] = [Math.cos(rot), Math.sin(rot)]
  const line = toLine(slot) + (shape.centerZ ?? 0) * p.nz
  const toWorld = (x: number, z: number): [number, number] => [p.x + x * cos + z * sin, p.z - x * sin + z * cos]
  return { slot, front, p, rot, toLine: line, toBoards: line - BOARDS.off, toWorld }
}
/** the stand with the players' tunnel, and the one the team shelters stand in front of */
export const SIDE = tunnelSlot ? frameOf(tunnelSlot) : null
export const BENCH_SIDE = custom.dugoutSlot ? frameOf(custom.dugoutSlot) : SIDE

// on the national stadium the dugouts flank the tunnel between the front wall and the outer lane
export const DUGOUT = { length: nationalStadium ? 7.5 : custom.dugoutLength ?? 8, depth: 1.6, from: nationalStadium ? TUNNEL_WIDTH / 2 + 1.2 : custom.dugoutFrom ?? 6.5, seats: custom.dugoutSeats ?? { rows: nationalStadium ? 1 : 2, pitch: 0.56 } }
const BENCH = { back: 0.6, gap: 0.1, area: 1, clear: 0.2 }
/** the national stadium's eight lanes run concentric with the bowl, behind a run-off as deep as a bench and its technical area */
export const DUGOUT_ROOF = { back: nationalStadium ? 2 : 2.3, lip: 1.55, over: 0.3 }
export function dugoutRoofProfile(depth: number) {
  const { back, lip, over } = DUGOUT_ROOF
  return Array.from({ length: 11 }, (_, i) => {
    const t = i / 10
    return [t * (depth + over), lip + (back - lip) * (1 - t) ** 2] as const
  })
}

export const NATIONAL_TRACK = { lanes: 8, width: 1.22, runoff: BENCH.back + DUGOUT.depth + BENCH.gap + BENCH.area + BENCH.clear }

// a real opening in the wall below the first row, with a lintel above it; the covered walkway runs out of it to the pitch
export const TUNNEL_OPENING = SIDE && !notch ? { width: TUNNEL_WIDTH - 0.7, height: Math.min(2.6, SIDE.front.h0, SIDE.front.fascia) - 0.2 } : null
export const WALKWAY = SIDE && { width: nationalStadium ? 4 : 3.4, length: nationalStadium ? NATIONAL_TRACK.runoff - 0.1 : SIDE.toLine - 2.4 }
export const tunnelHole = (b: Block) => {
  if (!SIDE || !TUNNEL_OPENING || b.slot !== SIDE.slot || b.profile !== SIDE.front) return null
  const h = TUNNEL_OPENING.width / 2 / slotLength(shape, SIDE.slot, SIDE.front.d0)
  return 0.5 - h < b.s1 && 0.5 + h > b.s0 ? { s0: 0.5 - h, s1: 0.5 + h, top: TUNNEL_OPENING.height } : null
}

const dugoutLength = BENCH_SIDE ? Math.min(DUGOUT.length, slotLength(shape, BENCH_SIDE.slot, 0) / 2 - 3 - DUGOUT.from) : 0
export const DUGOUTS = BENCH_SIDE && dugoutLength >= 3 ? [-1, 1].map((side) => {
  const front = nationalStadium ? BENCH.back + DUGOUT.depth : apron ? BENCH_SIDE.toLine - apron.dugoutSetback : BENCH_SIDE.toBoards
  const [near, far] = [DUGOUT.from, DUGOUT.from + dugoutLength].map((x) => x * side)
  return { side, near, far, length: dugoutLength, centre: (near + far) / 2, front, back: Math.max(0.6, front - DUGOUT.depth) }
}) : []
export const TECH_AREAS = BENCH_SIDE ? DUGOUTS.map(({ near, far, front }) => {
  const start = nationalStadium ? front + BENCH.gap : front
  // on the apron the lines stop just short of the grass and are only as wide as the shelter
  const edge = nationalStadium ? start + BENCH.area : apron ? BENCH_SIDE.toLine - (TURF.z - PITCH.width / 2) - 0.1 : BENCH_SIDE.toLine - 1
  const side = apron ? 0 : 1
  const [x0, x1] = [near - side * Math.sign(near), far + side * Math.sign(far)]
  return [[x0, start], [x0, edge], [x1, edge], [x1, start]].map(([x, z]) => BENCH_SIDE.toWorld(x, z))
}) : []
export const FOURTH_OFFICIAL = BENCH_SIDE && custom.fourthOfficial !== false && {
  x: nationalStadium ? DUGOUT.from + dugoutLength + 2.2 : DUGOUT.from - 2.6,
  z: nationalStadium ? BENCH.back + DUGOUT.depth / 2 + 0.3 : BENCH_SIDE.toLine - (apron ? 7 : 2.2),
  width: 1.4,
}

// the boards stop for the tunnel, the technical zone, the gates and the goals
const techGap: Cut[] = BENCH_SIDE && DUGOUTS.length && !nationalStadium
  ? [{ slot: BENCH_SIDE.slot, s: slotAt(shape, BENCH_SIDE.slot, 0), width: 2 * (DUGOUT.from + dugoutLength) + 1 }, ...(BENCH_SIDE === SIDE ? [] : TUNNEL)]
  : TUNNEL
// the cuts are positions on the bowl ring but the boards run in a rectangle round the pitch, so each cut is moved to the same spot along its side
const boardCut = (c: Cut): Cut => {
  if (isCorner(c.slot)) return c
  const p = pathPoint(shape, c.slot, c.s, 0)
  const [hx, hz] = [PITCH.length / 2 + BOARDS.ends, PITCH.width / 2 + BOARDS.off]
  const s = { N: (p.x + hx) / (2 * hx), S: (hx - p.x) / (2 * hx), E: (p.z + hz) / (2 * hz), W: (hz - p.z) / (2 * hz) }[c.slot as 'N' | 'S' | 'E' | 'W']
  return { ...c, s }
}
// the steps down from a gate are a little wider than the gate
export const GATE_STEPS = GATE_WIDTH + 0.2
const endsHalf = custom.boardsEndsHalf
export const BOARD_GAPS: Cut[] = [...techGap, ...GATES.map((g) => ({ ...g, width: GATE_STEPS + 0.2 })), ...(endsHalf ? [] : GOAL_GAPS)].map(boardCut).concat(
  (custom.boardless ?? []).map((slot) => ({ slot, s: 0.5, width: 1000 })),
  endsHalf ? (['E', 'W'] as const).flatMap((slot) => [0, 1].map((s) => ({ slot, s, width: PITCH.width + 2 * (BOARDS.off - endsHalf) }))) : [],
)

// the first row's fascia is the perimeter wall; a steel and glass railing stands on its edge, open at the tunnel and the gates
export const barrier = (slot: SlotId) => {
  const { h0 } = frontOf(slot)
  return { d: tierFront(frontOf(slot)) - 0.3, base: h0, top: h0 + (nationalStadium ? 2.2 : 0.85), fascia: Math.min(h0, frontOf(slot).fascia) }
}

// the translucent strip along the roof's inner edge, and the deck height at distance d
export const STRIP = Math.min(8, (roof.outer - roof.inner) * 0.4)
export const deckTop = (d: number) => roof.hInner + (roof.hOuter - roof.hInner) * (d - roof.inner) / (roof.outer - roof.inner)

// the main entrance side: the tunnel's straight side, or the first hospitality slot
export const mainSlot = boxSlots.find((s) => !isCorner(s)) ?? boxSlots[0]

// the outer skin: a glazed ground floor, then a pillow of lamellas from its top up to the roof edge; the core wall closes the bowl behind it
export const CORE = WALL.face + WALL.thick
const skinTop = roof.hOuter + 0.4
const skinGround = 4.5
const skinBase = Math.max(CORE + 5, roof.outer - 4.5)
export const SKIN = {
  floor: -0.6, ground: skinGround, top: skinTop, lobby: 9, bulge: 0.2 * (skinTop - skinGround),
  glass: skinBase - 2.4, base: skinBase, edge: roof.outer + 0.2, porch: 2.2,
}
/** distance behind the front row line of the lamella pillow at height y */
export const facadeD = (y: number) => {
  const t = (y - SKIN.ground) / (SKIN.top - SKIN.ground)
  return SKIN.base + (SKIN.edge - SKIN.base) * t + SKIN.bulge * Math.sin(Math.PI * t ** 0.8)
}
/** how far out the pillow reaches at its widest */
export const FACADE_REACH = Math.max(...Array.from({ length: 41 }, (_, i) => facadeD(SKIN.ground + ((SKIN.top - SKIN.ground) * i) / 40)))
/** the glazed lobby on the main entrance side: width of the bay and the part of the slot it spans */
export const LOBBY = mainSlot && (() => {
  const width = Math.min(44, slotLength(shape, mainSlot, SKIN.glass) * 0.45)
  const half = width / 2 / slotLength(shape, mainSlot, SKIN.glass)
  return { slot: mainSlot, width, s0: 0.5 - half, s1: 0.5 + half, front: SKIN.glass + SKIN.porch }
})()

export const awayBlocks = blocks.filter((b) => custom.awayBlocks ? custom.awayBlocks.includes(b.id) : b.standId === 'B' && (b.label === '6' || b.label === '7'))

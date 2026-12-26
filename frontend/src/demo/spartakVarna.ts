import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt, tierBack } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

export const OFFSET = { main: -4.1, falcon: -2.85, guest: 2.85, far: 4.1 }

const RISE = 0.39
export const mainWing: TierProfile = { d0: OFFSET.main + 0.63, h0: 1, apron: 0.63, rows: 10, rowDepth: 0.92, rise: RISE, fascia: 1, aisle: 1.05, openBack: true }
/** the bare steps, a flat walkway in front of them; `offset` is one of OFFSET */
export const bareTerrace = (offset: number): TierProfile => ({
  d0: offset + 1.1, h0: 1, apron: 1.1, rows: 10, rowDepth: 0.9, rise: RISE, fascia: 1, aisle: 1, openBack: true, aislePaint: '#d8b818',
})
/** the officials' terrace: a wide low platform, then 8 rows between yellow stairs */
export const vipTerrace: TierProfile = {
  d0: OFFSET.main + 2, h0: 0.2, apron: 3.2, rows: 9, rowDepth: 0.9, rise: 0.42, fascia: 0.2, aisle: 2.1, openBack: true, aislePaint: '#d8b818',
}
export const farTerrace: TierProfile = { ...bareTerrace(OFFSET.far), aisle: 0.95, aislePaint: undefined }

// an oval bowl round a running track, lying off the pitch's middle: 45 m from halfway to Сектор А (-z), 53.2 m to the canopy (+z),
// 81.7 m to „Соколъ“ (+x), 87.4 m to the visitors (-x); measured on satellite, see memory/spartak-varna.md
const REAR_CORRECTION = 2
const shape: BowlShape = {
  a: 43.65, b: 8.2, r0: 40.9,
  bends: {
    NE: { x: 46.7, r0: 39.1 }, SE: { x: 35.9, r0: 41.7 },
    SW: { x: -34.35, r0: 48.95, backInset: { from: OFFSET.far, to: tierBack(farTerrace), metres: REAR_CORRECTION } },
    NW: { x: -42.25, r0: 49.25, backInset: { from: OFFSET.main, to: tierBack(farTerrace) - OFFSET.far + OFFSET.main, metres: REAR_CORRECTION } },
  },
}
/** in metres from halfway along x: the wings end at walls beside the officials' terrace, which the players' tunnel cuts in two */
export const MAIN = { wingLeft: -16.9, vipLeft: -14.9, tunnel: [-0.5, 1.9], vipRight: 16.1, wingRight: 21.2 } as const
/** the stairs of Сектор В, the last one ends the seats */
export const FAR_STAIRS = [30.5, 5.3, -6.2, -30.9]
/** where terraces begin and end on the bends, in degrees round the bend's centre: 0 is +x, 90 is +z */
export const BENDS = {
  wingLeft: 256.5, wingStair: 260.7, wingRight: -53.6,
  falconFrom: -43, falconStair: -15.1, falconStair2: 33.7, falconTo: 55,
  familyFrom: 63.1,
  guestFrom: 168.5, guestTo: 212.5,
}
const at = (slot: 'NE' | 'SE' | 'SW' | 'NW', degrees: number) => (degrees - { NE: -90, SE: 0, SW: 90, NW: 180 }[slot]) / 90

const BLUE = [0x1d4ed8, 0x2456dc, 0x1a49cc]
const WHITE = [0xe8ecf2, 0xdfe4ec, 0xf0f2f5]

// the seat letters, top row first; rows 3 to 10 have seats
const LETTERS: Record<string, string[]> = {
  'V-3': [
    '.....##........##...##.....########..######..',
    '..########.....##...##.....########..##...##.',
    '.##..##..##....##...##.....##........##...##.',
    '.##..##..##....######......##........#######.',
    '.##..##..##....######......##........#######.',
    '.##..##..##....##...##.....##........##...##.',
    '..########.....##....##....########..##...##.',
    '.....##........##....##....########..#######.',
  ],
  'V-5': [
    '.....##......#######.........##......#######.',
    '....###......##...##........###......##...##.',
    '..##.##......##...##......##.##......##...##.',
    '.##..##......#######.....##..##......#######.',
    '.....##......#######.........##......#######.',
    '.....##...........##.........##......##...##.',
    '.....##...........##.........##......##...##.',
    '.....##......#######.........##......#######.',
  ],
}
const TOP_ROW = 10
const SEAT = 0.5

const deck = (from: number, to: number, cuts: Cut[], profile: TierProfile, ends?: Deck['ends'], standingCapacity?: number): Deck =>
  ({ tier: 0, profile, priceFactor: 1, start: from, end: to, cuts, ends, standingCapacity })
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)
const falcon = bareTerrace(OFFSET.falcon)

export const spartakVarna: StadiumSpec = {
  id: 'spartak-varna',
  name: '„Спартак“',
  city: 'Варна',
  club: clubs.spartakVarna,
  seed: 1918,
  shape,
  roof: { inner: 5, outer: 19, hInner: 32, hOuter: 32 },
  tiers: [mainWing],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 12 },
    { id: 'VIP', within: 'A', price: 30 },
    { id: 'S', name: 'Трибуна „Соколъ“', price: 12 },
    { id: 'V', name: 'Сектор В', price: 12 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 12, guests: ['A-1', 'A-2'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [
      deck(0, at('NW', BENDS.guestTo), [['A', 2, 1]], bareTerrace(OFFSET.main), [0, 2], 640),
      deck(at('NW', BENDS.wingLeft), 1, [['A', 3, BENDS.wingStair - BENDS.wingLeft], ['A', 4, 270 - BENDS.wingStair]], mainWing, [0, 0]),
    ],
    N: [
      deck(0, north(MAIN.wingLeft), [['A', 5, 1]], mainWing, [0, 1.8]),
      deck(north(MAIN.vipLeft), north(MAIN.tunnel[0]), [['VIP', 1, 1]], vipTerrace),
      deck(north(MAIN.tunnel[1]), north(MAIN.vipRight), [['VIP', 2, 1]], vipTerrace),
      deck(north(MAIN.wingRight), 1, [['A', 6, 1]], mainWing, [1.8, undefined]),
    ],
    NE: [
      deck(0, at('NE', BENDS.wingRight), [['A', 7, 1]], mainWing, [undefined, 2]),
      deck(at('NE', BENDS.falconFrom), 1, [['S', 1, BENDS.falconStair - BENDS.falconFrom], ['S', 2, -BENDS.falconStair]], bareTerrace(OFFSET.main), [0, 0], 520),
    ],
    E: [deck(0, 1, [['S', 3, 1]], falcon, [0, undefined], 340)],
    SE: [
      deck(0, at('SE', BENDS.falconTo), [['S', 4, BENDS.falconStair2], ['S', 5, BENDS.falconTo - BENDS.falconStair2]], bareTerrace(OFFSET.far), [undefined, 0], 860),
      { ...deck(at('SE', BENDS.familyFrom), 1, [['V', 1, 1]], farTerrace, [2, 0]), seatJoin: 'end' },
    ],
    S: [
      { ...deck(0, south(FAR_STAIRS[0]), [['V', 2, 1]], farTerrace, [0, undefined]), seatJoin: 'start' },
      deck(south(FAR_STAIRS[0]), south(FAR_STAIRS[3]), FAR_STAIRS.slice(1).map((x, i): Cut => ['V', i + 3, FAR_STAIRS[i] - x]), farTerrace),
    ],
    SW: [deck(at('SW', BENDS.guestFrom), 1, [['A', 1, 1]], bareTerrace(OFFSET.far), [0, 0], 260)],
  },
  dressing: {
    awayFence: { kind: 'mesh', colour: '#22488a', front: 2.5, lead: 0.24, sides: [2, 2], gate: '#e3c23a', gateAt: 0.96 },
    signFaces: ['plain', 'condensed'],
    sectorCameraBounds: { x: [-82, 77], z: [-43, 51] },
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    dugoutSlot: 'S', dugoutLength: 11.6, dugoutFrom: 11.8, dugoutSeats: { rows: 1, pitch: 0.8 },
    boardsOff: 12, boardsEnds: 5, boardsEndsHalf: 34, boardless: ['N'], turf: { x: 55, z: 36 },
    look: {
      aisle: '#d2cfc6',
      bareWalls: true, weathered: false, concrete: '#fffaf0', boardBack: '#c4c8cc', trim: '#8b949c', club: '#1d4ed8', screen: '#1d4ed8',
      seats: { pad: '#1d4ed8', back: '#1a44b8' },
      shelter: { color: '#c9dcea', opacity: 0.18, clear: true, frame: '#1d4e9e' },
    },
  },
  soldOut: ['A-5', 'V-4'],
  // the lowest step of the wings and the officials' terrace is a walkway, on Сектор В the lowest two
  omitSeat: ({ stand, row }) => (stand === 'V' ? row <= 2 : (stand === 'A' || stand === 'VIP') && row === 1),
  paint: ({ stand, row, along, blockId, blockPosition, rand }) => {
    const pick = (shades: number[]) => shades[Math.floor(rand() * shades.length)]
    if (stand === 'VIP') return pick(row > 6 ? WHITE : BLUE)
    const letters = LETTERS[blockId]?.[TOP_ROW - row]
    if (letters) {
      const i = blockId === 'V-3' ? 0 : 2
      const middle = -(FAR_STAIRS[i] + FAR_STAIRS[i + 1]) / 2
      return pick(letters[Math.floor((along - middle) / SEAT + letters.length / 2 + 0.01)] === '#' ? WHITE : BLUE)
    }
    // two white chairs close every row at the outer ends
    const edge = blockId === 'A-7' ? blockPosition > 0.9 : blockId === 'V-1' ? blockPosition < 0.13 : blockId === 'A-3' && blockPosition < 0.3
    return pick(edge ? WHITE : BLUE)
  },
}

import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import type { TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// Stadion Hristo Botev ("Koleja", Plovdiv): rebuilt 2023-2026, numbers from memory/hristo-botev.md and OSM
const MAIN: TierProfile = { d0: 0, h0: 1.7, rows: 24, rowDepth: 0.84, rise: 0.48, fascia: 1.7 }
const A_LOWER: TierProfile = { d0: 0, h0: 1.7, rows: 15, rowDepth: 0.84, rise: 0.48, fascia: 1.7 }
const A_VIP: TierProfile = { d0: 14.4, h0: 9.8, rows: 6, rowDepth: 0.92, rise: 0.54, fascia: 1.4 }

const YELLOW = [0xee9a00, 0xe69200, 0xf2a000]
const BLACK = 0x1a1c20
const RED = 0xa81d22

type Shape = [color: number, ...points: [x: number, y: number][]]

// mosaics traced from the photos after rectifying the stand; a later shape paints over an earlier one

// East stand „БОТЕВ 1912“, 16 px per metre across the 100 m stand, 20 px per row, front row at y = 480
const EAST_LETTERS: Shape[] = [
  // Б, moved 3.5 m left of its real place so our aisle does not split it
  [BLACK, [152, 48], [255, 48], [255, 112], [192, 112], [192, 165], [232, 165], [258, 200], [258, 355], [232, 385], [152, 385]],
  [YELLOW[0], [192, 225], [220, 225], [220, 325], [192, 325]],
  // О
  [BLACK, [395, 48], [445, 48], [470, 100], [462, 340], [435, 390], [390, 390], [366, 340], [372, 100]],
  [YELLOW[0], [408, 112], [430, 112], [428, 325], [406, 325]],
  // Т
  [BLACK, [566, 48], [657, 48], [657, 112], [630, 112], [628, 382], [588, 382], [590, 112], [566, 112]],
  // Е
  [BLACK, [714, 48], [772, 48], [772, 110], [752, 110], [752, 190], [772, 190], [772, 235], [752, 235], [752, 320], [775, 320], [775, 380], [714, 380]],
  // В
  [BLACK, [890, 48], [965, 48], [978, 80], [978, 175], [962, 210], [982, 245], [985, 340], [965, 378], [890, 378]],
  [YELLOW[0], [933, 110], [947, 110], [947, 180], [933, 180]],
  [YELLOW[0], [933, 250], [950, 250], [950, 320], [933, 320]],
  // 1 9 1 2
  [BLACK, [1205, 95], [1225, 48], [1245, 48], [1262, 375], [1228, 375], [1220, 120], [1205, 130]],
  [BLACK, [1282, 48], [1335, 48], [1352, 90], [1358, 340], [1335, 375], [1295, 375], [1290, 320], [1322, 318], [1320, 250], [1285, 245], [1272, 200], [1270, 90]],
  [YELLOW[0], [1304, 110], [1320, 110], [1320, 195], [1304, 195]],
  [BLACK, [1370, 95], [1390, 48], [1410, 48], [1430, 372], [1397, 372], [1385, 120], [1370, 130]],
  [BLACK, [1462, 80], [1480, 48], [1515, 48], [1532, 90], [1532, 160], [1500, 320], [1555, 320], [1555, 372], [1462, 372], [1462, 320], [1500, 150], [1500, 110], [1490, 110], [1488, 140], [1462, 140]],
]

// South stand Bultras crest, 20 px per metre from 23 m left of the goal, 20 px per row, front row at y = 480
const SOUTH_CREST: Shape[] = [
  [BLACK, [80, 0], [855, 0], [855, 480], [15, 480]],
  // laurel wreath
  [YELLOW[0], [190, 25], [250, 25], [240, 70], [190, 100], [150, 160], [135, 230], [150, 290], [190, 370], [230, 420], [230, 455], [180, 420], [130, 350], [95, 280], [90, 230], [110, 160], [150, 90]],
  [YELLOW[0], [695, 25], [730, 25], [780, 80], [825, 160], [840, 250], [820, 330], [770, 390], [720, 440], [690, 450], [690, 390], [740, 340], [780, 280], [790, 220], [770, 140], [730, 80]],
  [YELLOW[0], [250, 390], [330, 430], [420, 450], [480, 445], [480, 478], [330, 472], [250, 435]],
  [YELLOW[0], [490, 420], [570, 405], [660, 375], [660, 425], [570, 455], [490, 455]],
  // shield, its black field and the red emblem
  [YELLOW[0], [368, 48], [590, 52], [590, 130], [575, 260], [550, 320], [480, 375], [420, 380], [370, 340], [345, 290], [370, 200]],
  [BLACK, [378, 75], [505, 75], [505, 140], [552, 160], [555, 290], [530, 330], [470, 355], [420, 355], [375, 310], [368, 270], [390, 200]],
  [RED, [395, 115], [455, 100], [535, 115], [545, 185], [495, 210], [480, 235], [530, 250], [540, 320], [430, 325], [385, 320], [390, 200]],
  [YELLOW[0], [435, 180], [492, 175], [490, 215], [455, 260], [450, 290], [500, 270], [495, 295], [425, 315], [430, 260], [465, 215], [435, 215]],
]

/** the colour the mosaic puts at x px across, in the middle of a row */
function mosaic(shapes: Shape[], x: number, row: number) {
  const y = 480 - (row - 0.5) * 20
  let hit: number | null = null
  for (const [color, ...points] of shapes) {
    let inside = false
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length]
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside
    })
    if (inside) hit = color
  }
  return hit
}

const deck = (cuts: Cut[], vomitories: Deck['vomitories'], tier = 0, priceFactor = 1): Deck[] => [
  { tier, priceFactor, cuts, vomitories },
]

export const hristoBotev: StadiumSpec = {
  id: 'hristo-botev',
  name: '„Христо Ботев“',
  city: 'Пловдив',
  seed: 1912,
  club: clubs.botevPlovdiv,
  // tight English-style closed bowl: 9.5 m behind goals, 8 m behind touchlines, 12 m corner radius
  shape: { a: 50, b: 30, r0: 12 },
  roof: { inner: -0.5, outer: 25.5, hInner: 18.8, hOuter: 21.8 },
  tiers: [MAIN, A_LOWER, A_VIP],
  seatWidth: 0.5,
  stands: [
    { id: 'A', name: 'Централна трибуна', price: 15 },
    { id: 'VIP', within: 'A', price: 50 },
    { id: 'V', name: 'Трибуна Изток', price: 12 },
    { id: 'B', name: 'Трибуна Юг', price: 10 },
    { id: 'G', name: 'Трибуна Север', price: 10 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 10, guests: ['G-7', 'G-8'] },
  ],
  // N (-Z) = West/Central Stand (A), S (+Z) = East Stand (V), E (+X) = North Stand (G), W (-X) = South Stand (B)
  // SE (+X, +Z) = real NE corner = fenced Away Sector (G-7, G-8)
  ring: {
    N: [
      { tier: 1, priceFactor: 1, vomitories: false, cuts: [
        ['A', 1, 1], ['A', 2, 1], ['A', 3, 1, true], ['A', 4, 1, true], ['A', 5, 1, true], ['A', 6, 1], ['A', 7, 1],
      ] },
      { tier: 2, priceFactor: 1.5, vomitories: false, cuts: [
        ['A', 8, 1], ['VIP', 1, 1.5, true], ['VIP', 2, 2, true], ['VIP', 3, 1.5, true], ['A', 9, 1],
      ] },
    ],
    NE: deck([['G', 1, 0.45], ['G', 2, 0.55]], [1]),
    E: deck([['G', 3, 1], ['G', 4, 1, true], ['G', 5, 1, true], ['G', 6, 1]], [1, 2, 3]),
    SE: deck([['G', 7, 0.55], ['G', 8, 0.45]], [1]),
    // entrances only between the letters: ours are wide enough to slice the Б and the 12
    S: deck([['V', 1, 1], ['V', 2, 1], ['V', 3, 1, true], ['V', 4, 1, true], ['V', 5, 1], ['V', 6, 1]], [2, 3, 4]),
    SW: deck([['B', 1, 0.45], ['B', 2, 0.55]], [1]),
    // no entrance at the middle of the stand: the real ones pass either side of the crest's shield
    W: deck([['B', 3, 1], ['B', 4, 1, true], ['B', 5, 1, true], ['B', 6, 1]], [1, 3]),
    NW: deck([['B', 7, 0.55], ['B', 8, 0.45]], [1]),
  },
  soldOut: ['A-1', 'B-8', 'G-5'],
  dressing: {
    awayFence: { kind: 'mesh', colour: '#b6bdc5', front: 2.2, sides: [2.4, 2.4] },
    signFaces: ['tall'],
    boxStand: 'A',
    tunnelSlot: 'N',
    ribbonSlots: [],
    videoCorners: ['NE', 'SW'],
    gates: [
      { slot: 'S', s: 0.25 }, { slot: 'S', s: 0.75 },
      { slot: 'W', s: 0.5 }, { slot: 'E', s: 0.5 },
    ],
    dugoutLength: 8,
  },
  ticketPrice: (stand, label, base) => {
    if (stand === 'VIP' && label === 2) return 75
    if (stand !== 'A') return base
    if (label === 4 || label === 8 || label === 9) return 25
    if (label === 3 || label === 5) return 20
    return 15
  },
  paint: ({ slot, blockId, row, along, rand }) => {
    if (blockId === 'VIP-2') return BLACK
    if (slot === 'S' || slot === 'W') {
      const m = slot === 'S' ? mosaic(EAST_LETTERS, (along + 50) * 16, row) : mosaic(SOUTH_CREST, (along + 23) * 20, row)
      if (m !== null && m !== YELLOW[0]) return m
    }
    // North Stand (E) features alternating vertical yellow and black stripes; away corner stays dark/black-accented
    if (slot === 'E') {
      const band = Math.floor((along + 32) / 3.6)
      if (band % 2 === 1 && row >= 3 && row <= 22) return BLACK
    }
    if (slot === 'SE' && row >= 4 && row <= 21) return BLACK
    return YELLOW[Math.floor(rand() * YELLOW.length)]
  },
}

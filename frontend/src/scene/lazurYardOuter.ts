import { TURNS } from '../demo/lazur'
import { degrees, EAST, GROUND, polar, tube } from './lazurYardKit'
import { uvOf } from './lazurYardTex'
import type { ClubBag, V } from './minyorClubKit'

/** the passage between the two halves of G: walls, canopy, open doors and the white tower over its outer end */
function gate(bag: ClubBag) {
  // inner face of each wall, and how fast the terrace's radial end runs away from the axis
  for (const [inner, slope] of [[-1.75, -Math.tan(TURNS.gateNorth * Math.PI / 180)], [2.5, Math.tan(TURNS.gateSouth * Math.PI / 180)]]) {
    const way = Math.sign(slope)
    const outer = (x: number) => (x - 30) * slope + way * 0.06
    const stops: [x: number, top: number][] = [[86.6, 2.5], [88.6, 2.6], [101.8, 8.4]]
    stops.slice(1).forEach(([x, top], i) => {
      const [px, ptop] = stops[i]
      bag.quad('cream', [px, GROUND, inner], [x, GROUND, inner], [x, top, inner], [px, ptop, inner])
      bag.quad('cream', [px, GROUND, outer(px)], [x, GROUND, outer(x)], [x, top, outer(x)], [px, ptop, outer(px)])
      bag.quad('trim', [px, ptop, inner], [x, top, inner], [x, top, outer(x)], [px, ptop, outer(px)])
    })
    bag.quad('cream', [86.6, GROUND, inner], [86.6, GROUND, outer(86.6)], [86.6, 2.5, outer(86.6)], [86.6, 2.5, inner])
    const face = inner - way * 0.02
    bag.quad('paint', [86.62, 0, face], [101.8, 0, face], [101.8, 1.9, face], [86.62, 1.9, face])
    for (let x = 90; x < 100; x += 1.3) bag.quad('dark', [x, 1.75, face - way * 0.01], [x + 0.6, 1.75, face - way * 0.01], [x + 0.6, 2.35, face - way * 0.01], [x, 2.35, face - way * 0.01])
    // the sheet metal door, swung out
    const hinge = inner + way * 0.05
    bag.beam('paint', [102.1, 1.75, hinge], [104.1, 1.75, hinge + way * 1.5], 0.1, 3.5)
    for (let k = 0.2; k < 1; k += 0.2) bag.beam('barrier', [102.1 + 2 * k, 0.1, hinge + way * 1.5 * k], [102.1 + 2 * k, 3.45, hinge + way * 1.5 * k], 0.16)
  }
  bag.quad('canopy', [94, 4.7, -1.75], [98, 6, -1.75], [98, 6, 2.5], [94, 4.7, 2.5])
  for (let z = -1.5; z < 2.4; z += 0.42) bag.beam('barrier', [94, 4.73, z], [98, 6.03, z], 0.07)

  for (const [z0, z1] of [[-3, -1.73], [2.48, 3.5]]) bag.box('cream', [100, (6.8 + GROUND) / 2, (z0 + z1) / 2], 3.96, 6.8 - GROUND, z1 - z0)
  bag.box('paint', [100, 7.4, 0.25], 4.1, 1.2, 6.6)
  bag.box('white', [100, 10, 0.25], 4, 4, 6.5)
  bag.box('trim', [100, 12.08, 0.25], 4.2, 0.16, 6.7)
  for (const x of [98, 102]) {
    for (let z = -3; z <= 3.5; z += 1.625) bag.beam('barrier', [x, 12, z], [x, 13, z], 0.07)
    bag.beam('barrier', [x, 13, -3], [x, 13, 3.5], 0.07)
  }
  for (const z of [-3, 3.5]) bag.beam('barrier', [98, 13, z], [102, 13, z], 0.07)
  bag.card('board', [97.97, 10, 0.25], 2.7, 2.7, -Math.PI / 2, uvOf('crest'))
  bag.card('board', [102.03, 10, 0.25], 2.7, 2.7, Math.PI / 2, uvOf('crest'))
}

/** the blue booth on the walk above G-3 */
function booth(bag: ClubBag) {
  const [r, y] = [EAST.back + 1, EAST.top]
  const [a, b] = [8, 8 + degrees(4, r)]
  bag.beam('paint', polar(EAST, r, a, y + 1.2), polar(EAST, r, b, y + 1.2), 1.9, 2.4)
  bag.beam('white', polar(EAST, r, a - 0.15, y + 2.48), polar(EAST, r, b + 0.15, y + 2.48), 2.2, 0.16)
  for (const k of [0.15, 0.58]) bag.beam('dark', polar(EAST, r - 0.96, a + (b - a) * k, y + 1.55), polar(EAST, r - 0.96, a + (b - a) * (k + 0.27), y + 1.55), 0.05, 0.85)
}

/** the video board behind the west curve: the screen itself is drawn by the component */
function board(bag: ClubBag) {
  bag.box('cream', [-108.6, (11.3 + GROUND) / 2, 3], 0.7, 11.3 - GROUND, 5)
  bag.box('white', [-108.5, 14.4, 3], 0.56, 6.2, 12.4)
  bag.box('steel', [-108.82, 14.4, 3], 0.08, 5.9, 12.1)
  for (const z of [-1, 3, 7]) bag.beam('foot', [-108.9, 11.5, z], [-108.9, 17.3, z], 0.12)
  bag.box('dark', [-108.2, 14.4, 3], 0.1, 5.1, 7.1)
  bag.box('steel', [-108.18, 11.55, 3], 0.08, 0.34, 11.8)
  bag.card('board', [-108.19, 14.6, 8], 2.4, 4.6, Math.PI / 2, uvOf('left'))
  bag.card('board', [-108.19, 14.6, -2], 2.4, 4.6, Math.PI / 2, uvOf('right'))
}

/** a round stair tower: a dark core, three slabs with curved parapets, and walkways to the covered stand */
function tower(bag: ClubBag, x: number, z: number, end: number, blocks: boolean) {
  tube(bag, 'dark', [x, (8.3 + GROUND) / 2, z], 2.1, 8.3 - GROUND, { sides: 16 })
  tube(bag, 'cream', [x, 0.5, z], 3.5, 2.3, { open: true })
  for (const y of [2.8, 5.6, 8.4]) {
    tube(bag, 'walk', [x, y, z], 3.5, 0.25)
    tube(bag, 'cream', [x, y + 0.6, z], 3.55, 1, { open: true })
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    bag.beam('cream', [x + 3.3 * Math.cos(a), GROUND, z + 3.3 * Math.sin(a)], [x + 3.3 * Math.cos(a), 8.4, z + 3.3 * Math.sin(a)], 0.35)
  }
  if (blocks) {
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10
      bag.box(i % 2 ? 'red' : 'white', [x + 3.45 * Math.cos(a), 9.65, z + 3.45 * Math.sin(a)], 0.34, 0.3, 0.95, -a)
    }
  }
  const way = Math.sign(end - x)
  const [from, to] = [x + way * 3.1, end]
  for (const y of [5.6, 8.4]) {
    bag.box('walk', [(from + to) / 2, y, z], Math.abs(to - from), 0.24, 3)
    for (const side of [-1.45, 1.45]) bag.box('cream', [(from + to) / 2, y + 0.6, z + side], Math.abs(to - from), 1, 0.16)
  }
  bag.box('cream', [(from + to) / 2, (5.5 + GROUND) / 2, z], 0.5, 5.5 - GROUND, 2.6)
}

/** the south-west café: a round glass front under a flat white roof with a blue edge */
function cafe(bag: ClubBag) {
  const at: V = [-74, 0, 54.5]
  const oval = (name: string, y: number, h: number, grow = 1, open = false) =>
    tube(bag, name, [at[0], y, at[2]], grow, h, { sides: 40, open, sx: 5, sz: 7.5 })
  oval('cream', (1 + GROUND) / 2, 1 - GROUND)
  oval('glass', 2.75, 3.5, 0.97, true)
  oval('white', 4.75, 0.5, 1.05)
  oval('paint', 4.78, 0.24, 1.065, true)
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10
    const [x, z] = [at[0] + 4.9 * Math.cos(a), at[2] + 7.34 * Math.sin(a)]
    bag.beam('white', [x, 1, z], [x, 4.5, z], 0.12)
  }
}

export function buildOuter(bag: ClubBag) {
  gate(bag)
  booth(bag)
  board(bag)
  tower(bag, -71, -63, -65.9, true)
  tower(bag, 73.5, -65, 67, true)
  tower(bag, 75.5, 52, 65.9, false)
  cafe(bag)
}

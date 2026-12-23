import { BENDS, MAIN, mainWing, spartakVarna } from '../demo/spartakVarna'
import { pathPoint, tierBack } from '../stadium/geometry'
import { along, band, type Path, type Row } from './band'
import { mainZ } from './spartakMainVip'
import { TERRACE } from './spartakMainSokol'
import { bend, fence, type Bag, type Bend, type V } from './spartakMainKit'

const { shape } = spartakVarna
/** the paved deck behind the terraces and the ground round the bowl */
const DECK = 4.9
const GROUND = -0.6
const BANK = 10
/** the banner wall along the street behind Соколъ, towards +z */
const WALL: Path = [[93, -37], [94.5, -25], [95.3, 0], [95, 10], [93.2, 30], [91, 48], [89.5, 58]]
/** where the deck leaves the grass bank and meets the wall */
const CORNER: [number, number] = [83.9, -41]
const CORNER_AT = -40

const length = (p: Path) => p.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)
export const WALL_LENGTH = length(WALL)

const flat = (name: 'paving' | 'asphalt', bag: Bag, inner: Path, outer: Path, y: number) => bag.add(name, band([{ paths: [inner], y }, { paths: [outer], y }]))
const upright = (path: Path, from: number, to: number) => band([from, to].map((y): Row => ({ paths: [path], y })))
const floor = (path: Path, y: number): V[] => path.map(([x, z]) => [x, y, z])

/** a point of the deck's inner edge on a bend and one `width` behind it */
function onBend(slot: Bend, degrees: number, d: number, width: number): [[number, number], [number, number]] {
  const [a, b] = [bend(slot, degrees, d), bend(slot, degrees, d + width)]
  return [[a.x, a.z], [b.x, b.z]]
}
const onMain = (x: number, d: number, width: number): [[number, number], [number, number]] => [[x, mainZ(d)], [x, mainZ(d + width)]]
const degreesFrom = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n)

/** deck, the riser under it, a blue bar fence and the grass bank falling to the ground */
function banked(bag: Bag, edge: [[number, number], [number, number]][]) {
  const inner: Path = edge.map(([a]) => a)
  const outer: Path = edge.map(([, b]) => b)
  const foot: Path = edge.map(([a, b]) => {
    const k = 1 + BANK / Math.hypot(b[0] - a[0], b[1] - a[1])
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  })
  flat('paving', bag, inner, outer, DECK)
  bag.add('paving', upright(edge.map(([a, b]) => [a[0] + (b[0] - a[0]) * 0.015, a[1] + (b[1] - a[1]) * 0.015]), 3.3, DECK))
  bag.add('stone', upright(outer, DECK - 0.35, DECK + 0.02))
  bag.add('grass', band([{ paths: [foot], y: GROUND }, { paths: [outer], y: DECK - 0.01 }]))
  fence(bag, 'blue', floor(outer, DECK), 1.5, 0.25)
  // the bank's cut faces at both ends
  for (const i of [0, edge.length - 1]) {
    const [a, b, c] = [inner[i], outer[i], foot[i]]
    bag.quad('grass', [[a[0], GROUND, a[1]], [c[0], GROUND, c[1]], [b[0], DECK - 0.01, b[1]], [a[0], DECK - 0.01, a[1]]])
  }
}

/** behind Сектор А's two wings */
function mainSide(bag: Bag) {
  const d = tierBack(mainWing)
  const narrow = 2.3
  const wide = (deg: number) => narrow + 1.4 * Math.min(1, (deg + 90) / 50)
  // the deck is wide behind the visitors and narrows along the first bend
  const visitors = (deg: number) => 5 - (5 - narrow) * (deg - BENDS.wingLeft) / (270 - BENDS.wingLeft)
  banked(bag, [
    ...degreesFrom(BENDS.wingLeft, 270, 5).slice(0, -1).map((deg) => onBend('NW', deg, d, visitors(deg))),
    onMain(pathPoint(shape, 'N', 0, 0).x, d, narrow), onMain(MAIN.wingLeft, d, narrow),
  ])
  banked(bag, [
    onMain(MAIN.wingRight, d, narrow), onMain(pathPoint(shape, 'N', 1, 0).x - 0.01, d, narrow),
    ...degreesFrom(-90, BENDS.falconFrom, 12).map((deg) => onBend('NE', deg, d, wide(deg))),
    onBend('NE', CORNER_AT, tierBack(TERRACE.NE!), wide(CORNER_AT)),
  ])
}

/** behind Соколъ the deck reaches the street's wall, which drops to the ground and carries the banners */
function sokolSide(bag: Bag) {
  const arc = (slot: Bend, from: number, to: number) => degreesFrom(from, to, Math.ceil((to - from) / 4)).map((deg) => onBend(slot, deg, tierBack(TERRACE[slot]!), 0)[0])
  const straight = pathPoint(shape, 'E', 0.5, tierBack(TERRACE.E!))
  const inner: Path = [...arc('NE', CORNER_AT, 0), [straight.x, straight.z], ...arc('SE', 0, BENDS.falconTo)]
  const drop: Path = [CORNER, ...WALL]
  const outer: Path = along([drop], length(drop) / (inner.length - 1)).map(({ x, z }) => [x, z])
  flat('paving', bag, inner, outer, DECK)
  bag.add('paving', upright(inner.map(([x, z]) => [x + 0.02, z]), 3.3, DECK))
  bag.add('stone', upright(drop, GROUND, DECK))
  fence(bag, 'blue', floor([CORNER, WALL[0]], DECK), 1.5, 0.25)
  banners(bag)
}

function banners(bag: Bag) {
  const [from, to] = [5, 8.4]
  bag.add('highIn', upright(WALL, from, to))
  bag.add('highOut', upright([...WALL].reverse().map(([x, z]) => [x + 0.04, z]), from, to))
  const posts = along([WALL], 4.8)
  for (const { x, z } of posts) bag.beam('beam', [x + 0.14, GROUND, z], [x + 0.14, 9.1, z], 0.12)
  posts.slice(1).forEach(({ x, z }, i) => {
    for (const y of [from - 0.05, to + 0.05, 9.05]) bag.beam('beam', [posts[i].x + 0.09, y, posts[i].z], [x + 0.09, y, z], 0.05)
  })
}

/** the paved square past the bend and the low white club building on it */
function clubHouse(bag: Bag) {
  const [x0, x1, z0, z1, top] = [54.5, 86, 62.5, 69, 8.2]
  const d = tierBack(TERRACE.SE!)
  const inner: Path = degreesFrom(BENDS.falconTo, BENDS.familyFrom, 2).map((deg) => onBend('SE', deg, d, 0)[0])
  flat('paving', bag, inner, [WALL[WALL.length - 1], [75, z0 + 0.1], [58, z0 + 0.1]], DECK - 0.01)
  bag.add('stone', upright([WALL[WALL.length - 1], [x1, z0 + 0.1]], GROUND, DECK - 0.01))
  bag.span('stucco', x0, x1, GROUND, top, z0, z1)
  bag.span('pale', x0 - 0.05, x1 + 0.05, 7.1, 7.75, z0 - 0.05, z1 + 0.05)
  bag.span('dark', x0 + 0.1, x1 - 0.1, top, top + 0.1, z0 + 0.1, z1 - 0.1)
  bag.span('frame', x0 - 0.08, x1 + 0.08, top - 0.05, top + 0.04, z0 - 0.08, z0)
  const openings = [[56.6, 1, DECK], [59.2, 1.8, 6.04], [62.5, 1.7, 6.04], [65.6, 0.9, DECK],
    [69.2, 2.4, 6.04], [73.1, 2.4, 6.04], [77.1, 2.4, 6.04], [81.4, 0.95, DECK], [83.8, 1.55, 6.04]]
  for (const [x, w, sill] of openings) {
    bag.span('frame', x - w / 2, x + w / 2, sill, 7.04, z0 - 0.04, z0)
    bag.span('window', x - w / 2 + 0.06, x + w / 2 - 0.06, sill + 0.06, 6.98, z0 - 0.06, z0 - 0.04)
    if (w > 1.5) bag.span('frame', x - 0.035, x + 0.035, sill, 7.04, z0 - 0.08, z0)
  }
}

/** the flat asphalt yard behind the building, its edges sloping into the grass */
function yard(bag: Bag) {
  const [x0, x1, z0, z1, y, slope] = [-22, 24, -78, -56, 2, 3.4]
  flat('asphalt', bag, [[x0, z1], [x1, z1]], [[x0, z0], [x1, z0]], y)
  bag.add('grass', band([
    { paths: [[[x1 + slope, z1], [x1 + slope, z0 - slope], [x0 - slope, z0 - slope], [x0 - slope, z1]]], y: GROUND },
    { paths: [[[x1, z1], [x1, z0], [x0, z0], [x0, z1]]], y: y - 0.01 },
  ]))
}

export function buildOutside(bag: Bag) {
  mainSide(bag)
  sokolSide(bag)
  clubHouse(bag)
  yard(bag)
}

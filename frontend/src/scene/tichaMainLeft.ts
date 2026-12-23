import { BufferGeometry, Float32BufferAttribute } from 'three'
import { type Bag, type V } from './tichaMainKit'

/** a frame on the ground turned to lie along a line: x along it, z to its pitch side */
function place(x: number, z: number, turn: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return (a: number, y: number, b: number): V => [x + a * c + b * s, y, z - a * s + b * c]
}

/** the kiosk at the end of the green steps: pink-white glazing under a pyramid of grey sheets */
function kiosk(bag: Bag) {
  const turn = 0.75
  const [x, z, half, eaves, apex] = [-77, -31.6, 2.25, 3, 4.9]
  const at = place(x, z, turn)
  bag.box('pink', at(0, 0.45, 0), 2 * half, 0.9, 2 * half, turn)
  bag.box('window', at(0, 1.85, 0), 2 * half - 0.1, 1.9, 2 * half - 0.1, turn)
  bag.box('white', at(0, eaves - 0.1, 0), 2 * half + 0.05, 0.3, 2 * half + 0.05, turn)
  for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const face = (u: number, y: number) => at(i ? i * half : u, y, j ? j * half : u)
    for (let k = 0; k <= 5; k++) bag.beam('pink', face(-half + (k * half * 2) / 5, 0.9), face(-half + (k * half * 2) / 5, eaves), 0.09)
    for (const y of [0.9, 1.75, 2.35]) bag.beam('pink', face(-half, y), face(half, y), 0.08)
  }
  const out = half + 0.3
  const rim = [at(-out, eaves, out), at(out, eaves, out), at(out, eaves, -out), at(-out, eaves, -out)]
  const top = at(0, apex, 0)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(rim.flatMap((p, i) => [p, rim[(i + 1) % 4], top].flat()), 3))
  g.setAttribute('uv', new Float32BufferAttribute(new Array(24).fill(0), 2))
  g.computeVertexNormals()
  bag.add('sheet', g)
  // the seams of the roof sheets
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 4]
    for (let k = 0; k <= 6; k++) {
      const foot: V = [p[0] + ((q[0] - p[0]) * k) / 6, p[1], p[2] + ((q[2] - p[2]) * k) / 6]
      const share = 1 - Math.abs(k - 3) / 3
      const head: V = [foot[0] + (top[0] - (p[0] + q[0]) / 2) * share, foot[1] + (apex - eaves) * share, foot[2] + (top[2] - (p[2] + q[2]) / 2) * share]
      bag.beam('white', foot, head, 0.05)
    }
  })
}

/** the long pergola: a cream wall at the back, white bars over dark panes and a rusty edge towards the pitch */
function pergola(bag: Bag) {
  const [from, to] = [[-77, -29], [-65, -21]]
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const turn = -Math.atan2(to[1] - from[1], to[0] - from[0])
  // local +z of this line points away from the pitch side
  const at = place((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, turn)
  const [half, wide, low, high] = [length / 2, 2.3, 2.7, 3.2]
  const bays = 6
  for (let k = 0; k < bays; k++) bag.box('cream', at(-half + ((k + 0.5) * length) / bays, low / 2, wide), length / bays - 0.08, low, 0.12, turn)
  for (let k = 0; k <= bays; k++) {
    const a = -half + (k * length) / bays
    bag.beam('green', at(a, 0, wide), at(a, low, wide), 0.14)
    bag.beam('white', at(a, 0, -wide), at(a, high, -wide), 0.12)
    bag.beam('white', at(a, low + 0.05, wide), at(a, high + 0.05, -wide), 0.1)
  }
  bag.beam('window', at(-half, low, wide), at(half, low, wide), 0.02, 0.02)
  const pane = new BufferGeometry()
  const corners = [at(-half, low, wide), at(-half, high, -wide), at(half, high, -wide), at(half, low, wide)]
  pane.setAttribute('position', new Float32BufferAttribute([0, 2, 1, 0, 3, 2].flatMap((i) => corners[i]), 3))
  pane.setAttribute('uv', new Float32BufferAttribute(new Array(12).fill(0), 2))
  pane.computeVertexNormals()
  bag.add('window', pane)
  for (let k = 0; k <= 4; k++) {
    const t = k / 4
    bag.beam('white', at(-half, low + 0.06 + (high - low) * t, wide - 2 * wide * t), at(half, low + 0.06 + (high - low) * t, wide - 2 * wide * t), 0.07, 0.05)
  }
  for (let k = 0; k <= bays * 2; k++) {
    const a = -half + (k * length) / bays / 2
    bag.beam('white', at(a, low + 0.06, wide), at(a, high + 0.06, -wide), 0.05)
  }
  bag.box('rust', at(0, high - 0.1, -wide - 0.08), length + 0.1, 0.45, 0.1, turn)
}

export function buildLeft(bag: Bag) {
  kiosk(bag)
  pergola(bag)
}

import { LAWN } from '../demo/lokomotivGo'
import { path, type Bag, type P } from './ivayloYardKit'
import { frontLines, range, SITE, up } from './lokomotivGoYardKit'
import { aspect, sign, type Sign } from './lokomotivGoYardTex'

/** the outline `m` metres outside the lawn, clockwise, closed */
function oval(m: number) {
  return [LAWN.right, LAWN.left].flatMap((x, side) => range(-0.5, 0.5, 1 / 48).map((i): P => {
    const t = (i + side) * Math.PI
    return [x + (LAWN.r + m) * Math.cos(t), LAWN.z + (LAWN.r + m) * Math.sin(t)]
  }))
}

function band(bag: Bag, key: string, from: number, to: number, y: number) {
  const [a, b] = [oval(from), oval(to)]
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length
    bag.quad(key, up(a[i], y), up(a[j], y), up(b[j], y), up(b[i], y))
  }
}

/** club panels one after another along a line, `h` high from `y`, read from its left side; their backs are plain */
export function ribbon(bag: Bag, points: P[], keys: Sign[], y: number, h: number, back = 'flat|#b4b4ae') {
  const way = path(points)
  let s = 0
  for (let n = 0; s < way.length - 1.5; n++) {
    const key = keys[n % keys.length]
    const length = aspect(key) * h
    const end = Math.min(way.length, s + length)
    const parts = Math.ceil((end - s) / 1.5)
    for (let i = 0; i < parts; i++) {
      const [s0, s1] = [s + ((end - s) * i) / parts, s + ((end - s) * (i + 1)) / parts]
      const [a, b] = [way.at(s0), way.at(s1)]
      // a panel that runs out of wall keeps its proportions and loses its end
      sign(bag, key, up(a, y), up(b, y), up(b, y + h), up(a, y + h), [(s0 - s) / length, (s1 - s) / length])
      const [u, v] = [way.at(s0, -0.04), way.at(s1, -0.04)]
      bag.quad(back, up(u, y), up(v, y), up(v, y + h), up(u, y + h))
    }
    s = end + 0.06
  }
}

export const PANELS: Sign[] = ['club', 'town', 'year', 'full', 'crest', 'council', 'yellow']

export function buildGround(bag: Bag) {
  // dry grass and earth inside the stands
  bag.flat('land|#6f7444', SITE, -0.06, oval(LAWN.track))
  band(bag, 'track|#7f5344', 0, LAWN.track, -0.03)
  band(bag, 'mark|#bdb6a6', -0.02, 0.14, -0.02)
  band(bag, 'mark|#bdb6a6', LAWN.track, LAWN.track + 0.14, -0.02)
  // a few faint lines on the main straight
  const near = LAWN.z - LAWN.r - LAWN.track
  for (const x of [-13.5, -2, 3]) bag.flat('mark|#b9a89c', [[x, near + 0.2], [x + 0.1, near + 0.2], [x + 0.1, near + 7.3], [x, near + 7.3]], -0.015)
  for (const d of [2.5, 5]) bag.flat('mark|#a77b6b', [[-30, near + d], [28, near + d], [28, near + d + 0.08], [-30, near + d + 0.08]], -0.015)
  // the concrete path along the front wall
  for (const line of frontLines()) {
    const way = path(line)
    const s = range(0, way.length, 1.5)
    for (let i = 1; i < s.length; i++) bag.quad('mark|#a39f95', up(way.at(s[i - 1]), -0.035), up(way.at(s[i]), -0.035), up(way.at(s[i], 1.05), -0.035), up(way.at(s[i - 1], 1.05), -0.035))
  }
  // one row of boards along the far edge of the track, bending with it at both ends
  const r = LAWN.r + LAWN.track - 0.7
  const bend = (x: number, t: number): P => [x + r * Math.cos(t), LAWN.z + r * Math.sin(t)]
  const [east, west] = [Math.acos((52 - LAWN.right) / r), Math.acos((-60 - LAWN.left) / r)]
  ribbon(bag, [...range(east, Math.PI / 2, 0.04).map((t) => bend(LAWN.right, t)), ...range(Math.PI / 2, west, 0.04).map((t) => bend(LAWN.left, t))], ['year', 'club', 'council', 'full', 'town', 'crest'], 0, 0.9)
  // the low banner walls behind both goals
  ribbon(bag, [[58.5, -28], [58.5, 32]], PANELS, 0, 1)
  ribbon(bag, [[-58.5, 32], [-58.5, -28]], PANELS, 0, 1)
}

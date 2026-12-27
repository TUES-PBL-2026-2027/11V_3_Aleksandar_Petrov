import type { Road } from './worldData'
import { smooth, type Point } from './worldDrape'

/** the pieces the map cuts a road into, put back together: so it bends, widens and crosses water as one */

export interface Way {
  kind: Road['kind']
  line: Point[]
  /** metres from the start, to each point */
  along: number[]
  width: number[]
  main: boolean[]
}

/** metres of width gained for each metre along, where a narrow road turns into a wide one */
const WIDEN = 0.2

interface Piece { line: Point[]; width: number[]; main: boolean[] }

const key = ([x, z]: Point) => `${x},${z}`
/** from the end of a line, away from it */
const leaving = (line: Point[], end: number): Point => {
  const [a, b] = end ? [line[line.length - 1], line[line.length - 2]] : [line[0], line[1]]
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
}
const turned = (p: Piece): Piece => ({ line: [...p.line].reverse(), width: [...p.width].reverse(), main: [...p.main].reverse() })

/** joins at each shared end the two that run on most straight; where only two meet they are one, whatever the angle */
function chain(roads: Road[]) {
  const pieces: (Piece | null)[] = roads.map((r) => ({ line: r.line, width: r.line.map(() => r.width), main: r.line.map(() => r.main) }))
  // which pieces end at each spot
  const ends = new Map<string, Set<number>>()
  roads.forEach((r, i) => {
    for (const p of [r.line[0], r.line[r.line.length - 1]]) ends.set(key(p), (ends.get(key(p)) ?? new Set()).add(i))
  })
  for (const [at, touching] of ends) {
    if (touching.size < 2) continue
    for (;;) {
      const here: { i: number; end: number; way: Point }[] = []
      touching.forEach((i) => {
        const p = pieces[i]!
        for (const end of [0, 1]) if (key(p.line[end ? p.line.length - 1 : 0]) === at) here.push({ i, end, way: leaving(p.line, end) })
      })
      let best: [number, number] | null = null
      let straight = here.length === 2 ? 2 : -0.85
      here.forEach((a, j) => here.slice(j + 1).forEach((b, k) => {
        const dot = a.way[0] * b.way[0] + a.way[1] * b.way[1]
        if (a.i !== b.i && dot < straight) { straight = dot; best = [j, j + 1 + k] }
      }))
      if (!best) break
      const [a, b] = [here[best[0]], here[best[1]]]
      const first = a.end ? pieces[a.i]! : turned(pieces[a.i]!)
      const then = b.end ? turned(pieces[b.i]!) : pieces[b.i]!
      pieces[a.i] = { line: [...first.line, ...then.line.slice(1)], width: [...first.width, ...then.width.slice(1)], main: [...first.main, ...then.main.slice(1)] }
      pieces[b.i] = null
      // the far end of the one taken in now belongs to the other
      const far = ends.get(key(then.line[then.line.length - 1]))!
      far.delete(b.i)
      far.add(a.i)
      touching.delete(b.i)
    }
  }
  return pieces.filter((p): p is Piece => !!p)
}

function lengths(line: Point[]) {
  const sum = [0]
  for (let i = 1; i < line.length; i++) sum.push(sum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  return sum
}

/** the chains of each kind with round bends; a wide stretch narrows down to meet a narrow one */
export function ways(roads: Road[]): Way[] {
  const kinds = [...new Set(roads.map((r) => r.kind))]
  return kinds.flatMap((kind) => chain(roads.filter((r) => r.kind === kind && r.line.length > 1)).map((piece) => {
    // gravel paths wander in the map in sharp little corners, a second pass takes them out
    const line = kind === 'path' ? smooth(smooth(piece.line, 12), 4) : smooth(piece.line)
    const along = lengths(line)
    // smoothing moved the points, so each takes its width from the same share of the old length
    const old = lengths(piece.line)
    const scale = old[old.length - 1] / (along[along.length - 1] || 1)
    let k = 0
    const from = along.map((s) => {
      while (k < old.length - 2 && old[k + 1] <= s * scale) k++
      return k
    })
    const width = from.map((i) => Math.min(piece.width[i], piece.width[i + 1]))
    const main = from.map((i) => piece.main[i] || piece.main[i + 1])
    return { kind, line, along, width, main }
  }))
}

/** the way with a point every 2 m wherever `fine` asks for it or its width changes, and the narrow parts eased into the wide */
export function refine(way: Way, fine: (a: Point, b: Point, from: number, to: number) => boolean): Way {
  const { line, along } = way
  const out: Way = { kind: way.kind, line: [], along: [], width: [], main: [] }
  const push = (i: number, t: number) => {
    const j = Math.min(i + 1, line.length - 1)
    out.line.push([line[i][0] + (line[j][0] - line[i][0]) * t, line[i][1] + (line[j][1] - line[i][1]) * t])
    out.along.push(along[i] + (along[j] - along[i]) * t)
    out.width.push(way.width[t < 0.5 ? i : j])
    out.main.push(way.main[t < 0.5 ? i : j])
  }
  // where a width steps, the slope up from the narrow side reaches this far
  const steps = way.width.flatMap((w, i) => (i && w !== way.width[i - 1] ? [[along[i], Math.abs(w - way.width[i - 1]) / WIDEN] as const] : []))
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [along[i], along[i + 1]]
    const widens = steps.some(([at, reach]) => b > at - reach && a < at + reach)
    const n = widens || fine(line[i], line[i + 1], a, b) ? Math.max(1, Math.ceil((b - a) / 2)) : 1
    for (let k = 0; k < n; k++) push(i, k / n)
  }
  push(line.length - 1, 0)
  const { width } = out
  for (let i = 1; i < width.length; i++) width[i] = Math.min(width[i], width[i - 1] + WIDEN * (out.along[i] - out.along[i - 1]))
  for (let i = width.length - 2; i >= 0; i--) width[i] = Math.min(width[i], width[i + 1] + WIDEN * (out.along[i + 1] - out.along[i]))
  return out
}

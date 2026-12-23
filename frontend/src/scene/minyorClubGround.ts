import { BufferAttribute, Shape, ShapeGeometry, Path as Hole, Vector2 } from 'three'
import { minyor, oval, TRACK, TURNS } from '../demo/minyor'
import { pathPoint, samples } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import type { ClubBag } from './minyorClubKit'

type P = [number, number]

/** metres of ground one mottled picture covers, along x and z */
const PLAN = { x: 90, z: 56 }
/** the surroundings' ground, which the yard and the bank come down to */
export const BASE = -0.6
const TRACK_Y = -0.02

/** the +x fence, between the ends of the two bend stands */
export const FENCE: P[] = oval({ ...TRACK.outer, east: 86.7, north: -50.5, south: 47 }, 72)
  .filter(([x, z]) => x > 60 && z > -34.5 && z < 36.5)

/** a flat sheet at height y; uv in ground metres over the given repeat */
function flat(points: P[], y: number, hole?: P[], size = PLAN) {
  const v = ([x, z]: P) => new Vector2(x, -z)
  const shape = new Shape(points.map(v))
  if (hole) shape.holes.push(new Hole(hole.map(v)))
  const g = new ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0)
  const at = g.getAttribute('position')
  g.setAttribute('uv', new BufferAttribute(new Float32Array(Array.from({ length: at.count }, (_, i) => [at.getX(i) / size.x, -at.getZ(i) / size.z]).flat()), 2))
  return g
}

const rect = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** the line the front walls stand on, closed by the fence */
function wallLine(): P[] {
  const run = (slot: SlotId, s0 = 0, s1 = 1) => samples(slot, s0, s1).map((s): P => {
    const p = pathPoint(minyor.shape, slot, s, 0)
    return [p.x, p.z]
  })
  return [...run('N'), ...run('NE', 0, TURNS.neEnd), ...FENCE, ...run('SE', TURNS.seEnd, 1), ...run('S'), ...run('SW'), ...run('W'), ...run('NW')]
}

export function buildGround(bag: ClubBag) {
  const inner = oval(TRACK.inner, 48)
  const outer = oval(TRACK.outer, 48)
  bag.add('track', flat(outer, TRACK_Y, inner))
  bag.add('strip', flat(wallLine(), TRACK_Y - 0.01, outer))
  inner.forEach(([x, z], i) => {
    const [nx, nz] = inner[(i + 1) % inner.length]
    bag.beam('kerb', [x, 0, z], [nx, 0, nz], 0.14, 0.07)
  })

  // the artificial grass behind the +x goal, and the worn lawn behind the other
  const eastEnd = inner.filter(([x]) => x > 54.5)
  bag.add('turf', flat(eastEnd, 0.005, undefined, { x: 8, z: 8 }))
  bag.add('worn', flat(inner.filter(([x]) => x < -54.5), 0.005))

  for (const [x0, x1] of [[-15.5, -11.5], [8.5, 12.5]]) bag.add('mat', flat(rect(x0, -43, x1, -36.6), 0.012))
  bag.add('mat', flat(rect(74.6, 2.2, 89, 4.4), 0.012))

  const yard: P[] = [...FENCE.filter(([, z]) => z > -24), [80, 45], [125, 45], [125, -23], [84, -23]]
  bag.add('asphalt', flat(yard, TRACK_Y - 0.02))
  // the yard's outer edges come down to the lower ground round it
  const edge: P[] = [[73.4, 37], [80, 45], [125, 45], [125, -23], [98, -23]]
  edge.slice(1).forEach(([x, z], i) => {
    const [px, pz] = edge[i]
    bag.quad('asphalt', [x, BASE, z], [px, BASE, pz], [px, -0.04, pz], [x, -0.04, z], [0, 0, 0.1, 0.02])
  })

  // the grass bank beside А-8: toe on the yard, crest 4 m up, and down again behind
  const toe: P[] = [[78, -31], [84, -23], [98, -23]]
  const crest: P[] = [[82.5, -40], [86, -39], [98, -37]]
  const back: P[] = [[83.5, -43], [88, -46], [99, -45]]
  const lines: [P[], number][] = [[toe, -0.04], [crest, BANK.h], [back, BASE]]
  const at = ([line, y]: [P[], number], i: number): [number, number, number] => [line[i][0], y, line[i][1]]
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 2; i++) bag.quad('bank', at(lines[k], i), at(lines[k], i + 1), at(lines[k + 1], i + 1), at(lines[k + 1], i), [i / 6, k / 6, (i + 1) / 6, (k + 1) / 6])
  }
  for (const i of [0, 2]) {
    const [a, b, c] = lines.map((l) => at(l, i))
    const foot: [number, number, number] = [a[0], BASE, a[2]]
    if (i === 0) {
      bag.quad('bank', foot, a, b, c)
    } else {
      bag.quad('bank', a, foot, c, b)
    }
  }
}

export const BANK = { h: 4, toeZ: -24, crestZ: -39.6 }

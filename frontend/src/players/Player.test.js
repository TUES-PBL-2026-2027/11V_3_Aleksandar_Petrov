import { readFile } from 'node:fs/promises'
import { beforeAll, describe, expect, it } from 'vitest'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { rng } from '../rng'
import { buildPlayerGeometry } from './Player'
import { POSE_NAMES } from './poses'
import { buildScenario, pickScenario } from './scenarios'
import { matchKits } from './spec'
import { kits as shirts } from '../demo/clubs'

const kits = matchKits(shirts.levski, shirts.cskaSofia)

let model
const seat = { x: 0, y: 7, z: 43 }

beforeAll(async () => {
  const blob = await readFile(new URL('../../public/assets/models/player.glb', import.meta.url))
  const data = blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength)
  model = (await new GLTFLoader().parseAsync(data, '')).scene
})

function spec(pose, mirror) {
  return {
    id: 'home1', team: 'home', role: 'outfield', x: 0, z: 0, rotY: 0, height: 1.9,
    skin: '#c68642', hair: '#3b2a1c', pose, poseParams: { phase: 1.2, mirror },
    lift: pose === 'jumpHeader' || pose === 'gkDive' || pose === 'jumpOnTeammate' ? 0.4 : 0,
  }
}

function distance(player, target) {
  const geometry = buildPlayerGeometry(model, [player], kits)
  const position = geometry.getAttribute('position')
  let closest = Infinity
  for (let i = 0; i < position.count; i++) {
    closest = Math.min(closest, Math.hypot(position.getX(i) - target.x, position.getY(i) - target.y, position.getZ(i) - target.z))
  }
  return closest
}

describe('baked players', () => {
  it.each(POSE_NAMES)('grounds %s on both sides and produces finite geometry', (pose) => {
    for (const mirror of [false, true]) {
      const player = spec(pose, mirror)
      const geometry = buildPlayerGeometry(model, [player], kits)
      geometry.computeBoundingBox()
      expect(geometry.boundingBox.min.y).toBeCloseTo(player.lift, 5)
      expect(geometry.boundingBox.max.y).toBeLessThan(3)
      expect(geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
      expect(geometry.getAttribute('normal').array.every(Number.isFinite)).toBe(true)
    }
  })

  it('places the incoming cross beside the leaping player', () => {
    const rand = rng(6)
    const { players, ball } = buildScenario(pickScenario(rand), seat, rand)
    const [header] = players.filter((p) => p.pose === 'jumpHeader')
    expect(header.lift).toBeGreaterThan(0.45)
    expect(distance(header, ball)).toBeGreaterThan(0.075)
    expect(distance(header, ball)).toBeLessThan(0.23)
  })

  it('keeps the centre spot ball within reach of the kickoff taker', () => {
    const rand = rng(12)
    const { players, ball } = buildScenario(pickScenario(rand), seat, rand)
    const nearest = players.reduce((a, b) => Math.hypot(a.x, a.z) < Math.hypot(b.x, b.z) ? a : b)
    expect(distance(nearest, ball)).toBeGreaterThan(0.1)
    expect(distance(nearest, ball)).toBeLessThan(0.45)
  })
})

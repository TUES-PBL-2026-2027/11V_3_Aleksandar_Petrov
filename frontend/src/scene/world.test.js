import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { venues } from '../venues'
import { clearElevation } from './cameraFraming'
import { buildingGeometry } from './worldBuildings'
import { decodeWorld, groundOf } from './worldData'

const raw = (id) => JSON.parse(readFileSync(`public/assets/world/${id}.json`, 'utf8'))

describe('what stands round the stadiums', () => {
  it('has a file for every stadium and none left over', () => {
    expect(readdirSync('public/assets/world').filter((f) => f.endsWith('.json')).sort()).toEqual(venues.map((v) => `${v.spec.id}.json`).sort())
  })

  it.each(venues.map((v) => v.spec.id))('%s is level by its walls and has houses, streets and trees', (id) => {
    const world = decodeWorld(raw(id))
    expect(Math.abs(world.ground(0, 0))).toBeLessThan(0.05)
    expect(world.buildings.length).toBeGreaterThan(50)
    expect(world.trees.length).toBeGreaterThan(1000)
    expect(world.roads.length).toBeGreaterThan(50)
    // nothing grows or stands on the pitch
    expect(world.cars.length).toBeGreaterThan(0)
    expect(world.cars.filter((c) => Math.abs(c.x) < 56 && Math.abs(c.z) < 38)).toEqual([])
    expect(world.trees.filter((t) => Math.abs(t.x) < 52 && Math.abs(t.z) < 34)).toEqual([])
    const { walls, roofs } = buildingGeometry(world)
    for (const { position } of [...walls.map((w) => w.geometry.attributes), roofs.attributes]) expect(position.array.every(Number.isFinite)).toBe(true)
  })

  it('reads the ground between the crossings of an uneven grid', () => {
    const ground = groundOf([0, 10, 30], [0, 100, 100, 0, 100, 100, 0, 100, 300])
    expect(ground(5, 0)).toBe(5)
    expect(ground(30, 20)).toBe(20)
    expect(ground(-50, -50)).toBe(0)
  })

  it('winds roofs up and walls out', () => {
    const { walls: [{ geometry }], roofs } = buildingGeometry({ ground: () => 0, buildings: [{ kind: 'panel', height: 12, levels: 4, roof: 'flat', tone: [120, 120, 120], ring: [[-20, -6], [20, -6], [20, 6], [-20, 6]] }] })
    const { position: p, normal: n } = geometry.attributes
    for (let i = 0; i < p.count; i++) expect(p.getX(i) * n.getX(i) / 20 + p.getZ(i) * n.getZ(i) / 6).toBeGreaterThan(0.9)
    expect(roofs.attributes.normal.getY(0)).toBe(1)
  })
})

describe('clearElevation', () => {
  it('rises over what stands in front and ignores the rest', () => {
    const block = { x: 0, z: 100, height: 25 }
    expect(clearElevation([], 200, 0)).toBe(0)
    expect(clearElevation([block], 200, 0)).toBeGreaterThan(0.3)
    expect(clearElevation([block], 200, Math.PI)).toBe(0)
    expect(clearElevation([block], 80, 0)).toBe(0)
    expect(clearElevation([{ ...block, height: 500 }], 200)).toBeLessThan(Math.PI / 5)
  })
})

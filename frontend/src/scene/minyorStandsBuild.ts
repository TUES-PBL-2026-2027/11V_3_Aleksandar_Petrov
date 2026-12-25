import { ShapeUtils, Vector2, type Vector3 } from 'three'
import { FAR_STAIRS, MAIN_STAIRS, minyor, TURNS } from '../demo/minyor'
import { rng } from '../rng'
import { rowDepth, rowHeight, slotAt, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { Deck } from '../stadium/build'
import type { SlotId } from '../stadium/types'
import { ART, artUv, BIG_FILL, muralUv, TEXT_UV } from './minyorStandsArt'
import { at, GROUND, length, Pile, stations } from './minyorStandsKit'

import { backProfile, FAR, kindAt, type Kind, north, NOTCH, RING, type Run, sections, shape, STAIRS, tierAt, TERRACE, tiers, TOP, UPPER_TIER } from './minyorStandsBack'

const STEEL = '#26282b'
const GREEN = '#27372d'
const SLAB = ['#c3c0b6', '#b4b1a8', '#85837d']
const south = (x: number) => slotAt(shape, 'S', -x)

export function buildMinyorStands() {
  const concrete = new Pile()
  const grass = new Pile()
  const solid = new Pile()
  const stains = new Pile()
  const grid = new Pile()
  const bars = new Pile()
  const art = new Pile()
  const graffiti = new Pile()
  const cloth = new Pile()
  const rand = rng(1919)
  const box = (a: Vector3, b: Vector3, w: number, h = w, colour?: string) => concrete.beam(a, b, w, h, colour)

  // walks, walls and banks behind the terraces, one unbroken skin
  let last: Vector3[] | null = null
  for (const { slot, s0, s1, kind } of sections()) {
    for (const s of stations(slot, s0, s1)) {
      const next = backProfile(slot, s, kind).map(([d, y]) => at(slot, s, d, y))
      if (last) {
        for (let k = 0; k < 6; k++) (k < 4 ? concrete : grass).quad(last[k], next[k], next[k + 1], last[k + 1])
      }
      last = next
    }
  }
  // the two ends of the skin, closed down to the ground
  for (const [slot, s] of [['SE', TURNS.seEnd], ['NE', TURNS.neEnd]] as const) {
    const tier = tierAt(slot, s)
    const side: [number, number][] = [
      [tierFront(tier), GROUND], [tierFront(tier), tier.h0 - tier.fascia], [tierBack(tier), tierTop(tier) - tier.fascia],
      ...backProfile(slot, s, kindAt(slot, s)),
    ]
    const points = side.filter(([d, y], i) => !i || d !== side[i - 1][0] || y !== side[i - 1][1])
    for (const tri of ShapeUtils.triangulateShape(points.map(([d, y]) => new Vector2(d, y)), [])) {
      concrete.tri(tri.map((i) => at(slot, s, ...points[i])))
    }
  }

  // open stairs beside the two free ends
  for (const [slot, s, away] of [['SE', TURNS.seEnd, -1], ['NE', TURNS.neEnd, 1]] as const) {
    const tier = tierAt(slot, s)
    const beside = s + away * 1.1 / length(slot)
    const steps = Math.ceil((tierTop(tier) - GROUND) / 0.2)
    const run = (tierBack(tier) - 0.4) / steps
    for (let i = 0; i < steps; i++) {
      const y = GROUND + (i + 1) * (tierTop(tier) - GROUND) / steps
      box(at(slot, beside, 0.4 + i * run, (y + GROUND) / 2), at(slot, beside, 0.4 + (i + 1) * run, (y + GROUND) / 2), 1.8, y - GROUND)
    }
    for (const off of [0.25, 1.95]) {
      const rs = s + away * off / length(slot)
      solid.beam(at(slot, rs, 0.4, 0.5), at(slot, rs, tierBack(tier), tierTop(tier) + 1), 0.06, 0.06, STEEL)
    }
  }

  // the low wall under every terrace's front
  for (const [slot, s0, s1] of RING) {
    const edges = slot === 'SW' ? [s0, TURNS.swSeats, TURNS.swWall, s1] : [s0, s1]
    for (let i = 1; i < edges.length; i++) {
      const tier = tierAt(slot, (edges[i - 1] + edges[i]) / 2)
      concrete.strip(slot, edges[i - 1], edges[i], tierFront(tier), GROUND, tier.h0 - tier.fascia)
    }
  }

  // Сектор А: yellow and black panels, a thin steel fence
  const sectorA: Run[] = [['NW', TURNS.nwEnd, 1], ['N', 0, 1], ['NE', 0, TURNS.neEnd]]
  for (const [slot, s0, s1] of sectorA) {
    const count = Math.round((s1 - s0) * length(slot) / 4)
    for (let i = 0; i < count; i++) {
      const [a, b] = [s0 + (s1 - s0) * i / count, s0 + (s1 - s0) * (i + 1) / count]
      art.strip(slot, a, b, -0.2, 0.35, 1.35, artUv(ART.low, (i % 4) / 4, (i % 4 + 1) / 4))
    }
    for (const y of [2.05, 2.55]) solid.rail(slot, s0, s1, 0.08, y, 0.035, STEEL)
    for (const s of stations(slot, s0, s1, 1.6)) solid.beam(at(slot, s, 0.08, TERRACE.h0), at(slot, s, 0.081, 2.57), 0.05, 0.05, STEEL)
  }
  graffiti.strip('NW', 0.02, TURNS.nwEnd - 0.01, -0.2, 0, 1.3, TEXT_UV)

  // Сектор Б: a tall grid with a faded banner behind it, gates at the stairs
  const sectorB: Run[] = [['SE', TURNS.seEnd, 1], ['S', 0, 1], ['SW', 0, TURNS.swSeats]]
  const gates = FAR_STAIRS.slice(1, -1).map(south)
  for (const [slot, s0, s1] of sectorB) {
    const h = FAR.h0
    const half = 0.9 / length(slot)
    const open = slot === 'S' ? gates : []
    const edges = [s0, ...open.flatMap((s) => [s - half, s + half]).sort((a, b) => a - b), s1]
    for (let i = 0; i < edges.length; i += 2) cloth.strip(slot, edges[i], edges[i + 1], 0.07, h + 0.03, h + 1.3, artUv(ART.banner, 0, Math.min(1, (edges[i + 1] - edges[i]) * length(slot) / 30)))
    // the pitch side of the cloth carries panels
    for (let i = 0; i < edges.length; i += 2) {
      const [from, to] = [edges[i], edges[i + 1]]
      const count = Math.max(1, Math.round((to - from) * length(slot) / 5.2))
      for (let k = 0; k < count; k++) art.strip(slot, from + (to - from) * k / count, from + (to - from) * (k + 1) / count, 0.05, h + 0.03, h + 1.3, artUv(ART.low, (k % 4) / 4, (k % 4 + 1) / 4))
    }
    grid.strip(slot, s0, s1, 0.02, h, h + 2)
    for (const y of [0.05, 1.35, 1.98]) solid.rail(slot, s0, s1, 0.02, h + y, 0.045, GREEN)
    for (const s of stations(slot, s0, s1, 3)) solid.beam(at(slot, s, 0.02, h), at(slot, s, 0.021, h + 2.05), 0.09, 0.09, GREEN)
    for (const s of stations(slot, s0, s1, 0.3)) solid.beam(at(slot, s, 0.02, h + 2), at(slot, s, 0.021, h + 2.14), 0.02, 0.02, STEEL)
    for (const s of open) for (const e of [s - half, s + half]) solid.beam(at(slot, e, 0, h), at(slot, e, 0.001, h + 2.2), 0.13, 0.13, STEEL)
  }

  // the bare curve: black bars with props leaning out to the track
  const bare: Run[] = [['SW', TURNS.swSeats, TURNS.swWall], ['SW', TURNS.swWall, 1], ['W', 0, 1], ['NW', 0, TURNS.nwEnd]]
  for (const [slot, s0, s1] of bare) {
    const h = tierAt(slot, (s0 + s1) / 2).h0
    bars.strip(slot, s0, s1, 0.06, h, h + 1.6)
    for (const y of [0.15, 1.5]) solid.rail(slot, s0, s1, 0.06, h + y, 0.05, STEEL)
    for (const s of stations(slot, s0, s1, 3.5)) {
      solid.beam(at(slot, s, 0.06, h), at(slot, s, 0.061, h + 1.65), 0.08, 0.08, STEEL)
      // no props across the painted wall
      if (slot !== 'NW') solid.beam(at(slot, s, -1.5, GROUND), at(slot, s, 0.04, h + 1.1), 0.07, 0.07, STEEL)
    }
  }
  // the slanted cheek beside the stair between В-2 and В-3
  box(at('SW', TURNS.swWall, 0.1, 1.9), at('SW', TURNS.swWall, tierBack(TERRACE), tierTop(TERRACE) + 0.5), 0.35, 0.7)

  // the big panels and the murals on the retaining wall
  const face = tierBack(TERRACE) + 3 - 0.05
  const wallY = tierTop(TERRACE)
  const murals: [SlotId, number, number, number, number, number][] = [['W', 0.6815, 1, 0, 0, 0.1644], ['NW', 0, 0.2403, 0, 0.1644, 1], ['NW', 0.2403, 0.528, 1, 0, 1], ['NW', 0.528, 0.8156, 2, 0, 1]]
  for (const [slot, a, b, row, u0, u1] of murals) graffiti.strip(slot, a, b, face, wallY, wallY + 3.12, muralUv(row, u0, u1))
  const runs = [[-40, NOTCH[0] - 0.8], [STAIRS[0][1] + 0.5, STAIRS[1][0] - 0.5], [NOTCH[1] + 0.8, 40]]
  runs.forEach(([a, b], i) => art.strip('N', north(a), north(b), face, wallY + 0.4, wallY + 2.6, artUv(ART.big[i], 0, BIG_FILL[i])))

  // the fence along the crest: pale slabs, corrugated sheets on a low wall behind the small terrace
  const slabs = (slot: SlotId, s0: number, s1: number, kind: Kind) => {
    const list = stations(slot, s0, s1, 2)
    for (let i = 1; i < list.length; i++) {
      const [d, y] = backProfile(slot, list[i - 1], kind)[5]
      const [e, z] = backProfile(slot, list[i], kind)[5]
      const [a, b] = [at(slot, list[i - 1], d, y), at(slot, list[i], e, z)]
      const x = (a.x + b.x) / 2
      if (slot === 'N' && Math.abs(x) < 20) {
        box(a.clone().setY(y + 0.2), b.clone().setY(z + 0.2), 0.3, 0.9)
        const ribs = 8
        for (let r = 0; r < ribs; r++) {
          const [p, q] = [a.clone().lerp(b, r / ribs), a.clone().lerp(b, (r + 1) / ribs)]
          const out = r % 2 * 0.07
          p.z -= out
          q.z -= out
          solid.beam(p.setY(y + 1.5), q.setY(z + 1.5), 0.05, 1.7, r % 2 ? '#8d9296' : '#73787d')
        }
        continue
      }
      const gap = a.clone().lerp(b, 0.05)
      solid.beam(gap.setY(gap.y + 0.8), b.clone().setY(b.y + 0.8), 0.14, 1.8, SLAB[Math.floor(rand() * 3)])
      solid.beam(a.clone().setY(a.y - 0.1), a.clone().add({ x: 0.001, y: 1.9, z: 0 }), 0.22, 0.22, SLAB[1])
    }
  }
  slabs('W', 0.35, 1, 'hill')
  slabs('NW', 0, 1, 'hill')
  slabs('N', 0, 1, 'hill')
  slabs('NE', 0, 0.12, 'hill')
  slabs('SW', TURNS.swSeats + 0.02, TURNS.swWall - 0.02, 'curve')

  // old concrete steps left in the overgrown bank behind the curve
  for (const s of [0.36, 0.52, 0.8]) {
    const [, , , , from, to] = backProfile('SW', s, 'curve')
    for (let i = 1; i < 7; i++) {
      const d = from[0] + (to[0] - from[0]) * i / 7
      const y = from[1] + (to[1] - from[1]) * i / 7
      box(at('SW', s - 0.9 / length('SW'), d, y), at('SW', s + 0.9 / length('SW'), d, y), 0.4, 0.22)
    }
  }

  // the small terrace's notch: planter between two low walls, a wide stair with black rails at both ends
  const [from, to] = [north(STAIRS[0][1]), north(STAIRS[1][0])]
  const low = tierBack(TERRACE) + 3
  const front = tierFront(UPPER_TIER)
  box(at('N', from, low + 0.15, TOP + 0.02), at('N', to, low + 0.15, TOP + 0.02), 0.3, 0.3)
  box(at('N', from, front - 0.17, TOP + 0.05), at('N', to, front - 0.17, TOP + 0.05), 0.3, 0.3)
  grass.beam(at('N', from, (low + front) / 2, TOP + 0.01), at('N', to, (low + front) / 2, TOP + 0.01), front - low - 0.66, 0.1)
  for (const [a, b] of STAIRS) {
    const mid = north((a + b) / 2)
    const steps = 18
    const run = (19.8 - low) / steps
    for (let i = 0; i < steps; i++) {
      const y = wallY + (i + 1) * (TOP - wallY) / steps
      box(at('N', mid, low + i * run, (y + wallY) / 2), at('N', mid, low + (i + 1) * run, (y + wallY) / 2), b - a - 0.02, y - wallY)
    }
    for (const x of [a + 0.15, b - 0.15]) {
      solid.beam(at('N', north(x), low, wallY + 1), at('N', north(x), 19.8, TOP + 1), 0.07, 0.07, STEEL)
      for (const [d, y] of [[low, wallY], [(low + 19.8) / 2, (wallY + TOP) / 2], [19.8, TOP]]) {
        solid.beam(at('N', north(x), d, y), at('N', north(x), d + 0.001, y + 1), 0.06, 0.06, STEEL)
      }
    }
  }

  // the stair at x = 39.2 is painted pale yellow
  const stair = north(MAIN_STAIRS[4])
  const half = (TERRACE.aisle! - 0.06) / length('N')
  for (let r = 0; r < TERRACE.rows - 1; r++) {
    const [d, y] = [rowDepth(TERRACE, r), rowHeight(TERRACE, r)]
    const cut = rowDepth(TERRACE, r + 1) - TERRACE.rowDepth / 4 - 0.02
    for (const [a, b, h] of [[d + 0.05, cut - 0.25, y], [cut, rowDepth(TERRACE, r + 1) - 0.03, y + TERRACE.rise / 2]]) {
      solid.quad(at('N', stair - half, a, h + 0.025), at('N', stair + half, a, h + 0.025), at('N', stair + half, b, h + 0.025), at('N', stair - half, b, h + 0.025), '#d8cc86')
    }
  }

  // worn edges and damp patches on the bare concrete benches
  for (const [slot, decks] of Object.entries(minyor.ring!) as [SlotId, Deck[]][]) {
    for (const deck of decks) {
      if (!deck.standingCapacity) continue
      const tier = tiers[deck.tier]
      const clear = 1.1 / length(slot)
      for (let r = 0; r < tier.rows; r++) {
        for (let s = deck.start! + clear; s < deck.end! - clear;) {
          const next = Math.min(deck.end! - clear, s + (1 + rand() * 4) / length(slot))
          if (rand() < 0.6) {
            const d = rowDepth(tier, r) + 0.02
            const deep = 0.12 + rand() * rand() * 0.6
            const y = rowHeight(tier, r) + 0.012
            stains.quad(at(slot, s, d, y), at(slot, next, d, y), at(slot, next, d + deep, y), at(slot, s, d + deep * 0.6, y))
          }
          s = next
        }
      }
    }
  }

  return Object.fromEntries(Object.entries({ concrete, grass, solid, stains, grid, bars, art, graffiti, cloth }).map(([k, p]) => [k, p.build()])) as
    Record<'concrete' | 'grass' | 'solid' | 'stains' | 'grid' | 'bars' | 'art' | 'graffiti' | 'cloth', ReturnType<Pile['build']>>
}

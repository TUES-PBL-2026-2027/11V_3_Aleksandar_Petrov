import { CURVES } from '../demo/yantra'
import { rng } from '../rng'
import { rowDepth, rowHeight, slotLength, tierBack, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import type { Bag } from './ivayloYardKit'
import { at, FRONT, perMetre, range, SEGS, type Slot, up, WALL } from './yantraMainKit'

const WOOD = ['flat|#4d4b47', 'flat|#57544f', 'flat|#44433f']
const YELLOW = 'flat|#d4a91e'
/** the planks of the south bend stop here, short of the new seats */
const PLANKS_END = CURVES.NW.seats[0] - 2.2

/** grey weathered planks on the old benches, sagging here and there */
function planks(bag: Bag) {
  const rand = rng(7)
  for (const block of stadium.blocks) {
    if (!block.standing) continue
    const slot = block.slot as Slot
    const t = block.profile
    for (let r = 0; r < t.rows; r++) {
      const d = rowDepth(t, r) + 0.47
      const metre = 1 / slotLength(stadium.shape, block.slot, d)
      const [s0, s1] = [block.s0 + 0.45 * metre, block.s1 - 0.45 * metre]
      const vOf = (s: number) => s * 90 + (slot === 'NW' ? 180 : -90)
      let [v0, v1] = [vOf(s0), vOf(s1)]
      if (slot === 'NW') v1 = Math.min(v1, PLANKS_END)
      const list = range(v0, v1, 2.6 * perMetre(slot, d))
      const ys = list.map(() => rowHeight(t, r) + 0.34 - (rand() < 0.08 ? 0.1 : rand() * 0.02))
      for (let i = 1; i < list.length; i++) {
        ;[v0, v1] = [list[i - 1], list[i] - 0.06 * perMetre(slot, d)]
        if (slot === 'NW' && Math.abs((v0 + v1) / 2 - CURVES.NW.stair) < 2.1 * perMetre(slot, d)) continue
        bag.beam(WOOD[Math.floor(rand() * 3)], up(at(slot, v0, d), ys[i - 1]), up(at(slot, v1, d), ys[i]), 0.3, 0.07)
        bag.beam('flat|#35353a', up(at(slot, v0, d), rowHeight(t, r)), up(at(slot, v0, d), ys[i - 1]), 0.08)
      }
    }
  }
}

/** the one more yellow stair of the south bend, laid over the benches */
function stair(bag: Bag) {
  const low = SEGS.find((s) => s.slot === 'NW' && s.from < CURVES.NW.stair && s.to > CURVES.NW.stair)!.low
  const v = CURVES.NW.stair
  const step = (d0: number, d1: number, y: number) => {
    const half = (d: number) => 0.75 * perMetre('NW', d)
    bag.quad(YELLOW, up(at('NW', v - half(d0), d0), y), up(at('NW', v + half(d0), d0), y), up(at('NW', v + half(d1), d1), y), up(at('NW', v - half(d1), d1), y))
    bag.quad(YELLOW, up(at('NW', v - half(d0), d0), y - low.rise / 2), up(at('NW', v + half(d0), d0), y - low.rise / 2), up(at('NW', v + half(d0), d0), y), up(at('NW', v - half(d0), d0), y))
  }
  for (let r = 0; r < low.rows - 1; r++) {
    const d = rowDepth(low, r + 1)
    step(d - low.rowDepth / 2, d - 0.01, rowHeight(low, r) + low.rise / 2)
    step(d - 0.01, d + low.rowDepth / 2, rowHeight(low, r + 1) + 0.02)
  }
}

/** the wide way in at the north bend: a ramp of yellow boards from the track wall up to the road, closed below */
function ramp(bag: Bag) {
  const gap = SEGS.find((s) => s.gap)!
  const [d0, d1, y1] = [FRONT - 3, tierBack(gap.low) + 0.06, tierTop(gap.low)]
  const yAt = (t: number) => t * y1
  const boards = range(0, 1, 1 / 26)
  for (let i = 1; i < boards.length; i++) {
    const [a, b] = [d0 + (d1 - d0) * boards[i - 1], d0 + (d1 - d0) * boards[i]]
    const [ya, yb] = [yAt(boards[i - 1]) + 0.02, yAt(boards[i]) + 0.02]
    bag.quad(i % 2 ? YELLOW : 'flat|#c09a1c', up(at('NE', gap.from, a), ya), up(at('NE', gap.to, a), ya), up(at('NE', gap.to, b), yb), up(at('NE', gap.from, b), yb))
  }
  for (const v of [gap.from, gap.to]) {
    bag.quad('concrete|#97948c', up(at('NE', v, d0), 0), up(at('NE', v, d1), 0), up(at('NE', v, d1), y1), up(at('NE', v, d0), 0.02))
    bag.beam('flat|#c3c7c8', up(at('NE', v, d0), WALL * 0.66), up(at('NE', v, d1), y1 + 1), 0.06)
    for (const t of [0, 0.33, 0.66, 1]) {
      const p = at('NE', v, d0 + (d1 - d0) * t)
      bag.beam('flat|#c3c7c8', up(p, yAt(t)), up(p, yAt(t) + 1), 0.05)
    }
  }
}

export function buildBenches(bag: Bag) {
  planks(bag)
  stair(bag)
  ramp(bag)
}


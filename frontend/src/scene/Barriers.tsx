import { useMemo } from 'react'
import { Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SLOTS, VOMITORY, isCorner, nextSlot, pathPoint, rowDepth, rowHeight, slotLength } from '../stadium/geometry'
import type { Block, SlotId, TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { type Cut, type Path, along, band, beamMatrix, boxMatrix, carve, noRaycast, segPaths, whole } from './band'
import { meshTexture } from './canvasTextures'
import { BOARDS, GATES, GATE_STEPS, GATE_WIDTH, TUNNEL, awayBlocks, barrier, frontOf, frontRecesses, look, nationalStadium, openAir, ownFence, serviceDepth, toLine, trackCut, trackCutSteps } from './layout'
import { Members } from './Members'

const { shape, blocks } = stadium
const RAIL_H = 0.95
const FENCE_H = 2.4
const FENCE_OVER_WALL = 1.4
const GATE_H = nationalStadium ? 2.2 : 1.05
const GATE_RAILS = nationalStadium ? [0.1, GATE_H / 2, GATE_H - 0.04] : [0.1, 0.5, GATE_H - 0.04]
const mid = (slot: SlotId) => barrier(slot).d

const tread = (t: TierProfile, r: number) => ({ d: rowDepth(t, r + 1) - t.rowDepth / 4, y: rowHeight(t, r) + t.rise / 2 })

interface Aisle { profile: TierProfile; slot: SlotId; s: number; vomitory: boolean; inset?: Block['inset'] & { side: number } }

/** one aisle on every block boundary of a terrace; those where a block has a vomitory stop their handrail below its side walls */
function aisles() {
  const found = new Map<string, Aisle>()
  for (const b of blocks) {
    const middle = (b.s0 + b.s1) / 2
    const positions = b.vomitory === 'middle' ? [b.s0, middle, b.s1] : [b.s0, b.s1]
    for (const edge of positions) {
      if (b.ends?.[edge === b.s0 ? 0 : 1] === 0) continue
      // no stair where the terrace is cut open down to the ground
      if (b.cutouts?.some((c) => c.open && c.s0 <= edge && edge <= c.s1)) continue
      const wraps = (!openAir || nationalStadium) && edge > 0.9999
      const slot = wraps ? nextSlot(shape, b.slot) : b.slot
      const s = wraps ? 0 : edge
      const key = `${b.tier}|${slot}|${s.toFixed(4)}`
      const vomitory = b.vomitory === 'middle' ? edge === middle : edge === b.s0 ? b.vomitory : b.edges?.[1] === 'portal'
      // the stair ends with the concrete where the highest rows are left out
      const cut = b.cutouts?.find((c) => c.top && (c.s0 === edge || c.s1 === edge))
      const profile = cut ? { ...b.profile, rows: b.profile.rows - cut.rows } : b.profile
      found.set(key, { profile, slot, s, vomitory: vomitory || (found.get(key)?.vomitory ?? false), inset: b.inset?.at === edge ? { ...b.inset, side: edge === b.s0 ? 1 : -1 } : found.get(key)?.inset })
    }
  }
  return [...found.values()]
}

function build() {
  const steel: Matrix4[] = []
  const tubes: Matrix4[] = []
  const red: Matrix4[] = []
  const stone: Matrix4[] = []
  const trim: Matrix4[] = []
  const pickets: Matrix4[] = []
  const pale: Matrix4[] = []
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
  const chord = (path: Path, y: number, width: number, into = steel) => {
    for (let i = 1; i < path.length; i++) into.push(beamMatrix(v(path[i - 1][0], y, path[i - 1][1]), v(path[i][0], y, path[i][1]), width))
  }
  const gateEnds = (gate: Cut) => {
    const h = gate.width / 2 / slotLength(shape, gate.slot, mid(gate.slot))
    return [gate.s - h, gate.s + h].map((s) => pathPoint(shape, gate.slot, s, mid(gate.slot)))
  }

  // front railing on the fascia edge, with a post every 1.8 m; open at the tunnel and at the gates, which get a portal in the fascia
  const perimeter = openAir ? blocks.filter((b) => b.profile === frontOf(b.slot)) : whole(SLOTS)
  // and wherever a block's concrete is cut away from the front wall
  const cut = blocks.flatMap(({ slot, cutouts }) => {
    if (!cutouts) return []
    const [s0, s1] = [cutouts[0].s0, cutouts[cutouts.length - 1].s1]
    return [{ slot, s: (s0 + s1) / 2, width: (s1 - s0) * slotLength(shape, slot, barrier(slot).d) }]
  })
  const railSegs = ownFence ? [] : carve(perimeter, [...TUNNEL, ...GATES, ...frontRecesses, ...cut], (slot) => slotLength(shape, slot, barrier(slot).d))
  const rails = segPaths(shape, railSegs, (slot) => barrier(slot).d)
  if (trackCut) {
    for (const { s0, s1, rows } of trackCutSteps) {
      const path = segPaths(shape, [{ slot: trackCut.slot, s0, s1 }], rowDepth(trackCut.profile, rows) - 0.1)[0]
      const base = rowHeight(trackCut.profile, rows)
      chord(path, base + 1.05, 0.026, trim)
      for (const p of along([path], 0.16)) {
        pickets.push(boxMatrix(p.x, base + 0.525, p.z, p.rot, 0.016, 1.05, 0.016))
      }
    }
  }
  rails.forEach((path, i) => {
    const { base, top } = barrier(railSegs[i].slot)
    if (nationalStadium) {
      // see-through steel fence: three rails, a post every 2.4 m and fine bars between
      for (const y of [base + 0.1, base + 0.7, top - 0.02]) chord(path, y, 0.03, pale)
      for (const p of along([path], 2.4)) pale.push(boxMatrix(p.x, (base + top) / 2, p.z, p.rot, 0.06, top - base, 0.06))
      for (const p of along([path], 0.15)) pale.push(boxMatrix(p.x, (base + top) / 2, p.z, p.rot, 0.014, top - base, 0.014))
      return
    }
    chord(path, top, 0.02, trim)
    if (openAir) {
      chord(path, (top + base) / 2, 0.022)
      for (const p of along([path], 2.4)) steel.push(boxMatrix(p.x, (base + top) / 2, p.z, p.rot, 0.035, top - base, 0.035))
    }
  })
  const glass = [...new Set(railSegs.map((s) => s.slot))].map((slot) => {
    const { base, top } = barrier(slot)
    const picked = rails.filter((_, i) => railSegs[i].slot === slot)
    return picked.length ? band([{ paths: picked, y: base }, { paths: picked, y: top }]) : null
  }).filter((g) => g !== null)
  // each gate is a gap in the railing with two hinged steel leaves, and steps with handrails down the wall to the pitch surround
  for (const gate of GATES) {
    const { base, d } = barrier(gate.slot)
    const p = pathPoint(shape, gate.slot, gate.s, d)
    const rot = Math.atan2(p.nx, p.nz)
    // x runs along the wall, lz from the railing line towards the pitch
    const at = (x: number, y: number, lz: number) => v(p.x + x * p.nz - lz * p.nx, y, p.z - x * p.nx - lz * p.nz)
    const box = (x: number, y: number, lz: number, sx: number, sy: number, sz: number) => {
      const c = at(x, y, lz)
      return boxMatrix(c.x, c.y, c.z, rot, sx, sy, sz)
    }
    const half = gate.width / 2
    const leaf = (side: number) => {
      const [x0, x1] = [side * 0.04, side * (half - 0.05)]
      const [w, mid] = [Math.abs(x1 - x0), (x0 + x1) / 2]
      const frame = nationalStadium ? pale : steel
      for (const y of GATE_RAILS) frame.push(box(mid, base + y, 0, w, 0.04, 0.04))
      for (let k = 0; k <= Math.round(w / 0.13); k++) frame.push(box(x0 + ((x1 - x0) * k) / Math.round(w / 0.13), base + GATE_H / 2, 0, 0.02, GATE_H - 0.1, 0.02))
    }
    leaf(-1)
    leaf(1)
    for (const side of [-1, 1]) (nationalStadium ? pale : red).push(box(side * half, base + (GATE_H + 0.05) / 2, 0, 0.1, GATE_H + 0.05, 0.1))
    red.push(box(0, base + 0.55, 0.05, 0.05, 0.12, 0.05))

    const rows = Math.ceil(base / 0.2)
    const rise = base / rows
    const room = Math.max(0, (isCorner(gate.slot) ? Infinity : toLine(gate.slot) - BOARDS.off - 0.14) - 0.3)
    const tread = Math.min(0.3, Math.max(0.22, room / rows))
    for (let k = 0; k < rows; k++) {
      const [front, top] = [k === 0 ? tread : (k + 1) * tread, base - k * rise]
      const back = k === 0 ? -0.3 : k * tread
      stone.push(box(0, top / 2, (front + back) / 2, GATE_STEPS, top, front - back))
    }
    for (const side of [-1, 1]) {
      const [a, b] = [at(side * (half + 0.12), base + 0.95, -0.1), at(side * (half + 0.12), 0.95 + rise, (rows - 1) * tread + tread * 0.5)]
      tubes.push(beamMatrix(a, b, 0.04))
      for (const [z, y] of [[-0.1, base], [(rows - 1) * tread + tread * 0.5, rise]]) steel.push(box(side * (half + 0.12), y + 0.47, z, 0.04, 0.95, 0.04))
    }
  }

  const ramp = (slot: SlotId, s: number | ((r: number) => number), t: TierProfile, r0: number, r1: number, lift: number): Path => [r0, r1].map((r) => {
    const p = pathPoint(shape, slot, typeof s === 'number' ? s : s(r), tread(t, r).d)
    return [p.x, p.z, tread(t, r).y + lift]
  })
  const beamOn = (path: Path, width: number, into: Matrix4[]) => {
    const [a, b] = path
    into.push(beamMatrix(v(a[0], a[2] ?? 0, a[1]), v(b[0], b[2] ?? 0, b[1]), width))
  }

  // aisle handrails down the middle of every aisle; a vomitory aisle stops its rail below the portal and gets side rails there
  for (const { profile: t, slot, s, vomitory, inset } of aisles()) {
    const end = vomitory ? (t.portal ? t.portal.row : Math.floor(t.rows / 2) - VOMITORY.flank) - 1 : t.rows - 2
    const start = nationalStadium && slot === 'S' && Math.abs(s - 0.5) < 1e-6 ? serviceDepth : 0
    if (end <= start) continue
    // on a diagonal end the rail runs just inside the side wall, bending where the diagonal does
    const at = !inset ? () => s : (r: number) => s + inset.side * ((inset.rows[r] ?? 0) + 0.35) / slotLength(shape, slot, tread(t, r).d)
    const knee = inset ? Math.min(inset.rows.length, end) : end
    beamOn(ramp(slot, at, t, start, knee, RAIL_H), 0.05, tubes)
    if (end > knee) beamOn(ramp(slot, at, t, knee, end, RAIL_H), 0.05, tubes)
    for (let r = start; r <= end; r += 4) {
      const p = pathPoint(shape, slot, at(r), tread(t, r).d)
      steel.push(boxMatrix(p.x, tread(t, r).y + RAIL_H / 2, p.z, 0, 0.05, RAIL_H, 0.05))
    }
  }

  // away end: a mesh fence down both outer aisles of the group and along the front, with a gate in the front
  const fenceRows: { paths: Path[]; y: number }[][] = []
  const groups = new Map<string, Block[]>()
  for (const b of awayBlocks) groups.set(`${b.tier}|${b.slot}`, [...(groups.get(`${b.tier}|${b.slot}`) ?? []), b])
  for (const group of groups.values()) {
    const { profile: t, slot } = group[0]
    const [s0, s1] = [Math.min(...group.map((b) => b.s0)), Math.max(...group.map((b) => b.s1))]
    for (const s of [s0, s1]) {
      const path = ramp(slot, s, t, 0, t.rows - 2, 0)
      fenceRows.push([{ paths: [path], y: 0.05 }, { paths: [path], y: FENCE_H }])
      beamOn(ramp(slot, s, t, 0, t.rows - 2, FENCE_H), 0.06, steel)
      for (let r = 0; r <= t.rows - 2; r += 4) {
        const p = pathPoint(shape, slot, s, tread(t, r).d)
        steel.push(boxMatrix(p.x, tread(t, r).y + FENCE_H / 2, p.z, 0, 0.07, FENCE_H, 0.07))
      }
    }
    const gate: Cut = { slot, s: (s0 + s1) / 2, width: GATE_WIDTH }
    const pieces = carve([{ slot, s0, s1 }], [gate], (sl) => slotLength(shape, sl, mid(sl)))
    const fence = segPaths(shape, pieces, mid)
    const { top } = barrier(slot)
    fenceRows.push([{ paths: fence, y: top }, { paths: fence, y: top + FENCE_OVER_WALL }])
    for (const path of fence) chord(path, top + FENCE_OVER_WALL, 0.06)
    const ends = gateEnds(gate)
    for (const e of ends) red.push(boxMatrix(e.x, top + FENCE_OVER_WALL / 2, e.z, 0, 0.12, FENCE_OVER_WALL, 0.12))
    red.push(beamMatrix(v(ends[0].x, top + FENCE_OVER_WALL, ends[0].z), v(ends[1].x, top + FENCE_OVER_WALL, ends[1].z), 0.1))
  }
  const fences = fenceRows.length ? mergeGeometries(fenceRows.map((rows) => band(rows))) : null
  return { glass: glass.length ? mergeGeometries(glass) : null, steel, tubes, trim, pickets, pale, red, stone, fences }
}

export function Handrails({ matrices }: { matrices: Matrix4[] }) {
  return <Members matrices={matrices} tube>
    <meshStandardMaterial color="#aebac5" metalness={0.46} roughness={0.33} />
  </Members>
}

export function Barriers() {
  const { glass, steel, tubes, trim, pickets, pale, red, stone, fences } = useMemo(build, [])
  const mesh = useMemo(meshTexture, [])
  return (
    <group>
      {!nationalStadium && glass && <mesh geometry={glass} raycast={noRaycast}>
        {openAir
          ? <meshStandardMaterial map={mesh} color="#969eab" transparent opacity={0.32} depthWrite={false} side={2} />
          : <meshStandardMaterial color="#a9d2dc" roughness={0.08} metalness={0.2} transparent opacity={0.1} depthWrite={false} side={2} />}
      </mesh>}
      {nationalStadium && <Members matrices={pickets}><meshStandardMaterial color="#303837" roughness={0.69} /></Members>}
      {nationalStadium && <Members matrices={pale}><meshStandardMaterial color="#262e2c" roughness={0.6} metalness={0.2} /></Members>}
      <Members matrices={trim}>
        <meshStandardMaterial color={nationalStadium ? "#414c50" : "#a8b8c2"} emissive={nationalStadium ? "#20282c" : "#404c57"} roughness={0.38} metalness={0.25} />
      </Members>
      <Members matrices={steel}>
        <meshStandardMaterial color="#b6bdc5" metalness={0.15} roughness={0.5} />
      </Members>
      <Handrails matrices={tubes} />
      <Members matrices={red}>
        <meshStandardMaterial color={look.club} roughness={0.6} />
      </Members>
      <Members matrices={stone}>
        <meshStandardMaterial color="#a4aab1" roughness={0.95} />
      </Members>
      {fences && (
        <mesh geometry={fences} raycast={noRaycast}>
          <meshStandardMaterial map={mesh} color="#b9c0c8" metalness={0.5} roughness={0.5} alphaToCoverage side={2} />
        </mesh>
      )}
    </group>
  )
}

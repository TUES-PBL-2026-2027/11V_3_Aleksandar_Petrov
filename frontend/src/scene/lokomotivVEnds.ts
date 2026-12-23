import { BufferGeometry, Float32BufferAttribute, type Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V_ENDS, V_PORTALS, V_PROFILE } from '../demo/lokomotivSofia'
import { rowDepth, rowHeight, slotLength, tierBack, tierFront, tierTop, VOMITORY, VOMITORY_TOP, vomitoryRow } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { beamMatrix } from './band'
import { blockGeometry, concreteLight, endCaps } from './extrude'
import { pushQuad, vLocalFrame, vPoint, V_SHAPE } from './lokomotivVKit'

const AISLE_W = 1.05
const OPEN_HALF = VOMITORY.opening / 2
const OUTER = OPEN_HALF + VOMITORY.wall
const OPEN_TOP = VOMITORY.height - VOMITORY.sink
const TOP = VOMITORY_TOP
const FLOOR = -VOMITORY.sink - 0.3
const BACK = 1.5
const RAIL = VOMITORY.rail

/** builds a continuous painted stair strip running up the stepped risers and treads at angle deg */
function stairStrip(slot: SlotId, s: number, width: number, pos: number[], uv: number[], color?: number[]) {
  const half = width / 2
  const t = V_PROFILE
  for (let r = 0; r < t.rows; r++) {
    const d0 = r === 0 ? tierFront(t) : rowDepth(t, r)
    const d1 = rowDepth(t, r + 1)
    const y = rowHeight(t, r)
    const h0 = half / slotLength(V_SHAPE, slot, d0)
    const h1 = half / slotLength(V_SHAPE, slot, d1)
    // slight offset so it sits cleanly above concrete without z-fighting
    const a = vPoint(slot, s - h0, d0 - 0.012)
    const b = vPoint(slot, s + h0, d0 - 0.012)
    const c = vPoint(slot, s + h1, d1 - 0.012)
    const d = vPoint(slot, s - h1, d1 - 0.012)
    const lift = y + 0.02
    pos.push(a.x, lift, a.z, b.x, lift, b.z, c.x, lift, c.z, a.x, lift, a.z, c.x, lift, c.z, d.x, lift, d.z)
    uv.push(0, r, 1, r, 1, r + 1, 0, r, 1, r + 1, 0, r + 1)
    if (color) {
      for (const p of [a, b, c, a, c, d]) {
        const l = Math.max(0.25, concreteLight(p.x, lift, p.z))
        color.push(l, l, l)
      }
    }
    if (r < t.rows - 1) {
      const yNext = rowHeight(t, r + 1) + 0.02
      pos.push(d.x, lift, d.z, c.x, lift, c.z, c.x, yNext, c.z, d.x, lift, d.z, c.x, yNext, c.z, d.x, yNext, d.z)
      uv.push(0, r, 1, r, 1, r + 0.5, 0, r, 1, r + 0.5, 0, r + 0.5)
      if (color) {
        for (const p of [d, c, c, d, c, d]) {
          const l = Math.max(0.22, 0.85 * concreteLight(p.x, yNext, p.z))
          color.push(l, l, l)
        }
      }
    }
  }
}

function toPaintedGeometry(pos: number[], uv: number[], color?: number[]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  if (color) g.setAttribute('color', new Float32BufferAttribute(color, 3))
  g.computeVertexNormals()
  return g
}

function addPrism(pos: number[], uv: number[], color: number[], at: ReturnType<typeof vLocalFrame>, outline: [number, number][], x0: number, x1: number) {
  const v = (x: number, [z, y]: [number, number], flat = false) => {
    const inside = Math.abs(x) <= OPEN_HALF + 0.01 && y <= OPEN_TOP + 0.01 && z >= 0
    const p = at(x, y, z)
    const recess = Math.min(1, z / BACK)
    const shade = (inside ? 0.52 - 0.3 * recess : y < 0 ? 0.48 : 0.92) * concreteLight(p.x, p.y, p.z)
    if (flat) uv.push(x, z)
    else uv.push(x + z, y)
    color.push(shade, shade, shade)
    return p
  }
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]
    const flat = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])
    const p0 = v(x0, a, flat)
    const p1 = v(x1, a, flat)
    const p2 = v(x1, b, flat)
    const p3 = v(x0, b, flat)
    pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z)
  })
  for (let i = 1; i < outline.length - 1; i++) {
    for (const x of [x0, x1]) {
      const p0 = v(x, outline[0])
      const p1 = v(x, outline[i])
      const p2 = v(x, outline[i + 1])
      pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z)
    }
  }
}

export function buildVEnds() {
  const seStart = V_ENDS.SE.from / 90
  const seEnd = V_ENDS.SE.to / 90
  const swStart = (V_ENDS.SW.from - 90) / 90
  const swEnd = (V_ENDS.SW.to - 90) / 90

  // bare concrete terraces matching seated V-1..V-10 exactly
  const terraces: BufferGeometry[] = [
    blockGeometry(V_SHAPE, V_PROFILE, 'SE', seStart, seEnd, null, true),
    blockGeometry(V_SHAPE, V_PROFILE, 'SW', swStart, swEnd, null, true),
    endCaps(V_SHAPE, [
      { tier: V_PROFILE, slot: 'SE', s: seStart },
      { tier: V_PROFILE, slot: 'SW', s: swEnd },
    ]),
  ]

  // end side walls closing the bare concrete terrace back to ground y = 0
  const endWallPos: number[] = []
  const endWallUv: number[] = []
  const endWallColor: number[] = []
  for (const { slot, s } of [{ slot: 'SE' as SlotId, s: seStart }, { slot: 'SW' as SlotId, s: swEnd }]) {
    const d0 = tierFront(V_PROFILE)
    const d1 = tierBack(V_PROFILE)
    const yTop = tierTop(V_PROFILE)
    const pFrontBot = vPoint(slot, s, d0)
    const pFrontTop = vPoint(slot, s, d0)
    const pBackBot = vPoint(slot, s, d1)
    const pBackTop = vPoint(slot, s, d1)
    const a = { x: pFrontBot.x, y: 0, z: pFrontBot.z }
    const b = { x: pBackBot.x, y: 0, z: pBackBot.z }
    const c = { x: pBackTop.x, y: yTop, z: pBackTop.z }
    const d = { x: pFrontTop.x, y: V_PROFILE.h0, z: pFrontTop.z }
    endWallPos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z)
    endWallUv.push(0, 0, d1, 0, d1, yTop, 0, 0, d1, yTop, 0, V_PROFILE.h0)
    for (const p of [a, b, c, a, c, d]) {
      const l = Math.max(0.28, 0.72 * concreteLight(p.x, p.y, p.z))
      endWallColor.push(l, l, l)
    }
  }
  terraces.push(toPaintedGeometry(endWallPos, endWallUv, endWallColor))

  // non-seated vomitories (P1, P2, P8, P9) with matching concrete cheeks, dark openings & steel rails
  const darkPos: number[] = []
  const darkUv: number[] = []
  const railMatrices: Matrix4[] = []
  const vPos: number[] = []
  const vUv: number[] = []
  const vColor: number[] = []
  const vRow = vomitoryRow(V_PROFILE)
  const vD = rowDepth(V_PROFILE, vRow + 1) - V_PROFILE.rowDepth / 4
  const vY = rowHeight(V_PROFILE, vRow) + V_PROFILE.rise / 2
  const slope = V_PROFILE.rise / V_PROFILE.rowDepth
  const flank = VOMITORY.flank * V_PROFILE.rowDepth

  const whiteStairPos: number[] = []
  const whiteStairUv: number[] = []
  const whiteStairColor: number[] = []

  for (const p of V_PORTALS) {
    if (p.seated) continue
    const s = p.slot === 'SE' ? p.degrees / 90 : (p.degrees - 90) / 90
    const at = vLocalFrame(p.slot, s, vD, vY)
    const wall: [number, number][] = [[-flank, -flank * slope - 0.3], [BACK, FLOOR], [BACK, TOP], [0, TOP], [-flank, -flank * slope + RAIL]]
    for (const side of [-1, 1]) addPrism(vPos, vUv, vColor, at, wall, side * OPEN_HALF, side * OUTER)
    addPrism(vPos, vUv, vColor, at, [[0, OPEN_TOP], [BACK, OPEN_TOP], [BACK, TOP], [0, TOP]], -OUTER, OUTER)

    // dark opening backplane
    const dz = 0.65
    pushQuad(darkPos, darkUv, at(-OPEN_HALF, FLOOR, dz), at(OPEN_HALF, FLOOR, dz), at(OPEN_HALF, OPEN_TOP, dz), at(-OPEN_HALF, OPEN_TOP, dz))

    // dark steel handrails on sloping cheeks & across front lintel
    for (const side of [-1, 1]) {
      const x = side * (OPEN_HALF + VOMITORY.wall / 2)
      const lowTop = -flank * slope + RAIL
      railMatrices.push(beamMatrix(at(x, TOP + RAIL, 0), at(x, lowTop + RAIL, -flank), 0.035))
      railMatrices.push(beamMatrix(at(x, TOP + RAIL * 0.5, 0), at(x, lowTop + RAIL * 0.5, -flank), 0.025))
      for (const z of [0, -flank / 2, -flank]) {
        const base = TOP + (lowTop - TOP) * (-z / flank)
        railMatrices.push(beamMatrix(at(x, base, z), at(x, base + RAIL, z), 0.035))
      }
    }
    railMatrices.push(beamMatrix(at(-OUTER, TOP + RAIL, 0.03), at(OUTER, TOP + RAIL, 0.03), 0.035))
    railMatrices.push(beamMatrix(at(-OUTER, TOP + RAIL * 0.5, 0.03), at(OUTER, TOP + RAIL * 0.5, 0.03), 0.025))
    for (const x of [-OUTER, 0, OUTER]) {
      railMatrices.push(beamMatrix(at(x, TOP, 0.03), at(x, TOP + RAIL, 0.03), 0.035))
    }

    stairStrip(p.slot, s, AISLE_W, whiteStairPos, whiteStairUv, whiteStairColor)
  }

  // two yellow radial stair strips on the north (SE) curved end (vesti-aerial.jpg)
  const yellowPos: number[] = []
  const yellowUv: number[] = []
  for (const deg of V_ENDS.yellowAisles) {
    stairStrip('SE', deg / 90, 1.15, yellowPos, yellowUv)
  }

  // front safety rail along bare curved ends
  for (const seg of [{ slot: 'SE' as SlotId, s0: seStart, s1: seEnd }, { slot: 'SW' as SlotId, s0: swStart, s1: swEnd }]) {
    const count = 12
    for (let i = 0; i < count; i++) {
      const s0 = seg.s0 + (seg.s1 - seg.s0) * (i / count)
      const s1 = seg.s0 + (seg.s1 - seg.s0) * ((i + 1) / count)
      const a = vPoint(seg.slot, s0, tierFront(V_PROFILE) + 0.08)
      const b = vPoint(seg.slot, s1, tierFront(V_PROFILE) + 0.08)
      railMatrices.push(beamMatrix(
        new Vector3(a.x, V_PROFILE.h0 + 1.0, a.z),
        new Vector3(b.x, V_PROFILE.h0 + 1.0, b.z),
        0.04,
      ))
    }
  }

  terraces.push(toPaintedGeometry(vPos, vUv, vColor))

  return {
    concrete: mergeGeometries(terraces)!,
    yellowStairs: toPaintedGeometry(yellowPos, yellowUv),
    whiteStairs: toPaintedGeometry(whiteStairPos, whiteStairUv, whiteStairColor),
    dark: toPaintedGeometry(darkPos, darkUv),
    rails: railMatrices,
  }
}

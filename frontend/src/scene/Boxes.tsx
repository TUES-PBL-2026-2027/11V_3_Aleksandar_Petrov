import { useMemo } from 'react'
import { Vector3 } from 'three'
import { COLORS } from '../colors'
import { PARAPET, pathPoint, slotLength, tierBack, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { MIRROR } from './evening'
import { useCladding } from './architecture'
import { type Path, along, band, beamMatrix, boxMatrix, noRaycast, segPaths } from './band'
import { GLASS_BAY, glassTexture } from './canvasTextures'
import { SIDE, TUNNEL_OPENING, WALKWAY, boxDecks, koleja, look, nationalStadium, openAir } from './layout'
import { Members } from './Members'

const { shape } = stadium
const RAIL = 1.05
const WALK = { skirt: 0.95, rise: 0.7 }
const CARPET_WIDTH = 2.6

// the hospitality level: the terrace between the two decks gets a concrete deck, a glass balustrade on the lower parapet and
// the upper deck's front face turned into a lit glazed wall (every box slot is assumed to stack the same two terraces)
function Glazing() {
  const paved = useCladding('paving')
  const g = useMemo(() => {
    const slots = [...boxDecks.keys()]
    const { lower, upper } = boxDecks.get(slots[0])!
    const at = (d: (deck: { lower: TierProfile; upper: TierProfile }) => number) =>
      segPaths(shape, slots.map((slot) => ({ slot, s0: 0, s1: 1 })), (slot) => d(boxDecks.get(slot)!))
    const floor = upper.h0 - upper.fascia
    const railBase = tierTop(lower) + PARAPET.height
    const railTop = Math.max(railBase + 0.8, floor + RAIL)
    const pane = at((x) => x.upper.d0 - 0.17)
    const parapet = at((x) => tierBack(x.lower) + 0.12)
    const rails = parapet.flatMap((path) => path.slice(1).map((q, i) => (
      beamMatrix(new Vector3(path[i][0], railTop, path[i][1]), new Vector3(q[0], railTop, q[1]), 0.06)
    )))
    return {
      pane: band([{ paths: pane, y: floor }, { paths: pane, y: floor + upper.fascia }]),
      slab: band([{ paths: at((x) => tierBack(x.lower) + PARAPET.thick), y: floor + 0.01 }, { paths: at((x) => x.upper.d0 - 0.1), y: floor + 0.01 }]),
      balustrade: band([{ paths: parapet, y: railBase }, { paths: parapet, y: railTop }]),
      metal: [
        ...along(pane, GLASS_BAY).map((p) => boxMatrix(p.x, floor + upper.fascia / 2, p.z, p.rot, 0.08, upper.fascia, 0.08)),
        ...along(parapet, GLASS_BAY).map((p) => boxMatrix(p.x, (railBase + railTop) / 2, p.z, p.rot, 0.06, railTop - railBase, 0.06)),
        ...rails,
      ],
      tex: glassTexture(upper.fascia),
    }
  }, [])
  return (
    <group>
      <mesh geometry={g.pane} raycast={noRaycast}>
        <meshStandardMaterial color="#0d1218" roughness={0.18} metalness={0.5} emissive="#ffffff" emissiveMap={g.tex} emissiveIntensity={0.85} envMapIntensity={0.8} {...MIRROR} side={2} />
      </mesh>
      <mesh geometry={g.slab} raycast={noRaycast} receiveShadow>
        <meshStandardMaterial color={look.concrete ?? COLORS.concrete} roughness={0.95} side={2} {...paved({ world: true, bay: [4, 4] })} />
      </mesh>
      <mesh geometry={g.balustrade} raycast={noRaycast}>
        <meshStandardMaterial color="#a9d2dc" roughness={0.08} metalness={0.2} transparent opacity={0.16} depthWrite={false} side={2} />
      </mesh>
      <Members matrices={g.metal}>
        <meshStandardMaterial color="#aeb6bf" metalness={0.5} roughness={0.4} />
      </Members>
    </group>
  )
}

function CrossAisle() {
  const clad = useCladding()
  const g = useMemo(() => {
    const stone = []
    const metal = []
    const doors = []
    const lights = []
    for (const [slot, { lower, upper }] of boxDecks) {
      const start = tierBack(lower) + PARAPET.thick
      const width = upper.d0 - start
      const y = upper.h0 - upper.fascia
      const pos = (s: number, d: number, lift: number, w: number, h: number, depth: number) => {
        const p = pathPoint(shape, slot, s, d)
        return boxMatrix(p.x, y + lift, p.z, Math.atan2(p.nx, p.nz), w, h, depth)
      }
      const length = slotLength(shape, slot, start)
      stone.push(pos(0.5, start + width / 2, -0.12, length, 0.24, width))
      const rim = tierTop(lower) + PARAPET.height - y
      metal.push(pos(0.5, start - 0.15, rim + 0.08, length, 0.05, 0.05))
      for (const b of stadium.blocks) {
        if (b.profile !== upper || b.slot !== slot || !b.s0) continue
        const z = upper.d0 - 0.18
        doors.push(pos(b.s0, z, 0.91, 2.45, 1.82, 0.12))
        stone.push(pos(b.s0, z, 1.89, 2.85, 0.17, 0.58))
        lights.push(pos(b.s0, z - 0.19, 1.77, 2.3, 0.07, 0.09))
        for (const side of [-1, 1]) {
          const s = b.s0 + side * 1.3 / length
          stone.push(pos(s, z, 0.92, 0.15, 1.84, 0.5))
          metal.push(pos(s, z - 0.5, 0.9, 0.04, 0.04, 1.2))
          metal.push(pos(s, z - 1.08, 0.45, 0.04, 0.9, 0.04))
        }
      }
    }
    return { stone, metal, doors, lights }
  }, [])
  return (
    <group>
      <Members matrices={g.stone}><meshStandardMaterial color="#c6c7c3" roughness={0.92} {...clad({ world: true, bay: [3, 40], lip: true, scan: 0.5 })} /></Members>
      <Members matrices={g.metal}><meshStandardMaterial color="#b4bbc6" metalness={0.2} roughness={0.45} /></Members>
      <Members matrices={g.doors}><meshStandardMaterial color="#111820" roughness={0.96} /></Members>
      <Members matrices={g.lights}><meshBasicMaterial color={[1.15, 1.08, 0.9]} /></Members>
    </group>
  )
}

function Tunnel() {
  const g = useMemo(() => {
    const { front, toLine } = SIDE!
    const { width: w, height } = TUNNEL_OPENING!
    const h = nationalStadium ? 2.6 : height
    const hw = WALKWAY!.width / 2
    const [z0, z1] = [0.14, WALKWAY!.length]
    const depth = Math.max(1, Math.min(6, tierBack(front) - front.d0 - 0.4))
    const spring = h - WALK.rise
    const carpet = nationalStadium ? z1 : toLine - 0.4
    const profile = [[-hw, WALK.skirt], [-hw, spring], ...Array.from({ length: 11 }, (_, k): number[] => {
      const t = Math.PI - ((k + 1) * Math.PI) / 12
      return [hw * Math.cos(t), spring + WALK.rise * Math.sin(t)]
    }), [hw, spring], [hw, WALK.skirt]]
    const rib = (z: number) => profile.slice(1).map((q, i) => beamMatrix(new Vector3(profile[i][0], profile[i][1], z), new Vector3(q[0], q[1], z), 0.06))
    const ribs = Math.max(2, Math.round((z1 - z0) / 1.5))
    const long = (x: number, y: number) => beamMatrix(new Vector3(x, y, z0), new Vector3(x, y, z1), 0.07)
    return {
      shell: [
        boxMatrix(-w / 2 - 0.03, h / 2, -depth / 2 - 0.01, 0, 0.06, h, depth - 0.02),
        boxMatrix(w / 2 + 0.03, h / 2, -depth / 2 - 0.01, 0, 0.06, h, depth - 0.02),
        boxMatrix(0, h + 0.03, -depth / 2 - 0.01, 0, w + 0.12, 0.06, depth - 0.02),
        boxMatrix(0, h / 2, -depth, 0, w, h, 0.06),
      ],
      floor: [boxMatrix(0, 0.01, -depth / 2, 0, w, 0.02, depth)],
      carpet: [boxMatrix(0, 0.03, (carpet - depth) / 2, 0, CARPET_WIDTH, 0.03, carpet + depth)],
      lights: [-0.9, 0.9].map((x) => boxMatrix(x, h - 0.02, -depth / 2, 0, 0.12, 0.03, depth - 0.5)),
      frame: [
        boxMatrix(-w / 2 - 0.09, h / 2, 0.07, 0, 0.18, h, 0.14),
        boxMatrix(w / 2 + 0.09, h / 2, 0.07, 0, 0.18, h, 0.14),
        boxMatrix(0, h + 0.1, 0.07, 0, w + 0.36, 0.2, 0.14),
      ],
      white: [
        ...Array.from({ length: ribs + 1 }, (_, k) => rib(z0 + ((z1 - z0) * k) / ribs)).flat(),
        long(0, spring + WALK.rise), long(-hw, spring), long(hw, spring), long(-hw, WALK.skirt), long(hw, WALK.skirt),
        ...[-hw, hw].map((x) => boxMatrix(x, WALK.skirt / 2, (z0 + z1) / 2, 0, 0.07, WALK.skirt, z1 - z0)),
      ],
      glass: band(profile.map(([x, y]) => ({ paths: [[[x, z0], [x, z1]] satisfies Path], y }))),
    }
  }, [])
  return (
    <group position={[SIDE!.p.x, 0, SIDE!.p.z]} rotation-y={SIDE!.rot}>
      <Members matrices={g.shell}>
        <meshStandardMaterial color="#2a2f37" roughness={0.9} />
      </Members>
      <Members matrices={g.floor}>
        <meshStandardMaterial color="#14171b" roughness={0.9} />
      </Members>
      <Members matrices={g.carpet}>
        <meshLambertMaterial color={nationalStadium ? "#54595a" : koleja ? '#1b1d22' : '#9c1a24'} />
      </Members>
      <Members matrices={g.lights}>
        <meshBasicMaterial color={[1.1, 1, 0.85]} />
      </Members>
      <Members matrices={g.frame}>
        <meshStandardMaterial color={nationalStadium ? "#c8cdca" : koleja ? '#e0ac18' : '#c4202a'} roughness={0.6} />
      </Members>
      <Members matrices={g.white}><meshStandardMaterial color="#e6e9ee" roughness={0.5} metalness={0.2} /></Members>
      <mesh geometry={g.glass} raycast={noRaycast}>
        <meshStandardMaterial color={nationalStadium ? "#d4dfdc" : "#9fb6c8"} roughness={0.2} metalness={0} envMapIntensity={0.25} transparent opacity={nationalStadium ? 0.48 : 0.2} depthWrite={false} side={2} />
      </mesh>
    </group>
  )
}

export function Boxes() {
  return (
    <group>
      {boxDecks.size > 0 && (openAir ? <CrossAisle /> : <Glazing />)}
      {TUNNEL_OPENING && <Tunnel />}
    </group>
  )
}

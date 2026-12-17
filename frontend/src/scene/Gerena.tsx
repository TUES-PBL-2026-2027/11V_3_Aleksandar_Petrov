import { useMemo } from 'react'
import { Matrix4, Vector3 } from 'three'
import { COLORS } from '../colors'
import { crestBanners } from '../demo/georgiAsparuhov'
import { PARAPET, SLOTS, slotLength, tierBack, tierTop } from '../stadium/geometry'
import type { SlotId, TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { Members } from './Members'
import { band, beamMatrix, boxMatrix, noRaycast } from './band'
import { glassTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { type Terrace, endCaps } from './extrude'
import { CornerStand, NorthEnd } from './GerenaEnd'
import { Site } from './GerenaGrounds'
import { GerenaKiosk } from './GerenaKiosk'
import { Parkland } from './GerenaParkland'
import { AmbulanceBay, Banners, CentreBuilding, CrestBanner, MainStandEnds, PlayerBanners, PlayersNotch } from './GerenaV'

const mastHeight = 50
const masts = [-86, 86].flatMap(x => [-88, 88].map(z => ({ x, z })))
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

function Floodlights() {
  const { legs, truss, housings, lamps, platforms } = useMemo(() => {
    const legs: Matrix4[] = [], truss: Matrix4[] = [], housings: Matrix4[] = [], lamps: Matrix4[] = [], platforms: Matrix4[] = []
    for (const { x, z } of masts) {
      const base = new Matrix4().makeRotationY(Math.atan2(-x, -z)).setPosition(x, 0, z)
      const point = (corner: number, level: number) => {
        const radius = 2.95 - level * 0.145
        const angle = corner * Math.PI / 2 + Math.PI / 4
        return v(radius * Math.cos(angle), level * (mastHeight - 4.5) / 12, radius * Math.sin(angle)).applyMatrix4(base)
      }
      for (let i = 0; i < 4; i++) {
        legs.push(beamMatrix(point(i, 0), point(i, 12), 0.24))
        for (let k = 0; k < 12; k++) {
          truss.push(beamMatrix(point(i, k), point(i + 1, k + 1), 0.11))
          truss.push(beamMatrix(point(i + 1, k), point(i, k + 1), 0.11))
          truss.push(beamMatrix(point(i, k), point(i + 1, k), 0.14))
        }
      }
      const head = base.clone().multiply(new Matrix4().makeTranslation(0, mastHeight, 0))
        .multiply(new Matrix4().makeRotationX(Math.atan2(mastHeight, Math.hypot(x, z))))
      platforms.push(base.clone().multiply(boxMatrix(0, mastHeight - 4.5, 0, 0, 10.5, 0.32, 4)))
      for (const p of [-4.6, 0, 4.6]) platforms.push(head.clone().multiply(boxMatrix(p, 0, -0.75, 0, 0.18, 9.4, 0.28)))
      for (let i = 0; i < 6; i++) {
        const y = (i - 2.5) * 1.36
        platforms.push(head.clone().multiply(boxMatrix(0, y, -0.45, 0, 10, 0.2, 0.36)))
        for (let j = 0; j < 6; j++) {
          const dx = (j - 2.5) * 1.53
          housings.push(head.clone().multiply(boxMatrix(dx, y, 0, 0, 1.19, 1.19, 0.87)))
          lamps.push(head.clone().multiply(boxMatrix(dx, y, 0.45, 0, 1.07, 1.07, 0.05)))
        }
      }
    }
    return { legs, truss, housings, lamps, platforms }
  }, [])
  return <>
    <Members matrices={legs} tube><meshStandardMaterial color={COLORS.steel} emissive="#252934" /></Members>
    <Members matrices={truss}><meshStandardMaterial color="#a6afbb" emissive="#191d26" /></Members>
    <Members matrices={platforms}><meshStandardMaterial color="#a9b0ba" /></Members>
    <Members matrices={housings} tube><meshStandardMaterial color="#535966" /></Members>
    <Members matrices={lamps} tube><meshBasicMaterial color={[10, 11, 13]} /></Members>
    {masts.map(({ x, z }, i) => <spotLight key={i} position={[x, mastHeight, z]} color={COLORS.flood}
      intensity={i === 0 ? 2.8 : 1.85} decay={0} angle={0.88} penumbra={0.65}
      castShadow={i === 0} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.035}
      shadow-camera-near={30} shadow-camera-far={280} />)}
  </>
}

// the terraces of the old oval, apart from the main stand (the unsold banner ends included): ends where a terrace stops get a closing wall
const oval: Terrace[] = [...stadium.blocks.filter(b => b.slot !== 'N'), ...crestBanners]
const empty = (slot: SlotId) => slotLength(stadium.shape, slot, 0) === 0
const neighbour = (slot: SlotId, step: number) => {
  let i = SLOTS.indexOf(slot)
  do i = (i + step + SLOTS.length) % SLOTS.length
  while (empty(SLOTS[i]))
  return SLOTS[i]
}

function terraceEnds() {
  const span = new Map<SlotId, { s0: number; s1: number; first: TierProfile; last: TierProfile }>()
  for (const b of oval) {
    const s = span.get(b.slot)
    span.set(b.slot, {
      s0: Math.min(s?.s0 ?? 1, b.s0), s1: Math.max(s?.s1 ?? 0, b.s1),
      first: !s || b.s0 < s.s0 ? b.profile : s.first, last: !s || b.s1 > s.s1 ? b.profile : s.last,
    })
  }
  return [...span].flatMap(([slot, { s0, s1, first, last }]) => {
    const [before, after] = [span.get(neighbour(slot, -1)), span.get(neighbour(slot, 1))]
    return [
      ...(s0 > 0 || !before || before.s1 < 1 ? [{ tier: first, slot, s: s0 }] : []),
      ...(s1 < 1 || !after || after.s0 > 0 ? [{ tier: last, slot, s: s1 }] : []),
    ]
  })
}

function Grounds() {
  const concrete = useConcrete()
  const g = useMemo(() => {
    const { shape } = stadium
    const rear = crestBanners[0].profile
    const reach = shape.a + shape.r0 + tierBack(rear) + PARAPET.thick
    return {
      caps: endCaps(shape, terraceEnds()),
      cabin: [-(reach + 2.3), tierTop(rear) + 1.7, 0] as [number, number, number],
    }
  },[])
  return <>
    <mesh geometry={g.caps} raycast={noRaycast}><meshLambertMaterial {...concrete.maps} color={concrete.color} side={2} /></mesh>
    <GerenaKiosk position={g.cabin} />
  </>
}

export function Gerena() {
  return <>
    <Parkland />
    <Grounds />
    <Site />
    <NorthEnd />
    <CornerStand />
    <CentreBuilding />
    <AmbulanceBay />
    <PlayerBanners />
    <PlayersNotch />
    <MainStandEnds />
    {crestBanners.map(arc => <CrestBanner key={arc.slot} arc={arc} />)}
    <Banners />
    <Floodlights />
    <group rotation-y={Math.PI}><MainStand /></group>
  </>
}

function MainStand() {
  const { walls, roofs, mullions, frames, blueTrim, panes, glass, units } = useMemo(() => {
    const { shape, blocks } = stadium
    const tiers = blocks.filter(b => b.slot === 'N').map(b => b.profile)
    const top = Math.max(...tiers.map(tierTop))
    const back = Math.max(...tiers.map(tierBack)) + shape.r0
    const w = shape.northHalfLength ?? shape.a
    const walls: Matrix4[] = [], roofs: Matrix4[] = [], mullions: Matrix4[] = [], frames: Matrix4[] = [], blueTrim: Matrix4[] = [], units: Matrix4[] = []
    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => boxMatrix(x, y, z, 0, sx, sy, sz)
    const floor = top + 1.2
    const height = 3.2
    walls.push(box(0, floor / 2, back + 6, w*2, floor, 11))
    walls.push(box(0, floor + 2.6, back + 7, w*2, 5.2, 9))
    walls.push(box(0, floor, back + 5.5, w*2 + 1, 0.4, 12.5))
    walls.push(box(0, floor + height, back + 5.5, w*2 + 1, 0.44, 13.2))
    roofs.push(box(0, floor + height+1.9, back + 6, w*2+1, 0.3, 12))
    // a narrow canopy over the box balcony, dipping towards the pitch, with a white lip and the air-conditioning units on top
    const canopy = [back - 0.9, back - 3.4]
    roofs.push(box(0, floor + height + 0.25, back - 0.3, w*2 + 1, 0.06, 1.6))
    roofs.push(beamMatrix(v(0, floor + height + 0.15, canopy[0]), v(0, floor + height - 0.05, canopy[1]), w*2 + 1, 0.14))
    walls.push(box(0, floor + height - 0.12, canopy[1], w*2 + 1, 0.32, 0.12))
    for (let i = -w + 6; i < w - 4; i += 8) units.push(box(i, floor + height + 0.62, back - 1.9, 1.9, 0.9, 1.1))
    for (let i = -w + 10; i < w - 6; i += 8) units.push(box(i, floor + height + 0.6, back + 0.1, 1.5, 0.8, 1.0))
    for (let i = -w; i <= w; i+=2) {
      mullions.push(box(i, floor + height/2, back+0.68, 0.12, height, 0.26))
      mullions.push(box(i, floor + height+1, back+1.8, 0.09, 1.8, 0.2))
      if (i%6 === 0) walls.push(box(i, 2.4, back+12, 0.65, 4.8, 1.3))
    }
    for (let i = -w+5; i < w; i+=10) {
      frames.push(box(i, floor + height+2.55, back+7, 3.5, 1.1, 2))
      frames.push(box(i, 9, back+11.7, 9.85, 8.6, 0.5))
      blueTrim.push(box(i, 8.8, back+12, 9.7, 4.7, 0.16))
    }
    for (const h of [4.6, floor - 0.3, floor + height - 0.42]) blueTrim.push(box(0, h, back + 12.1, 2*w, 0.45, 0.45))
    frames.push(box(0, floor/2+2.3, back+12.6, 23, floor-4.6, 1.4))
    for (let k = 0; k < 3; k++) blueTrim.push(box(0, 6+k*3.1, back+13.4, 21, 1.7, 0.2))
    const glass = glassTexture(height)
    const panes = [[back+0.79, floor, height], [back+1.91, floor+height, 1.8], [back+11.6, 0, 4.6]].map(([z,y,h]) =>
      band([{ paths: [[[w,z],[-w,z]]], y }, { paths: [[[w,z],[-w,z]]], y: y+h }]))
    return { walls, roofs, mullions, frames, blueTrim, panes, glass, units }
  }, [])
  return <>
    <Members matrices={walls}><meshStandardMaterial color="#c1c3c4" roughness={0.88} /></Members>
    <Members matrices={roofs}><meshStandardMaterial color="#466a8e" emissive="#0c1928" roughness={0.8} /></Members>
    <Members matrices={mullions}><meshStandardMaterial color="#40454d" /></Members>
    <Members matrices={frames}><meshStandardMaterial color="#4d535f" /></Members>
    <Members matrices={units}><meshStandardMaterial color="#b9bfc6" roughness={0.65} metalness={0.25} /></Members>
    <Members matrices={blueTrim}><meshStandardMaterial color="#164897" emissive="#051637" /></Members>
    {panes.map((geometry,i) => <mesh key={i} geometry={geometry} raycast={noRaycast}>
      <meshStandardMaterial color="#293b52" emissive="#ffecc9" emissiveMap={glass} emissiveIntensity={i === 1 ? 0.22 : 0.64} side={2} roughness={0.27} />
    </mesh>)}
  </>
}

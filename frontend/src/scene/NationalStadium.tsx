import { useMemo } from 'react'
import { Matrix4, Vector3 } from 'three'
import { SLOTS, rowDepth, rowHeight, slotLength, tierBack, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import { MIRROR } from './evening'
import { useCladding } from './architecture'
import { along, band, beamMatrix, boxMatrix, noRaycast, segPaths, whole } from './band'
import { paint } from './canvasTextures'
import { useConcrete } from './concrete'
import { useGrain } from './grain'
import { boxDecks, frontOf, rear, serviceDepth, serviceWidth } from './layout'
import { Members } from './Members'
import { NationalTrack } from './NationalTrack'
import { fillSpread, signFont } from './signFont'
import { SHELL, canopyShell, ribX, ribY, sectorFences, topBand, topBandTexture } from './nationalBowl'
import { useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'
import { Surroundings } from './Surroundings'
import { FloodRig, LampBank } from './Floodlights'

const FACADE = 37
const SPOTS = [[-82.8, -80.2], [-78.8, 85.5], [79.8, 86.7], [82.4, -86.3]]
const point = (x: number, y: number, z: number) => new Vector3(x, y, z)

function buildShell() {
  const { shape, roof } = stadium
  const slots = SLOTS.filter((slot) => slotLength(shape, slot, FACADE) > 0)
  const full = whole(slots)
  const top = tierTop(rear) + 1.17
  const stem = segPaths(shape, full, FACADE)
  const wall = band([{ paths: stem, y: -0.61 }, { paths: stem, y: top }])
  const profile = (slot: typeof slots[number]) => slot === 'N' ? boxDecks.get(slot)?.upper ?? frontOf(slot) : frontOf(slot)
  const deck = band([
    { paths: segPaths(shape, full, (slot) => tierBack(profile(slot)) + 0.24), y: top },
    { paths: stem, y: top },
  ])
  const piers: Matrix4[] = []
  const stone: Matrix4[] = []
  const pale: Matrix4[] = []
  const floor: Matrix4[] = []
  const glass: Matrix4[] = []
  const lit: Matrix4[] = []
  const frames: Matrix4[] = []
  const rail: Matrix4[] = []
  const openings: Matrix4[] = []
  const lights: Matrix4[] = []
  const trim: Matrix4[] = []
  const box = (into: Matrix4[], x: number, y: number, z: number, w: number, h: number, d: number, rot = 0) =>
    into.push(boxMatrix(x, y, z, rot, w, h, d))

  // a glazed window in a pale frame with bars, its face `out` metres off the given point; every fourth or so has a light on
  const pane = (x: number, y: number, z: number, w: number, h: number, rot: number, out: number, bars: [number, number]) => {
    const part = (into: Matrix4[], u: number, v: number, sw: number, sh: number, d: number, depth: number) =>
      box(into, x + u * Math.cos(rot) + d * out * Math.sin(rot), y + v, z - u * Math.sin(rot) + d * out * Math.cos(rot), sw, sh, depth, rot)
    part(Math.abs(Math.sin(x * 12.9 + y * 4.1 + z * 78.2) * 43758.5) % 1 < 0.24 ? lit : glass, 0, 0, w, h, 0, 0.1)
    for (const side of [-1, 1]) {
      part(frames, side * w / 2, 0, 0.16, h + 0.16, 0.08, 0.2)
      part(frames, 0, side * h / 2, w, 0.16, 0.08, 0.2)
    }
    for (let i = 1; i < bars[0]; i++) part(frames, w * (i / bars[0] - 0.5), 0, 0.09, h, 0.05, 0.12)
    for (let i = 1; i < bars[1]; i++) part(frames, 0, h * (i / bars[1] - 0.5), w, 0.09, 0.05, 0.12)
  }

  for (const { x, z, rot } of along(segPaths(shape, full, FACADE + 0.24), 4.65)) {
    box(piers, x, 7.72, z, 0.58, 16.25, 0.75, rot)
    const [wx, wz, facing] = [x + 2.325 * Math.sin(rot), z + 2.325 * Math.cos(rot), rot - Math.PI / 2]
    pane(wx, 8.5, wz, 3.1, 4.38, facing, Math.sign(wx * Math.sin(facing) + wz * Math.cos(facing)), [3, 3])
    box(openings, wx, 1.88, wz, 3.2, 3.2, 0.22, facing)
  }

  const serviceZ = shape.r0 + rowDepth(frontOf('S'), serviceDepth) - 0.2
  box(stone, 0, 2.22, serviceZ, serviceWidth, 4.45, 0.5)
  for (const x of [-4.6, 0, 4.6]) {
    box(openings, x, 1.78, serviceZ - 0.28, 4.06, 3.32, 0.12)
    box(trim, x, 3.63, serviceZ - 0.5, 4.19, 0.38, 0.75)
    for (let y = 0.2; y < 3.39; y += 0.18) box(rail, x, y, serviceZ - 0.36, 4, 0.026, 0.042)
  }
  box(floor, 0, 0.02, (serviceZ + shape.r0) / 2, serviceWidth, 0.035, serviceZ - shape.r0)
  // white retaining walls stepping up with the rows on both sides of the passage, set just inside the stand's end caps
  const front = frontOf('S')
  for (const side of [-1, 1]) {
    for (let r = 0; r < serviceDepth; r++) {
      const [z0, z1] = [r, r + 1].map((k) => shape.r0 + rowDepth(front, k))
      const h = rowHeight(front, r + 1)
      box(pale, side * (serviceWidth / 2 - 0.13), h / 2, (z0 + z1) / 2, 0.24, h, z1 - z0)
    }
  }

  box(stone, -1, 8.5, -92.3, 94.2, 18.2, 4.9)
  for (const [y, h, d] of [[0.35, 0.7, 5.3], [4.1, 0.3, 5.4], [5.1, 1.15, 5.85], [16.4, 0.38, 5.45], [17.5, 0.6, 5.9], [18, 0.35, 6.05]]) {
    box(trim, -1, y, -92.55, 95, h, d)
  }
  for (let x = -44; x <= 43; x += 4.9) {
    box(trim, x, 10.77, -95.11, 0.72, 10.8, 0.9)
    for (const y of [5.52, 16.05]) box(trim, x, y, -95.16, 1.02, 0.38, 1.05)
    pane(x + 2.45, 12.55, -94.8, 2.2, 3.5, 0, -1, [2, 3])
    box(trim, x + 2.45, 10.45, -94.85, 3.2, 0.3, 0.3)
    pane(x + 2.45, 8.45, -94.8, 2.2, 3, 0, -1, [2, 3])
    box(openings, x + 2.43, 1.68, -94.85, 2.8, 3.35, 0.18)
    box(lights, x + 2.43, 3.18, -95, 1.7, 0.1, 0.12)
  }
  for (let y = 0.85; y < 16; y += 0.72) box(openings, -1, y, -94.76, 93.8, 0.03, 0.04)
  // the far side block, with the press cabin on short pillars above it
  box(stone, 0, 8.3, 93.6, 50, 17.2, 7.2)
  for (let x = -22.5; x <= 22.5; x += 4.5) {
    box(piers, x, 7.7, 97.4, 0.55, 16, 0.45)
    box(lights, x, 3.48, 97.51, 2.6, 0.09, 0.2)
    if (x === 22.5) continue
    pane(x + 2.25, 8.5, 97.25, 3.4, 4.2, 0, 1, [3, 3])
    box(openings, x + 2.25, 1.8, 97.3, 3.7, 3.3, 0.25)
  }
  for (let x = -22; x <= 22; x += 5.5) box(pale, x, 17.6, 90.2, 0.5, 1.5, 0.5)
  box(pale, 0, 19.8, 93.4, 50, 3, 7.6)
  box(trim, 0, 21.45, 93.2, 50.8, 0.3, 8.4)
  box(openings, -3, 19.85, 89.52, 41, 1.35, 0.12)
  for (let x = -23.5; x <= 17.5; x += 2.05) box(rail, x, 19.85, 89.42, 0.14, 1.4, 0.1)

  const canopy = canopyShell()
  const ribs: Matrix4[] = []
  const curve = Array.from({ length: 13 }, (_, i) => i / 12)
  const onRib = (i: number, t: number) => point(ribX(i), ribY(t) - 0.05, -shape.r0 - roof.inner - (roof.outer - roof.inner) * t)
  for (let i = 0; i <= SHELL.bays; i++) {
    curve.slice(1).forEach((t, j) => ribs.push(beamMatrix(onRib(i, curve[j]), onRib(i, t), 0.3, 0.3 + t * 0.6)))
    if (i < SHELL.bays) box(lights, ribX(i) + 2, ribY(0.04) - 0.12, -shape.r0 - roof.inner - 0.9, 0.75, 0.12, 0.27)
  }
  // the canopy is cantilevered off the rear wall: the wall rises into its underside and each rib lands on a pilaster
  const backing = { front: -90.65, base: 13.4, top: ribY(1) + 0.6 }
  const back = -shape.r0 - roof.outer
  box(stone, SHELL.centre, (backing.base + backing.top) / 2, (backing.front + back) / 2, SHELL.width - 0.2, backing.top - backing.base, backing.front - back)
  for (let i = 0; i <= SHELL.bays; i++) {
    const head = ribY((-backing.front - shape.r0 - roof.inner) / (roof.outer - roof.inner)) + 0.24
    const base = tierTop(boxDecks.get('N')!.upper)
    box(trim, ribX(i), (base + head) / 2, backing.front + 0.16, 0.58, head - base, 0.86)
  }
  const title = paint(4508, 96, (g) => {
    g.fillStyle = '#36352e'
    g.font = signFont(700, 52, false, 'serif')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fillSpread(g, 'НАЦИОНАЛЕН СТАДИОН „ВАСИЛ ЛЕВСКИ“', 2254, 50, 3700)
  })

  const board = paint(2200, 70, (g) => {
    g.fillStyle = '#e8c73c'
    g.fillRect(0, 0, 2200, 70)
    g.fillStyle = '#1d2a33'
    g.font = signFont(700, 54, false, 'serif')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fillSpread(g, 'ПФК СЕПТЕМВРИ СОФИЯ', 1100, 38, 1500)
  })

  return { wall, deck, canopy, piers, stone, pale, floor, glass, lit, frames, rail, openings, lights, trim, ribs, title, board, fences: sectorFences(), band: topBand(), bandBack: topBand(0.06) }
}

function Shell() {
  const clad = useCladding()
  const g = useMemo(buildShell, [])
  const crest = useCrest()
  const bandMap = useMemo(() => topBandTexture(crest), [crest])
  const { maps } = useConcrete()
  const grain = useGrain()
  return (
    <>
      {[g.wall, g.deck].map((geometry) => <mesh key={geometry.id} geometry={geometry} raycast={noRaycast} receiveShadow>
        <meshStandardMaterial {...maps} color="#f2ead8" emissive="#605a4d" roughness={0.96} side={2} {...clad({ bay: [4.65, 3.4], dark: [0], scan: 0, wear: 0.4 })} />
      </mesh>)}
      <mesh geometry={g.canopy.under} raycast={noRaycast} castShadow receiveShadow>
        <meshStandardMaterial color="#e9e8e1" emissive="#3a3c3e" roughness={0.8} side={2} {...grain('membrane')} />
      </mesh>
      <mesh geometry={g.canopy.top} raycast={noRaycast} castShadow>
        <meshStandardMaterial color="#c6c8c2" emissive="#26282a" roughness={0.8} side={2} {...grain('membrane')} />
      </mesh>
      <Members matrices={g.piers}><meshStandardMaterial color="#cbc6b8" emissive="#56524a" roughness={0.94} {...clad({ world: true, bay: [40, 2.4], dark: [0], lip: true, scan: 0.5, wear: 0.4 })} /></Members>
      <Members matrices={g.stone} receiveShadow><meshStandardMaterial color="#e6ddc8" emissive="#645d4d" roughness={0.94} {...clad({ world: true, bay: [3.2, 1.6], dark: [0, 16.7], lip: true, scan: 0.3, wear: 0.4 })} /></Members>
      <Members matrices={g.trim}><meshStandardMaterial color="#efe7d3" emissive="#686153" roughness={0.91} {...clad({ world: true, bay: [4.9, 40], lip: true, scan: 0.3, wear: 0.4 })} /></Members>
      <Members matrices={g.pale}><meshStandardMaterial color="#ecece6" emissive="#38383a" roughness={0.9} {...clad({ world: true, bay: [2, 0.9], lip: true, scan: 0.4, wear: 0.4 })} /></Members>
      <Members matrices={g.floor}><meshStandardMaterial color="#c8c8c1" roughness={0.95} {...clad({ world: true, bay: [2, 2], scan: 0.4 })} /></Members>
      <Members matrices={g.glass}><meshStandardMaterial color="#233943" roughness={0.22} metalness={0.55} emissive="#152125" {...MIRROR} /></Members>
      <Members matrices={g.lit}><meshStandardMaterial color="#6b5a3c" emissive="#e0a85a" emissiveIntensity={0.75} roughness={0.4} /></Members>
      <Members matrices={g.frames}><meshStandardMaterial color="#e2ddd0" emissive="#4d4940" roughness={0.8} /></Members>
      <Members matrices={g.openings}><meshStandardMaterial color="#272929" roughness={0.86} /></Members>
      <Members matrices={g.rail}><meshStandardMaterial color="#a3a99f" roughness={0.67} /></Members>
      <Members matrices={g.ribs}><meshStandardMaterial color="#f1f0ea" emissive="#46484a" roughness={0.72} /></Members>
      <Members matrices={g.fences}><meshStandardMaterial color="#eef0ec" emissive="#4a4d50" roughness={0.6} /></Members>
      <mesh geometry={g.band} raycast={noRaycast}>
        <meshBasicMaterial map={bandMap} color={[0.9, 0.9, 0.9]} side={2} />
      </mesh>
      <mesh geometry={g.bandBack} raycast={noRaycast}><meshStandardMaterial color="#8e938f" roughness={0.8} side={2} /></mesh>
      <mesh position={[0, 22.2, 89.5]} rotation-y={Math.PI} raycast={noRaycast}>
        <planeGeometry args={[40, 1.27]} />
        <meshBasicMaterial map={g.board} />
      </mesh>
      <mesh position={[0, 22.2, 89.56]} raycast={noRaycast}><planeGeometry args={[40, 1.27]} /><meshStandardMaterial color="#8e938f" roughness={0.8} /></mesh>
      <Members matrices={g.lights}><meshBasicMaterial color="#cbd2c8" /></Members>
      <mesh position={[-1, 5.16, -95.7]} rotation-y={Math.PI} raycast={noRaycast}>
        <planeGeometry args={[62, 1.32]} />
        <meshBasicMaterial map={g.title} transparent depthWrite={false} />
      </mesh>
    </>
  )
}

function buildTowers() {
  const posts: Matrix4[] = []
  const lamps: Matrix4[] = []
  const mounts: Matrix4[] = []
  const rackY = 44
  const head = { width: 4, height: 9.5 }
  for (const [x, z] of SPOTS) {
    const yaw = Math.atan2(-x, -z)
    const at = (u: number, y: number, v: number) => point(x + u * Math.cos(yaw) + v * Math.sin(yaw), y, z - u * Math.sin(yaw) + v * Math.cos(yaw))
    const corner = (i: number, y: number) => {
      const half = 1.72 - 1.27 * Math.min(y / 39, 1)
      return at((i % 2 ? 1 : -1) * half, y, (i >= 2 ? 1 : -1) * half)
    }
    const add = (a: Vector3, b: Vector3, w: number) => posts.push(beamMatrix(a, b, w))
    for (let i = 0; i < 4; i++) {
      add(corner(i, 0), corner(i, 39), 0.21)
      add(corner(i, 39), at(0, 51, 0), 0.11)
    }
    for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]]) {
      for (let row = 0; row < 13; row++) {
        const y = row * 3
        add(corner(a, y), corner(b, y), 0.105)
        add(corner(a, y), corner(b, y + 3), 0.075)
        add(corner(b, y), corner(a, y + 3), 0.075)
      }
    }
    for (const u of [-2, 2]) add(at(u, rackY - head.height / 2, 0.62), at(u, rackY + head.height / 2, 0.62), 0.2)
    for (let row = 0; row < 12; row++) {
      const y = rackY + (row - 5.5) * 0.79
      add(at(-2, y, 0.61), at(2, y, 0.61), 0.11)
      for (let col = 0; col < 5; col++) {
        const u = (col - 2) * 0.75
        mounts.push(beamMatrix(at(u, y, 0.57), at(u, y, 0.95), 0.58))
        lamps.push(beamMatrix(at(u, y, 0.94), at(u, y, 1), 0.46))
      }
    }
    mounts.push(boxMatrix(x, 0.23, z, yaw, 4.65, 1.4, 4.65))
  }
  return { posts, mounts, lamps }
}

function Towers() {
  const g = useMemo(buildTowers, [])
  return (
    <>
      <Members matrices={g.posts}><meshStandardMaterial color="#a6aca7" metalness={0.3} roughness={0.59} /></Members>
      <Members matrices={g.mounts}><meshStandardMaterial color="#525b57" roughness={0.82} /></Members>
      <LampBank matrices={g.lamps} mast tube />
      <FloodRig positions={[0, 2, 1, 3].map((i) => [SPOTS[i][0], 43, SPOTS[i][1]])} />
    </>
  )
}

function WestBoard() {
  const grain = useGrain()
  const texture = useScoreScreen(10, 5.7)
  const z = stadium.shape.b
  const x = -stadium.shape.a - stadium.shape.r0 - 35.6
  return (
    <group position={[x, 20.35, z]} rotation-y={Math.PI / 2}>
      <mesh position-z={-0.35} raycast={noRaycast}>
        <boxGeometry args={[15, 6.5, 0.64]} />
        <meshStandardMaterial color="#4c5258" roughness={0.75} {...grain('plaster')} />
      </mesh>
      <mesh raycast={noRaycast}>
        <planeGeometry args={[10, 5.7]} />
        <meshBasicMaterial map={texture} color={SCREEN_GAIN} />
      </mesh>
      {[-5.7, 5.7].map((u) => <mesh key={u} position={[u, -6.2, -0.5]} raycast={noRaycast}>
        <boxGeometry args={[0.48, 7.7, 0.55]} />
        <meshStandardMaterial color="#4d5657" roughness={0.86} />
      </mesh>)}
    </group>
  )
}

export function NationalStadium() {
  return (
    <>
      <Surroundings reach={FACADE + 3} paved={14} />
      <NationalTrack />
      <Shell />
      <Towers />
      <WestBoard />
    </>
  )
}

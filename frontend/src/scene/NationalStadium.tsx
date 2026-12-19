import { useMemo } from 'react'
import { Matrix4, Vector3 } from 'three'
import { SLOTS, rowDepth, rowHeight, slotLength, tierBack, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import { along, band, beamMatrix, boxMatrix, noRaycast, segPaths, whole } from './band'
import { paint } from './canvasTextures'
import { useConcrete } from './concrete'
import { boxDecks, deckTop, frontOf, rear, serviceDepth, serviceWidth } from './layout'
import { Members } from './Members'
import { NationalTrack } from './NationalTrack'
import { useScoreScreen } from './useScoreScreen'
import { Surroundings } from './Surroundings'

const FACADE = 37
const SPOTS = [[-82.8, -80.2], [-78.8, 85.5], [79.8, 86.7], [82.4, -86.3]]
const CANOPY = { width: 94.2, centre: -1 }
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
  const rail: Matrix4[] = []
  const openings: Matrix4[] = []
  const lights: Matrix4[] = []
  const trim: Matrix4[] = []
  const box = (into: Matrix4[], x: number, y: number, z: number, w: number, h: number, d: number, rot = 0) =>
    into.push(boxMatrix(x, y, z, rot, w, h, d))

  for (const { x, z, rot } of along(segPaths(shape, full, FACADE + 0.24), 4.65)) {
    box(piers, x, 7.72, z, 0.58, 16.25, 0.75, rot)
    box(glass, x + 2.24 * Math.sin(rot), 8.5, z + 2.24 * Math.cos(rot), 3.75, 4.38, 0.24, rot)
    box(openings, x + 1.99 * Math.sin(rot), 1.88, z + 1.99 * Math.cos(rot), 3.6, 3.2, 0.22, rot)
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
    box(glass, x + 2.43, 10.7, -94.83, 2.65, 6.9, 0.18)
    box(openings, x + 2.43, 1.68, -94.85, 2.8, 3.35, 0.18)
    box(lights, x + 2.43, 3.18, -95, 1.7, 0.1, 0.12)
  }
  for (let y = 0.85; y < 16; y += 0.72) box(openings, -1, y, -94.76, 93.8, 0.03, 0.04)
  box(stone, 0, 9.1, 93.2, 76, 18.9, 8)
  for (let x = -36; x <= 36; x += 4.5) {
    box(piers, x, 7.7, 97.4, 0.55, 16, 0.45)
    box(glass, x + 2.25, 8.5, 97.3, 3.8, 4.2, 0.21)
    box(openings, x + 2.25, 1.8, 97.3, 3.7, 3.3, 0.25)
    box(lights, x + 2.25, 3.48, 97.51, 2.6, 0.09, 0.2)
  }
  box(trim, 0, 20.25, 91.4, 76.6, 0.45, 10.1)
  box(glass, 0, 18.77, 86.38, 74, 2.5, 0.22)
  box(glass, 0, 18.77, 97.31, 74, 2.5, 0.22)
  box(stone, 0, 17.17, 91.4, 76, 0.9, 10)
  box(openings, 0, 17.25, 86.31, 40, 0.45, 0.12)
  for (let x = -36; x <= 36; x += 2) {
    box(rail, x, 18.8, 86.24, 0.08, 2.7, 0.14)
    box(rail, x, 18.8, 97.42, 0.08, 2.7, 0.14)
  }

  const x = (side: number) => CANOPY.centre + side * CANOPY.width / 2
  const roofPath = (d: number) => [[[x(-1), -shape.r0 - d], [x(1), -shape.r0 - d]] as [number, number][]]
  const canopy = band([
    { paths: roofPath(roof.inner), y: roof.hInner - 0.28 },
    { paths: roofPath(roof.inner), y: roof.hInner + 0.17 },
    { paths: roofPath(roof.outer), y: roof.hOuter + 0.17 },
    { paths: roofPath(roof.outer), y: roof.hOuter - 0.25 },
    { paths: roofPath(roof.inner), y: roof.hInner - 0.28 },
  ])
  const ribs: Matrix4[] = []
  const skylines: Matrix4[] = []
  const curve = Array.from({ length: 10 }, (_, i) => i / 9)
  for (let i = 0; i < 23; i++) {
    const cx = x(-1) + 2 + i * 4.1
    const rib = (t: number) => {
      const d = roof.inner + (roof.outer - roof.inner) * t
      return point(cx, deckTop(d) - 0.43 - 4.4 * t ** 4, -shape.r0 - d)
    }
    curve.slice(1).forEach((t, j) => ribs.push(beamMatrix(rib(curve[j]), rib(t), 0.27, 0.42 + t * 0.56)))
    skylines.push(beamMatrix(point(cx, roof.hInner + 0.23, -shape.r0 - roof.inner), point(cx, roof.hOuter + 0.23, -shape.r0 - roof.outer), 0.095))
    box(lights, cx, roof.hInner - 0.48, -shape.r0 - roof.inner - 0.9, 0.75, 0.12, 0.27)
  }
  for (const d of [roof.inner + 3.5, roof.inner + 8.4, roof.outer - 8, roof.outer - 2]) {
    box(ribs, CANOPY.centre, deckTop(d) - 0.43, -shape.r0 - d, CANOPY.width, 0.2, 0.2)
  }
  // the canopy is cantilevered off the rear wall: the wall rises into its underside and each rib lands on a pilaster
  const backing = { front: -90.65, base: 13.4, top: roof.hOuter - 0.28 }
  const back = -shape.r0 - roof.outer
  box(stone, CANOPY.centre, (backing.base + backing.top) / 2, (backing.front + back) / 2, CANOPY.width - 0.2, backing.top - backing.base, backing.front - back)
  for (let i = 0; i < 23; i++) {
    const cx = x(-1) + 2 + i * 4.1
    const t = (-backing.front - shape.r0 - roof.inner) / (roof.outer - roof.inner)
    const seat = deckTop(-backing.front - shape.r0) - 0.43 - 4.4 * t ** 4
    const base = tierTop(boxDecks.get('N')!.upper)
    const head = seat + 0.24
    box(trim, cx, (base + head) / 2, backing.front + 0.16, 0.58, head - base, 0.86)
  }
  const title = paint(2048, 96, (g) => {
    g.fillStyle = '#36352e'
    g.font = '600 52px Georgia, serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('Н А Ц И О Н А Л Е Н   С Т А Д И О Н   В А С И Л   Л Е В С К И', 1024, 50)
  })

  return { wall, deck, canopy, piers, stone, pale, floor, glass, rail, openings, lights, trim, ribs, skylines, title }
}

function Shell() {
  const g = useMemo(buildShell, [])
  const { maps, color } = useConcrete()
  return (
    <>
      {[g.wall, g.deck].map((geometry) => <mesh key={geometry.id} geometry={geometry} raycast={noRaycast} receiveShadow>
        <meshStandardMaterial {...maps} color={color} roughness={0.96} side={2} />
      </mesh>)}
      <mesh geometry={g.canopy} raycast={noRaycast} castShadow receiveShadow>
        <meshStandardMaterial color="#777974" roughness={0.86} side={2} />
      </mesh>
      <Members matrices={g.piers}><meshStandardMaterial color="#777873" roughness={0.94} /></Members>
      <Members matrices={g.stone}><meshStandardMaterial color="#a6a6a0" roughness={0.94} /></Members>
      <Members matrices={g.trim}><meshStandardMaterial color="#beb8a9" roughness={0.91} /></Members>
      <Members matrices={g.pale}><meshStandardMaterial color="#e4e4de" roughness={0.9} /></Members>
      <Members matrices={g.floor}><meshStandardMaterial color="#c8c8c1" roughness={0.95} /></Members>
      <Members matrices={g.glass}><meshStandardMaterial color="#233943" roughness={0.22} metalness={0.55} emissive="#152125" /></Members>
      <Members matrices={g.openings}><meshStandardMaterial color="#272929" roughness={0.86} /></Members>
      <Members matrices={g.rail}><meshStandardMaterial color="#a3a99f" roughness={0.67} /></Members>
      <Members matrices={g.ribs}><meshStandardMaterial color="#626a66" roughness={0.92} /></Members>
      <Members matrices={g.skylines}><meshStandardMaterial color="#81847f" roughness={0.89} /></Members>
      <Members matrices={g.lights}><meshBasicMaterial color="#cbd2c8" /></Members>
      <mesh position={[-1, 5.16, -95.49]} rotation-y={Math.PI} raycast={noRaycast}>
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
      <Members matrices={g.lamps} tube><meshBasicMaterial color={[3.15, 3.25, 3.45]} /></Members>
      {SPOTS.map(([x, z], i) => <spotLight
        key={x}
        position={[x, 43, z]}
        color="#f0f3ff"
        intensity={i === 0 ? 1.8 : 1.45}
        decay={0}
        angle={0.86}
        penumbra={0.8}
        castShadow={i === 0}
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.055}
        shadow-bias={-0.00015}
        shadow-camera-near={20}
        shadow-camera-far={260}
      />)}
    </>
  )
}

function WestBoard() {
  const texture = useScoreScreen()
  const z = stadium.shape.b
  const x = -stadium.shape.a - stadium.shape.r0 - 35.6
  return (
    <group position={[x, 20.35, z]} rotation-y={Math.PI / 2}>
      <mesh position-z={-0.35} raycast={noRaycast}>
        <boxGeometry args={[15, 6.5, 0.64]} />
        <meshStandardMaterial color="#34383c" roughness={0.75} />
      </mesh>
      <mesh raycast={noRaycast}>
        <planeGeometry args={[10, 5.7]} />
        <meshBasicMaterial map={texture} color={[1.12, 1.12, 1.12]} />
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
      <Surroundings reach={FACADE + 3} />
      <NationalTrack />
      <Shell />
      <Towers />
      <WestBoard />
    </>
  )
}

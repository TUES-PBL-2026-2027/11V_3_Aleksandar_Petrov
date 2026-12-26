import { useMemo } from 'react'
import { type BufferAttribute, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SLOTS, pathPoint, tierTop } from '../stadium/geometry'
import { rng } from '../rng'
import { stadium } from '../store'
import { MIRROR } from './evening'
import { useCladding } from './architecture'
import { type Path, type Seg, along, band, boxMatrix, noRaycast, segPaths, whole } from './band'
import { GLASS_BAY, glassTexture, paint } from './canvasTextures'
import { ringGeometry } from './extrude'
import { CORE, SKIN, facadeD, mainSlot, rear } from './layout'
import { Members } from './Members'
import { useCrest } from './useCrest'

const { shape } = stadium
const STEPS = 16
const DOOR = { width: 3.2, height: 3.4, depth: 0.3, at: [0.2, 0.8] }
// the glass front of the main side: its plane, half its width as a fraction of the side, and the arch cut out of the lamellas above it
const FRONT = { d: SKIN.base + 2, half: 0.44, apex: 17, flat: 0.3, points: 96 }
const CREST = { y: 11, height: 7 }
// one pane of the curtain wall and the height of its texture
const PANE = { width: 1.8, row: 2.2, tall: 17.6 }
const SLAT = { rail: 2.44, pitch: 0.55, pieces: 4, rows: 8 }

/** the lower edge of the lamellas at fraction s of the main side */
function arch(s: number) {
  const t = Math.max(0, Math.min(1, (Math.abs(s - 0.5) / FRONT.half - FRONT.flat) / (1 - FRONT.flat)))
  return SKIN.ground + (FRONT.apex - SKIN.ground) * (1 - t * t)
}

/** replaces the v of the uv with the height, so horizontal lines stay level along the arch */
function levelUv(g: BufferGeometry, from: number) {
  const at = g.getAttribute('position')
  const uv = g.getAttribute('uv') as BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setY(i, at.getY(i) - from)
  return g
}

function buildExterior() {
  const at = (segs: Seg[], d: number) => segPaths(shape, segs, d)
  const front = mainSlot!
  const sides = whole(SLOTS.filter((s) => s !== front))
  const columns = (from: number, to: number, y: (s: number) => number, d: (s: number) => number): Path => (
    Array.from({ length: FRONT.points + 1 }, (_, i) => {
      const s = from + ((to - from) * i) / FRONT.points
      const p = pathPoint(shape, front, s, d(y(s)))
      return [p.x, p.z, y(s)]
    })
  )
  // the pillow: one smooth sheet, its lower edge raised into the arch on the main side
  const rows = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS)
  const facade = mergeGeometries([
    band(rows.map((t) => {
      const y = SKIN.ground + (SKIN.top - SKIN.ground) * t
      return { paths: at(sides, facadeD(y)), y }
    })),
    band(rows.map((t) => ({ paths: [columns(0, 1, (s) => arch(s) + (SKIN.top - arch(s)) * t, facadeD)], y: 0 }))),
  ].map((g) => levelUv(g, SKIN.ground)))

  const flat = (a: Path[], b: Path[], y: number) => band([{ paths: a, y }, { paths: b, y }])
  const wall = (paths: Path[], y0: number, y1: number) => band([{ paths, y: y0 }, { paths, y: y1 }])
  const [s0, s1] = [0.5 - FRONT.half, 0.5 + FRONT.half]
  const rest: Seg[] = [...sides, { slot: front, s0: 0, s1: s0 }, { slot: front, s0: s1, s1: 1 }]
  const glass = [wall(at(rest, SKIN.glass), SKIN.floor, SKIN.ground)]
  const soffit = flat(at(rest, SKIN.glass), at(rest, SKIN.base), SKIN.ground)
  // the underside of the lamellas where they overhang the glass
  const hood = band([{ paths: [columns(s0, s1, arch, () => FRONT.d)], y: 0 }, { paths: [columns(s0, s1, arch, facadeD)], y: 0 }])
  const mullions = along(at(rest, SKIN.glass), GLASS_BAY).map((p) => boxMatrix(p.x, (SKIN.floor + SKIN.ground) / 2, p.z, p.rot, 0.22, SKIN.ground - SKIN.floor, 0.1))
  const curtain = levelUv(band([
    { paths: [columns(s0, s1, () => SKIN.floor, () => FRONT.d)], y: 0 },
    { paths: [columns(s0, s1, arch, () => FRONT.d)], y: 0 },
  ]), SKIN.floor)
  for (const s of [s0, s1]) {
    const side: Path = [SKIN.glass, FRONT.d].map((d) => {
      const p = pathPoint(shape, front, s, d)
      return [p.x, p.z]
    })
    glass.push(wall([side], SKIN.floor, SKIN.ground))
  }
  const doors = SLOTS.flatMap((slot) => (slot.length === 1 && slot !== front ? DOOR.at : []).map((s) => {
    const p = pathPoint(shape, slot, s, SKIN.glass)
    return boxMatrix(p.x, SKIN.floor + DOOR.height / 2 + 0.6, p.z, Math.atan2(p.nx, p.nz), DOOR.width, DOOR.height, DOOR.depth)
  }))

  const core = ringGeometry(shape, [[CORE, SKIN.floor], [CORE, tierTop(rear) + 0.01]], false)
  return { facade, curtain, glass: mergeGeometries(glass), soffit, hood, mullions, doors, core }
}

/** silver louvres on thin vertical rails with the shaded inside showing between them */
function louvres() {
  const [pw, sh] = [128, 32]
  const rand = rng(2026)
  const t = paint(pw * SLAT.pieces, sh * SLAT.rows, (g) => {
    g.fillStyle = '#4d565f'
    g.fillRect(0, 0, g.canvas.width, g.canvas.height)
    for (let k = 0; k < SLAT.rows; k++) {
      for (let p = 0; p < SLAT.pieces; p++) {
        const v = Math.round(178 + rand() * 50)
        g.fillStyle = `rgb(${v},${v + 4},${v + 8})`
        g.fillRect(p * pw, k * sh, pw, sh * 0.58)
        g.fillStyle = '#eef1f4'
        g.fillRect(p * pw, k * sh, pw, 3)
      }
    }
    g.fillStyle = '#8b939c'
    for (let p = 0; p < SLAT.pieces; p++) g.fillRect(p * pw, 0, 5, g.canvas.height)
  })
  t.repeat.set(1 / (SLAT.rail * SLAT.pieces), 1 / (SLAT.pitch * SLAT.rows))
  t.anisotropy = 16
  return t
}

/** the curtain wall: panes mirroring the evening sky, the lit lobby behind the lowest ones */
function curtainTexture() {
  const [pw, panes] = [64, 4]
  const h = 512
  const rand = rng(88)
  const t = paint(pw * panes, h, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, h)
    for (const [stop, c] of [[0, '#5d7ea6'], [0.55, '#8fa3bd'], [0.74, '#4a5866'], [0.8, '#c79a66'], [1, '#6d4c30']]) sky.addColorStop(stop as number, c as string)
    g.fillStyle = sky
    g.fillRect(0, 0, pw * panes, h)
    const rows = PANE.tall / PANE.row
    for (let p = 0; p < panes; p++) {
      for (let k = 0; k < rows; k++) {
        g.fillStyle = `rgba(10,20,32,${rand() * 0.28})`
        g.fillRect(p * pw, (k * h) / rows, pw, h / rows)
      }
    }
    g.fillStyle = '#1b222b'
    for (let p = 0; p < panes; p++) g.fillRect(p * pw, 0, 4, h)
    for (let k = 0; k < rows; k++) g.fillRect(0, (k * h) / rows, pw * panes, 3)
  })
  t.repeat.set(1 / (PANE.width * panes), 1 / PANE.tall)
  return t
}

/** the club crest, stars and all, straight on the glass */
function Crest() {
  const logo = useCrest()
  const tex = useMemo(() => logo && paint(512, 650, (g) => g.drawImage(logo, 4, 4, 504, 642)), [logo])
  if (!tex) return null
  const p = pathPoint(shape, mainSlot!, 0.5, FRONT.d + 0.15)
  return (
    <mesh position={[p.x, CREST.y, p.z]} rotation-y={Math.atan2(p.nx, p.nz)} raycast={noRaycast}>
      <planeGeometry args={[CREST.height * 0.785, CREST.height]} />
      <meshBasicMaterial map={tex} transparent alphaTest={0.05} />
    </mesh>
  )
}

export function Exterior() {
  const clad = useCladding()
  const { facade, curtain, glass, soffit, hood, mullions, doors, core } = useMemo(buildExterior, [])
  const lamella = useMemo(louvres, [])
  const front = useMemo(curtainTexture, [])
  const warm = useMemo(() => glassTexture(SKIN.ground - SKIN.floor), [])
  return (
    <group>
      <mesh geometry={facade} raycast={noRaycast} receiveShadow>
        <meshStandardMaterial map={lamella} emissive="#ffffff" emissiveMap={lamella} emissiveIntensity={0.28} metalness={0.3} roughness={0.45} side={2} />
      </mesh>
      <mesh geometry={curtain} raycast={noRaycast}>
        <meshStandardMaterial map={front} emissive="#ffffff" emissiveMap={front} emissiveIntensity={0.45} roughness={0.15} metalness={0.3} side={2} />
      </mesh>
      <mesh geometry={hood} raycast={noRaycast}>
        <meshStandardMaterial color="#76808a" emissive="#76808a" emissiveIntensity={0.15} roughness={0.6} metalness={0.3} side={2} />
      </mesh>
      <mesh geometry={glass} raycast={noRaycast}>
        <meshStandardMaterial color="#0d1218" roughness={0.18} metalness={0.5} emissive="#ffffff" emissiveMap={warm} emissiveIntensity={0.8} envMapIntensity={0.8} {...MIRROR} side={2} />
      </mesh>
      <mesh geometry={soffit} raycast={noRaycast}>
        <meshStandardMaterial color="#2a2522" roughness={0.7} metalness={0.3} emissive="#ff9a55" emissiveIntensity={0.18} side={2} {...clad({ world: true, bay: [2.4, 2.4] })} />
      </mesh>
      <mesh geometry={core} raycast={noRaycast} receiveShadow>
        <meshStandardMaterial color="#2f333a" roughness={0.92} side={2} {...clad({ bay: [4.4, 3], scan: 0.5 })} />
      </mesh>
      <Members matrices={mullions}>
        <meshStandardMaterial color="#3a3530" roughness={0.45} metalness={0.5} />
      </Members>
      <Members matrices={doors}>
        <meshBasicMaterial color={[2.1, 1.5, 0.95]} toneMapped={false} />
      </Members>
      <Crest />
    </group>
  )
}

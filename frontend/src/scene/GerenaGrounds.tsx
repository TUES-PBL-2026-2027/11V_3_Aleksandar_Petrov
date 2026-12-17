import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Matrix4, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { AMBULANCE_PASSAGE, ambulanceBay, cornerStand, oldStand } from '../demo/georgiAsparuhov'
import { pathPoint, slotLength, tierBack, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import { type Path, type Seg, along, band, beamMatrix, boxMatrix, noRaycast } from './band'
import { paint } from './canvasTextures'
import { BANK, CORNER, FENCE, GATES, GATE_GAP, PLATEAU, SHOULDER, bermProfile, cornerBerm, padProfile, profileY } from './gerenaSite'
import { useConcrete } from './concrete'
import { look } from './layout'
import { Members } from './Members'

const { shape } = stadium
const STEP = 1.25
const TILE = 5

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}
const hash = (i: number, j: number) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function vnoise(x: number, z: number) {
  const [i, j] = [Math.floor(x), Math.floor(z)]
  const [fx, fz] = [smooth(x - i), smooth(z - j)]
  const [a, b, c, d] = [hash(i, j), hash(i + 1, j), hash(i, j + 1), hash(i + 1, j + 1)]
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz
}
type Hill = Seg & {
  profile: [number, number][]
  transition?: { profile: Hill['profile']; amount: (s: number) => number; rampToRear?: boolean }
}

const northBank = (slot: Seg['slot'], s0: number, s1: number): Hill => ({ slot, s0, s1, profile: BANK })
const terrace = (seg: Seg, profile = oldStand): Hill => ({
  ...seg, profile: bermProfile(tierBack(profile), tierTop(profile)),
})
const reaches = (slot: Seg['slot']) => stadium.blocks.reduce((end, block) => block.slot === slot ? Math.max(end, block.s1) : end, 0)

const corner: Hill = { slot: 'NE', s0: CORNER.s0, s1: CORNER.s1, profile: cornerBerm }
const rear = tierBack(oldStand)
const bay: Hill = { ...ambulanceBay, profile: [[0, 0], ...terrace(ambulanceBay).profile] }
const bayCentre = (bay.s0 + bay.s1) / 2
const hills: Hill[] = [
  { ...corner, transition: { profile: SHOULDER, amount: (s) => smooth((s - CORNER.s1 + 0.1) / 0.1) } },
  { ...northBank('NE', CORNER.s1, 1), transition: { profile: SHOULDER, amount: (s) => 1 - smooth((s - CORNER.s1) / 0.025) } },
  {
    ...northBank('SE', 0, bay.s0),
    transition: { profile: bay.profile, amount: (s) => smooth((s - bay.s0 + 0.13) / 0.13), rampToRear: true },
  },
  bay,
  terrace({ slot: 'SE', s0: bay.s1, s1: 1 }),
  terrace({ slot: 'S', s0: 0, s1: 1 }),
  // the kiosk stands behind the middle of B, on the bend's axis
  { ...terrace({ slot: 'SW', s0: 0, s1: reaches('SW') }), transition: { profile: padProfile(rear, tierTop(oldStand)), amount: (s) => smooth((0.11 - Math.abs(s - 1)) / 0.05) } },
]
const passageOf = ({ slot, s0 }: Hill) => slot === bay.slot && s0 === bay.s0 ? AMBULANCE_PASSAGE : null

/** height of a hill's surface at s along its slot and d behind the front line */
function heightAt(hill: Hill, s: number, d: number) {
  const { slot, profile, transition } = hill
  let y = profileY(profile, d)
  if (transition) {
    const next = transition.rampToRear && d < rear ? d * tierTop(oldStand) / rear : profileY(transition.profile, d)
    y += (next - y) * transition.amount(s)
  }
  const passage = passageOf(hill)
  if (passage) {
    const across = Math.abs(s - bayCentre) * slotLength(shape, slot, d)
    const flank = smooth((across - passage.width / 2) / 2.2)
    y = d >= passage.front && d <= passage.rear
      ? y + Math.max(0, passage.height + 0.8 - y) * (1 - flank)
      : -0.13 + (y + 0.13) * flank
  }
  return y
}

function hillGeometry() {
  const pos: number[] = []
  const uv: number[] = []
  const colour: number[] = []
  const index: number[] = []

  for (const hill of hills) {
    const { slot, s0, s1, profile, transition } = hill
    const passage = passageOf(hill)
    const start = profile[0][0]
    const end = Math.max(...[profile, transition?.profile ?? profile].map((p) => p[p.length - 1][0]), passage ? passage.rear + 1 : 0)
    const depths = [...new Set([start, ...Array.from({ length: Math.ceil(end) }, (_, i) => i + 1), rear, AMBULANCE_PASSAGE.front - 0.02, AMBULANCE_PASSAGE.front, AMBULANCE_PASSAGE.rear, AMBULANCE_PASSAGE.rear + 0.02])]
      .filter((d) => d >= start && d <= end)
      .sort((a, b) => a - b)
    const ns = Math.max(2, Math.ceil(slotLength(shape, slot, (start + end) / 2) * (s1 - s0) / STEP))
    const base = pos.length / 3
    for (let i = 0; i <= ns; i++) {
      const s = s0 + ((s1 - s0) * i) / ns
      for (const d of depths) {
        const { x, z } = pathPoint(shape, slot, s, d)
        const y = heightAt(hill, s, d)
        pos.push(x, y, z)
        uv.push(x / TILE, z / TILE)
        const tone = vnoise(x / 17 + 5, z / 17)
        const dry = smooth((vnoise(x / 7.5, z / 7.5 + 9) - 0.55) / 0.2) * 0.75
        const lush = 0.62 + 0.5 * tone
        colour.push(lush * (1 - dry) + 0.95 * dry, (0.8 + 0.3 * tone) * (1 - dry) + 0.8 * dry, (0.5 + 0.15 * tone) * (1 - dry) + 0.45 * dry)
      }
    }
    const at = (i: number, j: number) => base + i * depths.length + j
    for (let i = 0; i < ns; i++) {
      for (let j = 0; j < depths.length - 1; j++) {
        if (passage && (depths[j + 1] === passage.front || depths[j] === passage.rear)) {
          const s = s0 + ((s1 - s0) * (i + 0.5)) / ns
          const across = Math.abs(s - bayCentre) * slotLength(shape, slot, depths[j])
          if (across < passage.width / 2 + 0.3) continue
        }
        const [q, r, t, u] = [at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)]
        index.push(q, t, r, r, t, u)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new Float32BufferAttribute(colour, 3))
  geometry.setIndex(index)
  const joined = mergeVertices(geometry)
  joined.computeVertexNormals()
  return joined
}

function Hills() {
  const [map, normalMap] = useTexture(['/assets/textures/hill_color.jpg', '/assets/textures/hill_normal.jpg'], (list) => {
    list.forEach((t) => {
      t.wrapS = t.wrapT = RepeatWrapping
      t.anisotropy = 8
    })
    list[0].colorSpace = SRGBColorSpace
  })
  const geometry = useMemo(hillGeometry, [])
  return (
    <mesh geometry={geometry} raycast={noRaycast} receiveShadow>
      <meshStandardMaterial map={map} normalMap={normalMap} normalScale={[1.4, 1.4]} vertexColors roughness={1} side={DoubleSide} />
    </mesh>
  )
}

/** concrete laid on the hills: from d0 to d1 behind the front line, along part of a hill */
function paving(parts: { hill: Hill; s0: number; s1: number }[], d0: number, d1: number) {
  const depths = Array.from({ length: Math.ceil(d1 - d0) + 1 }, (_, i) => Math.min(d0 + i, d1))
  return band(depths.map((d) => ({
    y: 0.06,
    paths: parts.map(({ hill, s0, s1 }) => {
      const n = Math.ceil((slotLength(shape, hill.slot, d1) * (s1 - s0)) / STEP)
      return Array.from({ length: n + 1 }, (_, i) => {
        const s = s0 + ((s1 - s0) * i) / n
        const { x, z } = pathPoint(shape, hill.slot, s, d)
        return [x, z, heightAt(hill, s, d)]
      })
    }),
  })))
}

/** the retaining wall closing the strip where it stops short of the main stand */
function endWall(hill: Hill, s: number) {
  const from = hill.profile[0][0]
  const points = Array.from({ length: 33 }, (_, i) => {
    const d = from + (i / 32) * (hill.profile[hill.profile.length - 1][0] - from)
    const { x, z } = pathPoint(shape, hill.slot, s, d)
    return [x, z, heightAt(hill, s, d)] as Path[number]
  })
  return band([{ paths: [points.map(([x, z]) => [x, z])], y: -0.3 }, { paths: [points], y: 0.05 }])
}

/** the path along the back of the corner stand, the strip's end walls and the concrete the scoreboard stands on */
function Paving() {
  const concrete = useConcrete()
  const geometries = useMemo(() => [
    paving([{ hill: hills[0], s0: CORNER.s0, s1: CORNER.s1 }], tierBack(cornerStand) + 0.3, PLATEAU.from + 0.6),
    paving([{ hill: hills[1], s0: CORNER.s1, s1: 1 }, { hill: hills[2], s0: 0, s1: 0.12 }], PLATEAU.from, PLATEAU.to - 0.4),
    endWall(hills[0], CORNER.s0),
    endWall(hills[hills.length - 1], reaches('SW')),
  ], [])
  return geometries.map((geometry, i) => (
    <mesh key={i} geometry={geometry} raycast={noRaycast}><meshLambertMaterial {...concrete.maps} color={concrete.color} side={DoubleSide} /></mesh>
  ))
}

const FENCE_HEIGHT = 2.4
const BAR_TILE = 1.2

/** vertical steel bars between a top and a bottom rail, with spear points */
function barsTexture() {
  const [w, h] = [240, 480]
  const t = paint(w, h, (g) => {
    g.clearRect(0, 0, w, h)
    g.fillStyle = '#9aa3ab'
    for (let i = 0; i < 10; i++) {
      g.fillRect(i * 24 + 10, 16, 5, h - 16)
      g.beginPath()
      g.moveTo(i * 24 + 8, 18)
      g.lineTo(i * 24 + 12.5, 0)
      g.lineTo(i * 24 + 17, 18)
      g.fill()
    }
    g.fillStyle = '#7f8991'
    g.fillRect(0, 40, w, 14)
    g.fillRect(0, h - 70, w, 14)
  })
  t.repeat.set(1 / BAR_TILE, 1 / FENCE_HEIGHT)
  return t
}

const rotated = (rot: number, x: number, z: number, m: Matrix4) => new Matrix4().makeRotationY(rot).setPosition(x, 0, z).multiply(m)

/** the perimeter fence behind the stands, with posts, and a turnstile gate in every gap */
function Fence() {
  const g = useMemo(() => {
    const wall = band([{ paths: FENCE, y: 0 }, { paths: FENCE, y: FENCE_HEIGHT }])
    const posts = along(FENCE, 3).map(({ x, z }) => boxMatrix(x, FENCE_HEIGHT / 2 + 0.05, z, 0, 0.12, FENCE_HEIGHT + 0.1, 0.12))
    const concrete: Matrix4[] = []
    const blue: Matrix4[] = []
    const steel: Matrix4[] = []
    const dark: Matrix4[] = []
    for (const { x, z, rot, open } of GATES) {
      const at = (lx: number, y: number, lz: number, sx: number, sy: number, sz: number) => rotated(rot, x, z, boxMatrix(lx, y, lz, 0, sx, sy, sz))
      const half = GATE_GAP / 2 - 0.3
      for (const s of [-1, 1]) {
        concrete.push(at(s * half, 1.6, 0, 0.7, 3.2, 0.7))
        steel.push(at(s * half, 3.3, 0, 0.82, 0.12, 0.82))
      }
      if (open) continue
      blue.push(at(0, 3.0, 0, 2 * half, 0.5, 0.3))
      // a covered bank of three turnstiles in cages, a booth behind them and a wide leaf gate beside them
      for (let lane = 0; lane < 4; lane++) {
        const lx = -4.1 + lane * 1.1
        for (const lz of [-0.65, 0.65]) steel.push(at(lx, 1.1, lz, 0.07, 2.2, 0.07))
        for (const y of [0.5, 1.4, 2.2]) steel.push(at(lx, y, 0, 0.05, 0.05, 1.35))
      }
      for (let lane = 0; lane < 3; lane++) {
        const lx = -3.55 + lane * 1.1
        steel.push(at(lx, 0.55, 0, 0.16, 1.1, 0.16), at(lx, 1.15, 0, 0.34, 0.22, 0.34))
        for (let k = 0; k < 3; k++) {
          const a = k * ((Math.PI * 2) / 3) + 0.4
          steel.push(rotated(rot, x, z, beamMatrix(new Vector3(lx, 1.0, 0), new Vector3(lx + 0.18 * Math.sin(a), 1.0 - 0.18 * Math.cos(a), 0.62 * Math.cos(a)), 0.05)))
        }
      }
      concrete.push(at(-1.2, 1.25, -2.4, 1.9, 2.5, 1.7))
      dark.push(at(-1.2, 1.5, -1.52, 1.5, 0.9, 0.05))
      blue.push(at(-1.2, 2.6, -2.4, 2.3, 0.18, 2.1))
      steel.push(at(2.2, 1.1, 0, 3.1, 0.07, 0.07), at(2.2, 2.2, 0, 3.1, 0.07, 0.07), at(0.7, 1.1, 0, 0.1, 2.3, 0.1))
      for (let k = 0; k <= 8; k++) steel.push(at(0.8 + k * 0.38, 1.1, 0.55, 0.04, 2.0, 0.04))
      for (const y of [0.35, 2.0]) steel.push(at(2.2, y, 0.55, 3.1, 0.07, 0.04))
    }
    return { wall, posts, concrete, blue, steel, dark }
  }, [])
  const bars = useMemo(barsTexture, [])
  return <>
    <mesh geometry={g.wall} raycast={noRaycast}>
      <meshStandardMaterial map={bars} alphaToCoverage side={DoubleSide} metalness={0.4} roughness={0.55} />
    </mesh>
    <Members matrices={g.posts}><meshStandardMaterial color="#7f8991" metalness={0.4} roughness={0.5} /></Members>
    <Members matrices={g.concrete}><meshStandardMaterial color="#a9a79f" roughness={0.9} /></Members>
    <Members matrices={g.blue}><meshStandardMaterial color={look.club} roughness={0.6} /></Members>
    <Members matrices={g.steel}><meshStandardMaterial color="#aab2ba" metalness={0.45} roughness={0.45} /></Members>
    <Members matrices={g.dark}><meshStandardMaterial color="#1b222c" emissive="#3a2d18" roughness={0.4} /></Members>
  </>
}

export function Site() {
  return <>
    <Hills />
    <Paving />
    <Fence />
  </>
}

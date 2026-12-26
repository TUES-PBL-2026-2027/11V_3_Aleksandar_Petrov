import { useMemo } from 'react'
import { BufferGeometry, ClampToEdgeWrapping, Float32BufferAttribute, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rng } from '../rng'
import { PITCH, SLOTS, slotLength } from '../stadium/geometry'
import { stadium } from '../store'
import { type Path, carve, noRaycast, rectPaths, segPaths, whole } from './band'
import { paint } from './canvasTextures'
import { Flags } from './Flags'
import { Goal } from './Goal'
import { AREA, GRASS_NORMAL_SCALE, SURROUND, noiseRows, useGrass } from './grass'
import { BOARDS, BOARD_GAPS, DUGOUTS, GATES, BENCH_SIDE, TUNNEL, TURF, apron, barrier, frontOf, frontRecesses, openAir } from './layout'
import { corners, fieldMarkings } from './markings'
import { PitchLines } from './PitchLines'

const PX = 8
const STRIPE = PITCH.length / 14

function pitchTexture() {
  const [width, height] = [AREA.x * PX, AREA.z * PX]
  const [halfLength, halfWidth] = [PITCH.length / 2, PITCH.width / 2]
  const cuts = [[0x7e, 0xb8, 0x34], [0x5b, 0x8d, 0x28]]
  const rand = rng(105)
  const columns = Array.from({ length: width }, (_, col) => {
    const x = (col + 0.5 - width / 2) / PX
    return {
      x,
      // flatten the falloff at the goals where the light already falls away
      falloff: 0.09 * (1 - Math.max(0, 1 - (x / halfLength) ** 2) ** 3),
      crossContrast: 0.05 + 0.008 * Math.cos(x * 0.15),
      cut: cuts[Math.floor((x + halfLength) / STRIPE) & 1],
    }
  })
  const broad = noiseRows(columns.map(({ x }) => x / 13)), fine = noiseRows(columns.map(({ x }) => x / 4.5 + 31))
  const [broadRow, fineRow] = [new Float64Array(width), new Float64Array(width)]

  const tex = paint(width, height, (g) => {
    const pixels = g.createImageData(width, height)
    for (let row = 0; row < height; row++) {
      const z = (row + 0.5 - height / 2) / PX
      const crossCut = Math.tanh(6 * Math.sin(Math.PI * (z + halfWidth) / 8))
      const rowLight = 1.13 - 0.18 * (z / halfWidth) ** 2
      broad(z / 13, broadRow)
      fine(z / 4.5, fineRow)
      for (let col = 0; col < width; col++) {
        const { x, falloff, crossContrast, cut } = columns[col]
        const variation = 0.018 * Math.sin(0.54 * x + 0.28 * z) + 0.012 * Math.sin(0.92 * z - 0.77 * x)
        const patches = 0.1 * (broadRow[col] - 0.5) + 0.08 * (fineRow[col] - 0.5)
        const light = (rowLight - falloff) * (1 + crossCut * crossContrast + variation + patches)
        const grain = (rand() - 0.5) * 12
        const i = (row * width + col) * 4
        pixels.data[i] = cut[0] * light + grain
        pixels.data[i + 1] = cut[1] * light + grain
        pixels.data[i + 2] = cut[2] * light + grain
        pixels.data[i + 3] = 255
      }
    }
    g.putImageData(pixels, 0, 0)

    const wear = (x: number, z: number, rx: number, rz: number, opacity: number) => {
      g.save()
      g.translate(width / 2 + x * PX, height / 2 + z * PX)
      g.scale(rx * PX, rz * PX)
      const scuff = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      const tan = '174,151,87'
      scuff.addColorStop(0, `rgba(${tan},${opacity})`)
      scuff.addColorStop(1, `rgba(${tan},0)`)
      g.fillStyle = scuff
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    for (const { at: [x, z] } of fieldMarkings().spots) wear(x, z, 0.9, 0.65, 0.18)
    for (const side of [-1, 1]) {
      wear(side * halfLength, 0, 1, 2.5, 0.24)
      // worn channels where the keeper moves across the mouth and steps out
      for (let k = 0; k < 70; k++) {
        const out = rand() ** 2 * 4.5
        wear(side * (halfLength - 0.2 - out), (rand() - 0.5) * (8 - out), 0.12 + rand() * 0.25, 0.3 + rand() * 0.9, 0.08 + rand() * 0.14)
      }
    }

    // contact shade where the flag poles, goal posts and net frames meet the ground
    const contact = (x: number, z: number, rx: number, rz: number) => {
      g.save()
      g.translate(width / 2 + x * PX, height / 2 + z * PX)
      g.scale(rx * PX, rz * PX)
      const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      shade.addColorStop(0, 'rgba(0,12,0,0.55)')
      shade.addColorStop(1, 'rgba(0,12,0,0)')
      g.fillStyle = shade
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    for (const [cx, cz] of corners()) contact(cx, cz, 0.4, 0.4)
    for (const side of [-1, 1]) {
      for (const post of [-3.66, 3.66]) {
        contact(side * halfLength, post, 0.7, 0.7)
        contact(side * (halfLength + 1), post, 1.3, 0.3)
      }
      contact(side * (halfLength + 2), 0, 0.45, 4.4)
    }

    // a lawn that runs on to the stands is mown all over
    if (stadium.dressing?.turf) return
    const [x, z] = [(halfLength + BOARDS.ends) * PX, (halfWidth + BOARDS.off) * PX]
    g.fillStyle = SURROUND
    g.beginPath()
    g.rect(0, 0, width, height)
    g.rect(width / 2 - x, height / 2 - z, x * 2, z * 2)
    g.fill('evenodd')
  })
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping
  return tex
}

/** the lawn before it is laid flat, with the plane's uvs whatever its outline */
function lawnGeometry() {
  if (!TURF.outline) return new PlaneGeometry(AREA.x, AREA.z)
  const g = new ShapeGeometry(new Shape(TURF.outline.map(([x, z]) => new Vector2(x, -z))))
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / AREA.x + 0.5, uv.getY(i) / AREA.z + 0.5)
  return g
}

/** a soft dark strip along a path: `across` is [offset, alpha] from one side to the other, `along` scales it point by point */
function ribbon(path: Path, across: [number, number][], along?: number[]) {
  const colour: number[] = []
  const pos: number[] = []
  const index: number[] = []
  path.forEach(([x, z], i) => {
    const [ax, az] = path[Math.max(0, i - 1)]
    const [bx, bz] = path[Math.min(path.length - 1, i + 1)]
    const length = Math.hypot(bx - ax, bz - az) || 1
    for (const [offset, alpha] of across) {
      pos.push(x - ((bz - az) / length) * offset, 0.016, z + ((bx - ax) / length) * offset)
      colour.push(0, 0, 0, alpha * (along?.[i] ?? 1))
    }
  })
  const n = across.length
  for (let i = 0; i < path.length - 1; i++) {
    for (let k = 0; k < n - 1; k++) {
      const a = i * n + k
      index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(colour, 4))
  g.setIndex(index)
  return g
}

const soft = (half: number, core: number): [number, number][] => [
  [-half - 1.5, 0], [-half - 0.45, 0.22], [-half + 0.1, core], [half - 0.1, core], [half + 0.45, 0.22], [half + 1.5, 0],
]

/** the grounding shade under the dugouts, along the boards and at the foot of the stands */
function contactGeometry() {
  const dugouts = DUGOUTS.map((d) => {
    const [x0, x1] = [d.centre - d.length / 2, d.centre + d.length / 2]
    const z = (d.front + d.back + 0.3) / 2
    const path = [x0 - 1.5, x0 - 0.45, x0 + 0.1, x1 - 0.1, x1 + 0.45, x1 + 1.5].map((x) => BENCH_SIDE!.toWorld(x, z))
    return ribbon(path, soft((d.front - d.back + 0.3) / 2, 0.56), [0, 0.4, 1, 1, 0.4, 0])
  })
  const [hx, hz] = [PITCH.length / 2 + BOARDS.ends, PITCH.width / 2 + BOARDS.off].map((half) => half + BOARDS.depth / 2)
  const boards = rectPaths(hx, hz, BOARD_GAPS).map((path) => ribbon(path, soft(0.15, 0.5)))
  const front = openAir ? stadium.blocks.filter((b) => b.profile === frontOf(b.slot)) : whole(SLOTS)
  const feet = segPaths(stadium.shape, carve(front, [...TUNNEL, ...GATES, ...frontRecesses], (slot) => slotLength(stadium.shape, slot, barrier(slot).d)), (slot) => barrier(slot).d)
  return mergeGeometries([...dugouts, ...boards, ...feet.map((path) => ribbon(path, soft(0.2, 0.5)))])
}

export function Pitch() {
  const tex = useMemo(pitchTexture, [])
  const { normal, addGrassDetail } = useGrass([AREA.x, AREA.z], [0, 0], STRIPE)
  const contacts = useMemo(contactGeometry, [])
  const lawn = useMemo(lawnGeometry, [])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow raycast={() => {}}>
        <primitive object={lawn} attach="geometry" />
        <meshLambertMaterial map={tex} normalMap={normal} onBeforeCompile={addGrassDetail} normalScale={GRASS_NORMAL_SCALE} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh geometry={contacts} position-y={apron?.y ?? 0} raycast={noRaycast}>
        <meshBasicMaterial vertexColors transparent forceSinglePass depthWrite={false} fog={false} side={2} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
      </mesh>
      <PitchLines />
      <Flags />
      <Goal x={-PITCH.length / 2} />
      <Goal x={PITCH.length / 2} />
    </group>
  )
}

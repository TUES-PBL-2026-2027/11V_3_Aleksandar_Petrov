import { useMemo } from 'react'
import { type BufferGeometry, CanvasTexture, type Matrix4, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { pathPoint, rowDepth, rowHeight, samples, tierBack, tierFront } from '../stadium/geometry'
import type { AwayFence as Spec, Block } from '../stadium/types'
import { stadium } from '../store'
import { along, band, beamMatrix, boxMatrix, noRaycast, type Path } from './band'
import { MESH_CELL } from './canvasTextures'
import { awayBlocks } from './layout'
import { Members } from './Members'

const POST = 2.4
const BAR = 0.13
const GATE = 2.2
/** two blocks further apart than this, in metres, are fenced on their own */
const REACH = 8

type Ground = [x: number, z: number, y: number][]
const { shape } = stadium
const up = ([x, z, y]: Ground[number], lift = 0) => new Vector3(x, y + lift, z)

function thinMeshTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const g = cv.getContext('2d')!
  g.strokeStyle = '#ffffff'
  g.lineWidth = 2.5
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(128, 128)
  g.moveTo(128, 0)
  g.lineTo(0, 128)
  g.stroke()
  const t = new CanvasTexture(cv)
  t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.anisotropy = 8
  t.repeat.set(1 / MESH_CELL, 1 / MESH_CELL)
  return t
}

/** the front and back lines of a block at the height the fence stands on, and the line up its rows at one edge */
function lines(b: Block, base: number, lead: number) {
  const t = b.profile
  const spot = (s: number, d: number, y: number): Ground[number] => {
    const p = pathPoint(shape, b.slot, s, d)
    return [p.x, p.z, y]
  }
  const front = tierFront(t) - lead
  const back = tierBack(t)
  const backY = Math.max(rowHeight(t, Math.max(0, t.rows - 1)), base)
  const side = (s: number): Ground => [spot(s, front, base), spot(s, t.d0, Math.max(t.h0, base)), ...Array.from({ length: t.rows }, (_, r) => spot(s, rowDepth(t, r + 1), Math.max(rowHeight(t, r), base)))]
  const pts = samples(b.slot, b.s0, b.s1)
  return { front: pts.map((s) => spot(s, front, base)), back: pts.map((s) => spot(s, back, backY)), start: side(b.s0), end: side(b.s1) }
}

function build(spec: Spec) {
  const steel: Matrix4[] = []
  const gate: Matrix4[] = []
  const infill: BufferGeometry[] = []
  const nets: BufferGeometry[] = []
  const chord = (line: Ground, lift: (i: number) => number, width: number) => line.slice(1).forEach((q, i) => steel.push(beamMatrix(up(line[i], lift(i)), up(q, lift(i + 1)), width)))
  const sheet = (line: Ground, low: (i: number) => number, high: (i: number) => number) =>
    band([low, high].map((lift) => ({ paths: [line.map(([x, z, y], i): Path[number] => [x, z, y + lift(i)])], y: 0 })))
  // a net on a side hangs on tall posts, one over the front from the roof
  const run = (line: Ground, height: (i: number) => number, net = 0, tall = 0) => {
    chord(line, height, 0.036)
    chord(line, () => 0.1, 0.028)
    chord(line, (i) => height(i) / 2, 0.022)
    const at = (spacing: number) => along([line as Path], spacing).map((p) => {
      const i = line.slice(1).reduce((best, _, k) => {
        const off = (j: number) => Math.hypot((line[j][0] + line[j + 1][0]) / 2 - p.x, (line[j][1] + line[j + 1][1]) / 2 - p.z)
        return off(k) < off(best) ? k : best
      }, 0)
      const [a, b] = [line[i], line[i + 1]]
      const share = Math.min(1, Math.hypot(p.x - a[0], p.z - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1))
      return { ...p, y: a[2] + (b[2] - a[2]) * share, h: height(i) + (height(i + 1) - height(i)) * share }
    })
    for (const p of at(POST)) steel.push(boxMatrix(p.x, p.y + (p.h + tall) / 2 - 0.1, p.z, p.rot, 0.045, p.h + tall + 0.2, 0.045))
    if (spec.kind === 'bars') for (const p of at(BAR)) steel.push(boxMatrix(p.x, p.y + p.h / 2, p.z, p.rot, 0.014, p.h, 0.014))
    else infill.push(sheet(line, () => 0.05, height))
    if (net) nets.push(sheet(line, height, (i) => height(i) + net))
  }

  const base = (b: Block) => spec.base ?? b.profile.h0
  const parts = awayBlocks.map((b) => lines(b, base(b), spec.lead ?? 0.1))
  // blocks that stand side by side share one fence
  const groups = parts.reduce<(typeof parts)[]>((list, part) => {
    const group = list[list.length - 1]
    const before = group?.[group.length - 1].front
    const last = before?.[before.length - 1]
    if (last && Math.hypot(part.front[0][0] - last[0], part.front[0][1] - last[1]) < REACH) group.push(part)
    else list.push([part])
    return list
  }, [])
  for (const group of groups) {
    const front = group.flatMap((p) => p.front)
    const back = group.flatMap((p) => p.back)
    if (spec.front) {
      run(front, () => spec.front!, spec.net?.at === 'front' ? spec.net.height : 0)
      const mid = along([front as Path], 1)
      const k = Math.floor(mid.length * (spec.gateAt ?? 0.5))
      const { x, z, rot } = mid[Math.min(k, mid.length - 1)]
      const y = front[0][2]
      const box = (off: number, h: number, w: number, height: number) => gate.push(boxMatrix(x + Math.sin(rot) * off, y + h, z + Math.cos(rot) * off, rot, 0.055, height, w))
      for (const off of [-GATE / 2, 0, GATE / 2]) box(off, spec.front / 2, 0.055, spec.front)
      for (const h of [0.12, spec.front / 2, spec.front]) box(0, h, GATE, 0.045)
    }
    if (spec.back) run(back, () => spec.back!)
    const ends = [group[0].start, group[group.length - 1].end]
    ends.forEach((line, i) => {
      const height = spec.sides[i]
      const net = spec.net?.at === (['start', 'end'] as const)[i] ? spec.net.height : 0
      if (height) run(line, (k) => (k === 0 ? Math.max(height, spec.front ?? 0) : height), net, net)
    })
    if (spec.top) {
      const frontH = spec.front ?? spec.sides[0]
      const backH = spec.back ?? Math.max(...spec.sides)
      const topFront: Path = front.map(([x, z, y]) => [x, z, y + frontH])
      const topBack: Path = back.map(([x, z, y]) => [x, z, y + backH])
      infill.push(band([{ paths: [topFront], y: 0 }, { paths: [topBack], y: 0 }]))
      const midLine: Ground = front.map(([x, z, y], i) => {
        const [bx, bz, by] = back[i]
        return [(x + bx) / 2, (z + bz) / 2, (y + frontH + by + backH) / 2]
      })
      chord(midLine, () => 0, 0.022)
      const fPosts = along([front as Path], POST)
      const bPosts = along([back as Path], POST)
      const count = Math.min(fPosts.length, bPosts.length)
      for (let i = 0; i < count; i++) {
        const [a, b] = [fPosts[i], bPosts[i]]
        steel.push(beamMatrix(new Vector3(a.x, front[0][2] + frontH, a.z), new Vector3(b.x, back[0][2] + backH, b.z), 0.028))
      }
      steel.push(beamMatrix(up(front[0], frontH), up(back[0], backH), 0.032))
      steel.push(beamMatrix(up(front[front.length - 1], frontH), up(back[back.length - 1], backH), 0.032))
    }
  }
  return { steel, gate, infill: infill.length ? mergeGeometries(infill) : null, nets: nets.length ? mergeGeometries(nets) : null }
}

/** what keeps the visitors' sector apart: a fence along its front and up its outer stairs, sometimes enclosed above */
export function AwayFence({ spec }: { spec: Spec }) {
  const { steel, gate, infill, nets } = useMemo(() => build(spec), [spec])
  const mesh = useMemo(thinMeshTexture, [])
  return <group>
    <Members matrices={steel}><meshStandardMaterial color={spec.colour} metalness={0.15} roughness={0.55} /></Members>
    <Members matrices={gate}><meshStandardMaterial color={spec.gate ?? spec.colour} roughness={0.6} /></Members>
    {infill && <mesh geometry={infill} raycast={noRaycast}>
      <meshStandardMaterial map={mesh} color={spec.colour} metalness={0.25} roughness={0.55} transparent opacity={0.55} alphaTest={0.08} depthWrite={false} side={2} />
    </mesh>}
    {nets && <mesh geometry={nets} raycast={noRaycast}>
      <meshStandardMaterial map={mesh} color={spec.net!.colour} roughness={0.9} transparent opacity={0.28} depthWrite={false} side={2} />
    </mesh>}
  </group>
}

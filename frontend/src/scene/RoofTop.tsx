import { useMemo } from 'react'
import { AdditiveBlending, BoxGeometry, type BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { COLORS } from '../colors'
import { SLOTS, pathPoint, slotLength } from '../stadium/geometry'
import { rng } from '../rng'
import { stadium } from '../store'
import { along, band, beamMatrix, boxMatrix, noRaycast, segPaths, whole } from './band'
import { deckTopTexture, deckWashTexture, louvreTexture, poolTexture, stripTopTextures } from './canvasTextures'
import { STRIP, deckTop, mainSlot } from './layout'
import { Members } from './Members'

const { roof, shape } = stadium
const { inner, outer } = roof
// overlays sit just above the deck, so the underside the seats see is untouched
const LIFT = 0.04
const TRUSS = { spacing: 2.4, height: 1.5, inset: 0.2, strut: 7.2, reach: 3.4, splay: 1.3 }
const LED = { outer: 2.4, edge: 2.4, strip: 3, length: 1.5 }
// louvred plant enclosures in a row along the outer edge of the main side, ducts on their fronts
const PLANT = { from: 0.08, to: 0.92, back: 3, depth: 5, long: [5, 12], high: [2, 2.4, 2.8], gap: [0.6, 1.5] }
const RED = new Color(COLORS.glow)
const DASH = RED.clone().multiplyScalar(9)
const POOL = RED.clone().multiplyScalar(0.7)
const slope = Math.atan2(roof.hOuter - roof.hInner, outer - inner)
// plant enclosure: the top face reads the plain strip at the foot of the louvre texture
const ENCLOSURE = new BoxGeometry()
for (let i = 8; i < 12; i++) ENCLOSURE.getAttribute('uv').setXY(i, 0.5, 0.06)

const rings = (d: number) => segPaths(shape, whole(SLOTS), d)
const inPlant = (slot: string, s: number) => slot === mainSlot && s > PLANT.from - 0.02 && s < PLANT.to + 0.02

/** second uv set for the roof sheets: metres along the ring, and 0 at the opening to 1 at the outer edge across */
function edgeUv(g: BufferGeometry) {
  const uv = g.getAttribute('uv')
  let top = 0
  for (let i = 0; i < uv.count; i++) top = Math.max(top, uv.getY(i))
  g.setAttribute('uv1', new Float32BufferAttribute(Array.from({ length: uv.count * 2 }, (_, k) => (k % 2 ? uv.getY(k >> 1) / top : uv.getX(k >> 1))), 2))
  return g
}

function buildTop() {
  const sheet = (d0: number, d1: number) => edgeUv(band([{ paths: rings(d0), y: deckTop(d0) + LIFT }, { paths: rings(d1), y: deckTop(d1) + LIFT }]))
  const tubes: Matrix4[] = []
  const tube = (a: Vector3, b: Vector3, width: number) => tubes.push(beamMatrix(a, b, width))

  // perimeter truss: posts every bay between a top and a bottom chord, with a zigzag of diagonals
  const dTruss = outer - TRUSS.inset
  const base = deckTop(dTruss) + LIFT
  const posts = rings(dTruss).flatMap((p) => along([p], TRUSS.spacing).slice(0, -1))
  const at = (i: number, y: number) => new Vector3(posts[i % posts.length].x, y, posts[i % posts.length].z)
  posts.forEach((_, i) => {
    const top = base + TRUSS.height
    tube(at(i, base), at(i, top), 0.1)
    tube(at(i, top), at(i + 1, top), 0.12)
    tube(at(i, base), at(i + 1, base), 0.12)
    if (i % 2) tube(at(i, top), at(i + 1, base), 0.07)
    else tube(at(i, base), at(i + 1, top), 0.07)
  })

  // pairs of struts lean from the deck up to the top chord, each pair with a pool of red light from the washer at its foot
  const dFoot = dTruss - TRUSS.reach
  const pools: Matrix4[] = []
  for (const slot of SLOTS) {
    const count = Math.round(slotLength(shape, slot, dTruss) / TRUSS.strut)
    const half = TRUSS.splay / slotLength(shape, slot, dFoot)
    for (let i = 0; i < count; i++) {
      const s = (i + 0.5) / count
      if (inPlant(slot, s)) continue
      const top = pathPoint(shape, slot, s, dTruss)
      for (const side of [-1, 1]) {
        const foot = pathPoint(shape, slot, s + side * half, dFoot)
        tube(new Vector3(top.x, base + TRUSS.height, top.z), new Vector3(foot.x, deckTop(dFoot) + LIFT, foot.z), 0.1)
      }
      const p = pathPoint(shape, slot, s, dFoot - 0.6)
      pools.push(new Matrix4().compose(
        new Vector3(p.x, deckTop(dFoot - 0.6) + 0.09, p.z),
        new Quaternion().setFromEuler(new Euler(-slope, Math.atan2(p.nx, p.nz), 0, 'YXZ')),
        new Vector3(10, 0.02, 10),
      ))
    }
  }

  // red LED dashes along the outer edge, the glazed strip's outer boundary and the opening's rim
  const rows = [
    { d: outer - 0.55, y: deckTop(outer - 0.55) + 0.1, spacing: LED.outer },
    { d: inner + STRIP + 0.15, y: deckTop(inner + STRIP + 0.15) + 0.1, spacing: LED.strip },
    { d: inner + 0.15, y: roof.hInner + 0.2, spacing: LED.edge },
  ]
  const dashes = rows.flatMap(({ d, y, spacing }) => along(rings(d), spacing).map((p) => boxMatrix(p.x, y, p.z, p.rot, 0.22, 0.12, LED.length)))

  // rooftop plant: enclosures side by side on level plinths, a duct along each front, a riser at one end and a stack or two on top
  const rand = rng(4417)
  const units: Matrix4[] = []
  if (mainSlot) {
    const dBack = outer - PLANT.back
    const dFront = dBack - PLANT.depth
    const dMid = (dBack + dFront) / 2
    const length = slotLength(shape, mainSlot, dMid)
    const [min, max] = PLANT.long
    let x = length * PLANT.from
    while (x + min < length * PLANT.to) {
      const l = Math.min(min + rand() * (max - min), length * PLANT.to - x)
      const h = PLANT.high[Math.floor(rand() * PLANT.high.length)]
      const c = pathPoint(shape, mainSlot, (x + l / 2) / length, dMid)
      const [tx, tz] = [c.nz, -c.nx]
      const y0 = deckTop(dFront)
      units.push(boxMatrix(c.x, y0 + h / 2, c.z, Math.atan2(c.nx, c.nz), l, h, PLANT.depth))
      const point = (lateral: number, out: number, y: number) => new Vector3(c.x + tx * lateral + c.nx * out, y, c.z + tz * lateral + c.nz * out)
      const front = -PLANT.depth / 2 - 0.45
      tube(point(-l / 2 + 0.5, front, y0 + 1.1), point(l / 2 - 0.5, front, y0 + 1.1), 0.6)
      const stacks = 1 + Math.floor(rand() * 2)
      for (let k = 0; k < stacks; k++) {
        const lateral = (rand() - 0.5) * (l - 2)
        tube(point(lateral, (rand() - 0.5) * 2, y0 + h), point(lateral, 0, y0 + h + 0.6), 0.9)
      }
      x += l + PLANT.gap[0] + rand() * (PLANT.gap[1] - PLANT.gap[0])
    }
  }
  return { deck: sheet(inner + STRIP, outer), strip: sheet(inner, inner + STRIP), tubes, dashes, pools, units }
}

export function RoofTop() {
  const { deck, strip, tubes, dashes, pools, units } = useMemo(buildTop, [])
  const leaf = useMemo(deckTopTexture, [])
  const wash = useMemo(deckWashTexture, [])
  const glaze = useMemo(() => stripTopTextures(COLORS.glow), [])
  const louvre = useMemo(louvreTexture, [])
  const pool = useMemo(poolTexture, [])
  return (
    <group>
      <mesh geometry={deck} raycast={noRaycast}>
        <meshStandardMaterial map={leaf} color={COLORS.deckTop} emissive={COLORS.glow} emissiveMap={wash} emissiveIntensity={0.9} roughness={0.5} metalness={0.35} envMapIntensity={0.6} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh geometry={strip} raycast={noRaycast}>
        <meshStandardMaterial map={glaze.map} emissive="#ffffff" emissiveMap={glaze.emissive} emissiveIntensity={0.36} roughness={0.7} metalness={0.05} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <Members matrices={pools}>
        <meshBasicMaterial map={pool} color={POOL} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
      </Members>
      <Members matrices={tubes} tube>
        <meshStandardMaterial color={COLORS.steel} emissive={COLORS.glow} emissiveIntensity={0.45} metalness={0.5} roughness={0.4} envMapIntensity={0.7} />
      </Members>
      <Members matrices={dashes}>
        <meshBasicMaterial color={DASH} toneMapped={false} />
      </Members>
      <Members matrices={units} geometry={ENCLOSURE}>
        <meshStandardMaterial map={louvre} color={COLORS.plant} emissive={COLORS.glow} emissiveIntensity={0.12} metalness={0.4} roughness={0.55} envMapIntensity={0.5} />
      </Members>
    </group>
  )
}

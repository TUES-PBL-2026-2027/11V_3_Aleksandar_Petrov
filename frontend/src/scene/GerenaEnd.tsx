import { useLayoutEffect, useMemo, useRef } from 'react'
import { useGLTF, useTexture } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BufferGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, Object3D, Shape, SRGBColorSpace, type Texture, Vector2, Vector3 } from 'three'
import { cornerStand } from '../demo/georgiAsparuhov'
import { AISLE_HALF, pathPoint, rowDepth, rowHeight, slotLength } from '../stadium/geometry'
import { stadium } from '../store'
import { type Path, along, band, beamMatrix, boxMatrix, noRaycast, segPaths } from './band'
import { meshTexture } from './canvasTextures'
import { SEAT_MODEL } from './Bowl'
import { useConcrete } from './concrete'
import { SeatMaterial } from './SeatMaterial'
import { seatLight } from './bowlLight'
import { endCaps, blockGeometry, terraceDetails } from './extrude'
import { BANK, CORNER, CREST, HOARDING, PLATEAU, profileY } from './gerenaSite'
import { hoardingTexture } from './gerenaTextures'
import { look } from './layout'
import { Members } from './Members'
import { useScoreScreen } from './useScoreScreen'
import { useCrest } from './useCrest'

const { shape } = stadium
const FRONT = shape.a + shape.r0
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const polygon = (points: number[][]) => new Shape(points.map(([x, y]) => new Vector2(x, y)))
const SEAT_WIDTH = 0.5

// the board hangs this high on the two legs of one big Л
const LEGS = 3.6
const BOARD = { width: 13.6, height: 9.4, frame: 0.7 }
/** one leg, [x, y] on the -x side: it runs on behind the board */
const LEG = [[-7.7, 0], [-4.9, 0], [-3.5, LEGS + 0.6], [-6.1, LEGS + 0.6]]
const SIGN = [[-3.8, 0], [-0.44, 0], [0.37, 1.6], [1.1, 0], [4, 0], [2.07, 4.6], [-3.65, 4.6]]
const grown = (points: number[][], grow: number, depth: number, z: number) => {
  const [cx, cy] = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length)
  const s = polygon(points.map(([x, y]) => [cx + (x - cx) * grow, cy + (y - cy) * grow]))
  return new ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, z)
}

function Scoreboard() {
  const screen = useScoreScreen(BOARD.width - 2 * BOARD.frame, BOARD.height - 2 * BOARD.frame)
  const g = useMemo(() => {
    const y0 = LEGS
    const top = y0 + BOARD.height
    const legs = [1, -1].map((s) => LEG.map(([x, y]) => [s * x, y]))
    const f = BOARD.frame
    return {
      legs: mergeGeometries(legs.map((leg) => grown(leg, 0.86, 1.2, -0.6))),
      legOutline: mergeGeometries(legs.map((leg) => grown(leg, 1, 1, -0.55))),
      casing: [boxMatrix(0, y0 + BOARD.height / 2, -0.3, 0, BOARD.width, BOARD.height, 1.4)],
      rails: [
        boxMatrix(0, top - f / 2, 0.55, 0, BOARD.width, f, 0.3),
        boxMatrix(0, y0 + f / 2, 0.55, 0, BOARD.width, f, 0.3),
        ...[-1, 1].map((s) => boxMatrix(s * (BOARD.width / 2 - f / 2), y0 + BOARD.height / 2, 0.55, 0, f, BOARD.height, 0.3)),
        boxMatrix(2.4, top + 6.2, -0.1, 0, 0.06, 3.4, 0.06),
      ],
      white: grown(SIGN, 0.88, 0.7, -0.2),
      outline: grown(SIGN, 1, 0.8, -0.5),
      y0,
      top,
    }
  }, [])
  const rail = useMemo(() => {
    const d = PLATEAU.from + 0.3
    // from the corner stand's end, so it never crosses the path behind it
    const from = -(1 - CORNER.s1) * Math.PI / 2
    const pts = Array.from({ length: 15 }, (_, i) => {
      const phi = from + (i / 14) * (0.45 - from)
      return v(shape.a + (shape.r0 + d) * Math.cos(phi), PLATEAU.y, (shape.r0 + d) * Math.sin(phi))
    })
    const out: Matrix4[] = []
    pts.slice(1).forEach((q, i) => {
      for (const h of [1.1, 0.55]) out.push(beamMatrix(v(pts[i].x, PLATEAU.y + h, pts[i].z), v(q.x, PLATEAU.y + h, q.z), 0.05))
    })
    pts.forEach((p, i) => i % 2 === 0 && out.push(beamMatrix(v(p.x, PLATEAU.y, p.z), v(p.x, PLATEAU.y + 1.1, p.z), 0.06)))
    return out
  }, [])
  return <>
    <group position={[FRONT + (PLATEAU.from + PLATEAU.to) / 2 + 0.2, PLATEAU.y, 0]} rotation-y={-Math.PI / 2}>
      <mesh geometry={g.legs} raycast={noRaycast}><meshStandardMaterial color="#e9ecef" emissive="#2a2f36" roughness={0.8} /></mesh>
      <mesh geometry={g.legOutline} raycast={noRaycast}><meshStandardMaterial color="#1b4c9c" emissive="#07204c" /></mesh>
      <Members matrices={g.casing}><meshStandardMaterial color="#12306e" emissive="#07204c" /></Members>
      <Members matrices={g.rails}><meshStandardMaterial color="#1b4c9c" emissive="#07204c" /></Members>
      <mesh geometry={g.outline} position-y={g.top} raycast={noRaycast}><meshStandardMaterial color="#1b4c9c" emissive="#07204c" /></mesh>
      <mesh geometry={g.white} position-y={g.top} raycast={noRaycast}><meshStandardMaterial color="#e9ecef" emissive="#2a2f36" roughness={0.8} /></mesh>
      <mesh position={[0, g.y0 + BOARD.height / 2, 0.5]} raycast={noRaycast}>
        <planeGeometry args={[BOARD.width - 2 * BOARD.frame, BOARD.height - 2 * BOARD.frame]} />
        <meshBasicMaterial map={screen} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    </group>
    <Members matrices={rail}><meshStandardMaterial color="#8d949b" metalness={0.3} roughness={0.5} /></Members>
  </>
}

function BankBanner({ map }: { map: Texture }) {
  const geometry = useMemo(() => {
    const { width, d } = CREST
    const nu = Math.ceil(width / 1.2)
    const nv = Math.ceil((d[1] - d[0]) / 1.2)
    const pos: number[] = []
    const uv: number[] = []
    const index: number[] = []
    for (let j = 0; j <= nv; j++) {
      const dd = d[0] + ((d[1] - d[0]) * j) / nv
      for (let i = 0; i <= nu; i++) {
        const z = (i / nu - 0.5) * width
        const r = shape.r0 + dd
        pos.push(shape.a + Math.sqrt(r * r - z * z), profileY(BANK, dd) + 0.07, z)
        uv.push(i / nu, j / nv)
        if (j && i) {
          const k = j * (nu + 1) + i
          index.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1)
        }
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }, [])
  return (
    <mesh geometry={geometry} raycast={noRaycast}>
      <meshLambertMaterial map={map} side={2} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.14} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  )
}

/** the club-blue hoarding with the crest along the foot of the bank, under the scoreboard */
function Hoarding() {
  const logo = useCrest()
  const map = useMemo(() => hoardingTexture(logo, HOARDING.tile, HOARDING.height, HOARDING.blue), [logo])
  const wall = useMemo(() => {
    const paths = segPaths(shape, HOARDING.segs, -HOARDING.off)
    return band([{ paths, y: 0 }, { paths, y: HOARDING.height }])
  }, [])
  return (
    <mesh geometry={wall} raycast={noRaycast}>
      <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.12} roughness={0.7} side={2} />
    </mesh>
  )
}

/** the club crest painted across the slope below the scoreboard, and the hoarding below it */
export function NorthEnd() {
  const crest = useTexture('/assets/logos/levski-bank-banner.png', (texture) => {
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
  })
  return <>
    <BankBanner map={crest} />
    <Hoarding />
    <Scoreboard />
  </>
}

const blues = [0x1d3c9e, 0x2442a8, 0x2141a4].map((c) => new Color(c))
const greys = [0xa6aaa9, 0xaeb2b0, 0x9fa3a3].map((c) => new Color(c))

/** the old north end's seated corner: steep, blue then grey seats, yellow stairs, a front wall and a fence. scenery only, never sold */
export function CornerStand() {
  const { nodes } = useGLTF(SEAT_MODEL)
  const chair = (nodes.seat_lo as Mesh).geometry
  const seatsRef = useRef<InstancedMesh>(null)
  const meshMap = useMemo(meshTexture, [])
  const concrete = useConcrete()
  const t = cornerStand
  const g = useMemo(() => {
    // stairs between the blocks and at the grey one's far edge only
    const parts = [
      { slot: 'NE' as const, s0: CORNER.s0, s1: CORNER.mid, profile: t, originalEdges: [CORNER.mid], colours: blues },
      { slot: 'NE' as const, s0: CORNER.mid, s1: CORNER.s1, profile: t, originalEdges: [CORNER.mid, CORNER.s1], colours: greys },
    ]
    const matrices: Matrix4[] = []
    const colours: Color[] = []
    const o = new Object3D()
    for (const { s0, s1, originalEdges, colours: shades } of parts) {
      for (let r = 0; r < t.rows; r++) {
        const d = rowDepth(t, r) + t.rowDepth * 0.55
        const length = slotLength(shape, 'NE', d) * (s1 - s0)
        const [left, right] = [s0, s1].map((s) => originalEdges.includes(s) ? AISLE_HALF + 0.3 : 0.25)
        const count = Math.floor((length - left - right) / SEAT_WIDTH)
        const start = left + (length - left - right - count * SEAT_WIDTH) / 2 + SEAT_WIDTH / 2
        for (let i = 0; i < count; i++) {
          const p = pathPoint(shape, 'NE', s0 + ((start + i * SEAT_WIDTH) / length) * (s1 - s0), d)
          o.position.set(p.x, rowHeight(t, r), p.z)
          o.rotation.set(0, Math.atan2(-p.nx, -p.nz), 0)
          o.updateMatrix()
          matrices.push(o.matrix.clone())
          colours.push(shades[matrices.length % shades.length].clone().multiplyScalar(seatLight(p.x, o.position.y, p.z)))
        }
      }
    }
    const fence = segPaths(shape, [{ slot: 'NE', s0: CORNER.s0, s1: CORNER.s1 }], -0.15)
    const steel: Matrix4[] = []
    const yellow: Matrix4[] = []
    const chord = (path: Path, y: number) => path.slice(1).forEach((q, i) => steel.push(beamMatrix(v(path[i][0], y, path[i][1]), v(q[0], y, q[1]), 0.07)))
    for (const path of fence) chord(path, t.h0 + 2.4)
    for (const p of along(fence, 2.4)) steel.push(boxMatrix(p.x, t.h0 + 1.2, p.z, 0, 0.07, 2.4, 0.07))
    for (const s of [CORNER.mid, CORNER.s1]) {
      const at = (r: number) => ({ ...pathPoint(shape, 'NE', s, rowDepth(t, r) + t.rowDepth / 2), y: rowHeight(t, r) })
      for (let r = 0; r < t.rows - 3; r += 3) {
        const [a, b] = [at(r), at(r + 3)]
        yellow.push(beamMatrix(v(a.x, a.y, a.z), v(a.x, a.y + 1.05, a.z), 0.06), beamMatrix(v(a.x, a.y + 1.05, a.z), v(b.x, b.y + 1.05, b.z), 0.06), beamMatrix(v(a.x, a.y + 0.55, a.z), v(b.x, b.y + 0.55, b.z), 0.04))
      }
    }
    return {
      matrices,
      colours,
      concrete: blockGeometry(shape, t, 'NE', CORNER.s0, CORNER.s1, null, false, () => true),
      caps: endCaps(shape, [CORNER.s0, CORNER.s1].map((s) => ({ tier: t, slot: 'NE' as const, s }))),
      details: terraceDetails(shape, parts, () => null, true),
      fence: band([{ paths: fence, y: t.h0 }, { paths: fence, y: t.h0 + 2.4 }]),
      steel,
      yellow,
    }
  }, [t])
  useLayoutEffect(() => {
    const m = seatsRef.current!
    g.matrices.forEach((matrix, i) => {
      m.setMatrixAt(i, matrix)
      m.setColorAt(i, g.colours[i])
    })
    m.instanceMatrix.needsUpdate = true
    m.instanceColor!.needsUpdate = true
    m.computeBoundingSphere()
  }, [g])
  return <>
    <mesh geometry={g.concrete} raycast={noRaycast} receiveShadow><meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors side={2} /></mesh>
    <mesh geometry={g.caps} raycast={noRaycast}><meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors side={2} /></mesh>
    <mesh geometry={g.details.steps} raycast={noRaycast}><meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors side={2} /></mesh>
    <mesh geometry={g.details.edges} raycast={noRaycast}><meshLambertMaterial color={look.aisle('N')} vertexColors side={2} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>
    <mesh geometry={g.details.panels} raycast={noRaycast}><meshStandardMaterial color={look.club} vertexColors roughness={0.69} side={2} /></mesh>
    <mesh geometry={g.details.trim} raycast={noRaycast}><meshStandardMaterial color="#89939e" metalness={0.35} side={2} /></mesh>
    <mesh geometry={g.fence} raycast={noRaycast}>
      <meshStandardMaterial map={meshMap} color="#b9c0c8" metalness={0.5} roughness={0.5} alphaToCoverage side={2} />
    </mesh>
    <Members matrices={g.steel}><meshStandardMaterial color="#b6bdc5" metalness={0.15} roughness={0.5} /></Members>
    <Members matrices={g.yellow}><meshStandardMaterial color={look.aisle('N')} roughness={0.55} /></Members>
    <instancedMesh ref={seatsRef} args={[chair, undefined, g.matrices.length]} raycast={noRaycast} receiveShadow>
      <SeatMaterial />
    </instancedMesh>
  </>
}

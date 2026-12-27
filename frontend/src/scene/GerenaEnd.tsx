import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix4, Shape, SRGBColorSpace, type Texture, Vector2, Vector3 } from 'three'
import { preloadTextures } from './assets'
import { cornerStand } from '../demo/georgiAsparuhov'
import { stadium } from '../store'
import { band, beamMatrix, boxMatrix, noRaycast, segPaths } from './band'
import { BANK, CORNER, CREST, HOARDING, PLATEAU, profileY } from './gerenaSite'
import { hoardingTexture } from './gerenaTextures'
import { useGrain } from './grain'
import { Members } from './Members'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'
import { useCrest } from './useCrest'

const BANNER = '/assets/logos/levski-bank-banner.webp'
preloadTextures(BANNER)

const { shape } = stadium
const FRONT = shape.a + shape.r0
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const polygon = (points: number[][]) => new Shape(points.map(([x, y]) => new Vector2(x, y)))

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
  const grain = useGrain()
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
      <Members matrices={g.casing}><meshStandardMaterial color="#12306e" emissive="#07204c" {...grain('plaster')} /></Members>
      <Members matrices={g.rails}><meshStandardMaterial color="#1b4c9c" emissive="#07204c" /></Members>
      <mesh geometry={g.outline} position-y={g.top} raycast={noRaycast}><meshStandardMaterial color="#1b4c9c" emissive="#07204c" /></mesh>
      <mesh geometry={g.white} position-y={g.top} raycast={noRaycast}><meshStandardMaterial color="#e9ecef" emissive="#2a2f36" roughness={0.8} /></mesh>
      <mesh position={[0, g.y0 + BOARD.height / 2, 0.5]} raycast={noRaycast}>
        <planeGeometry args={[BOARD.width - 2 * BOARD.frame, BOARD.height - 2 * BOARD.frame]} />
        <meshBasicMaterial map={screen} color={SCREEN_GAIN} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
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
  // the front wall of the visitors' corner is painted the same blue
  const corner = useMemo(() => {
    const paths = segPaths(shape, [{ slot: 'NE', ...CORNER }], -0.2)
    return band([{ paths, y: 0 }, { paths, y: cornerStand.h0 }])
  }, [])
  return <>
    <mesh geometry={corner} raycast={noRaycast} receiveShadow><meshStandardMaterial color={HOARDING.blue} roughness={0.7} side={2} /></mesh>
    <mesh geometry={wall} raycast={noRaycast}>
      <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.12} roughness={0.7} side={2} />
    </mesh>
  </>
}

/** the club crest painted across the slope below the scoreboard, and the hoarding below it */
export function NorthEnd() {
  const crest = useTexture(BANNER, (texture) => {
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
  })
  return <>
    <BankBanner map={crest} />
    <Hoarding />
    <Scoreboard />
  </>
}

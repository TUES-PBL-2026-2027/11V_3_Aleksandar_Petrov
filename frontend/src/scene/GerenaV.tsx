import { useMemo } from 'react'
import { BoxGeometry, ExtrudeGeometry, Matrix4, Quaternion, Shape, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { AMBULANCE_PASSAGE, PLAYER_BANNERS, PLAYER_NOTCH, ambulanceBay, crestBanners, mainStandInset } from '../demo/georgiAsparuhov'
import { PARAPET, pathPoint, rowDepth, rowHeight, slotLength, tierBack, tierTop } from '../stadium/geometry'
import { rng } from '../rng'
import { stadium } from '../store'
import { band, beamMatrix, boxMatrix, noRaycast, segPaths, type Path } from './band'
import { glassTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { blockGeometry } from './extrude'
import { bannerTexture, crestCardTexture } from './gerenaTextures'
import { DUGOUTS, look } from './layout'
import { Members } from './Members'
import { useCrest } from './useCrest'

const { shape } = stadium
const east = stadium.blocks.find((b) => b.slot === 'S')!.profile
const BACK = pathPoint(shape, 'S', 0.5, tierBack(east) + PARAPET.thick).z
const TOP = tierTop(east) + PARAPET.height
const FRONT_WALL = pathPoint(shape, 'S', 0.5, east.d0).z
const BANNER = { width: 6, height: 1.3, gap: 0.16 }
// the blue sheet over the whole corner, from the foot of the front wall to the top row, with a white square and the crest in its middle
const SHEET = { lift: 0.04, base: 0.05, square: 4.5, blue: '#1e45a4' }
const ARCH = { half: 1.8, spring: 1.6, wall: 0.35 }
const PATH_WIDTH = 3.6

/** the small club building on top of the middle of the stand: one low glazed level under a thin roof, with a camera cabin beside it */
export function CentreBuilding() {
  const g = useMemo(() => {
    const rand = rng(1963)
    const [W, D, F] = [20, 10, 0.62]
    const [x0, x1] = [-W / 2, W / 2]
    const l1 = TOP
    const glass = 3.1
    const walls: Matrix4[] = []
    const dark: Matrix4[] = []
    const mullions: Matrix4[] = []
    const plant: Matrix4[] = []
    const roofs: Matrix4[] = []
    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => boxMatrix(x, y, z, 0, sx, sy, sz)
    walls.push(box(0, TOP / 2, BACK + 0.05 + D / 2, W, TOP, D))
    walls.push(box(0, l1 + glass / 2, BACK + F + 0.1 + (D - F) / 2, W, glass, D - F - 0.1))
    walls.push(box(0, l1 + glass + 0.12, BACK + 0.2 + (D + 1.4) / 2 - 1.2, W + 1.2, 0.24, D + 1.4))
    // steel blue roof sheet, set back from the white front lip
    roofs.push(box(0, l1 + glass + 0.26, BACK + 0.1 + (D + 0.25) / 2, W + 0.9, 0.05, D + 0.25))
    walls.push(box(x1 + 2.6, l1 + 1.4, BACK + 3.6, 4.4, 2.8, 5.2))
    walls.push(box(x1 + 2.6, l1 + 2.9, BACK + 3.6, 4.8, 0.2, 5.6))
    for (let x = x0 + 1; x <= x1 - 1; x += 2) mullions.push(box(x, l1 + glass / 2, BACK + F - 0.03, 0.12, glass, 0.18))
    for (let x = x0 + 3; x < x1 - 2; x += 5 + rand() * 1.5) plant.push(box(x, l1 + glass + 0.8, BACK + D - 3, 1.6, 0.9, 1.1))
    dark.push(box(x1 + 2.6, l1 + 1.3, BACK + 1.02, 3.6, 1.9, 0.12))
    const pane = (xa: number, xb: number, z: number, y: number, h: number) => band([{ paths: [[[xb, z], [xa, z]]], y }, { paths: [[[xb, z], [xa, z]]], y: y + h }])
    return {
      walls, dark, mullions, plant, roofs,
      lower: pane(x0 + 0.3, x1 - 0.3, BACK + F, l1 + 0.1, glass - 0.2),
      annex: pane(x1 + 0.6, x1 + 4.6, BACK + 1, l1 + 0.7, 1.6),
      rear: [pane(x0 + 1, x1 - 1, BACK + D + 0.03, l1 + 0.3, 2.5), pane(x0 + 1, x1 - 1, BACK + D + 0.06, 2.2, 3.2)],
      glow: glassTexture(glass - 0.2),
    }
  }, [])
  return <>
    <Members matrices={g.walls}><meshStandardMaterial color="#bdbfbf" roughness={0.9} /></Members>
    <Members matrices={g.roofs}><meshStandardMaterial color="#5f8bb0" emissive="#132436" roughness={0.8} /></Members>
    <Members matrices={g.dark}><meshStandardMaterial color="#12161b" roughness={0.6} /></Members>
    <Members matrices={g.mullions}><meshStandardMaterial color="#40454d" /></Members>
    <Members matrices={g.plant}><meshStandardMaterial color="#b3bac1" roughness={0.7} /></Members>
    <mesh geometry={g.lower} raycast={noRaycast}>
      <meshStandardMaterial color="#293b52" emissive="#ffecc9" emissiveMap={g.glow} emissiveIntensity={0.42} side={2} roughness={0.27} />
    </mesh>
    {g.rear.map((geometry, i) => <mesh key={i} geometry={geometry} raycast={noRaycast}>
      <meshStandardMaterial color="#1c2733" side={2} roughness={0.3} />
    </mesh>)}
    <mesh geometry={g.annex} raycast={noRaycast}>
      <meshStandardMaterial color="#293b52" emissive="#ffecc9" emissiveMap={g.glow} emissiveIntensity={0.3} side={2} roughness={0.27} />
    </mesh>
  </>
}

/** the built corner between V and B: the same concrete terrace with no seats, under a plain blue sheet with the crest */
export function CrestBanner({ arc }: { arc: (typeof crestBanners)[number] }) {
  const logo = useCrest()
  const concrete = useConcrete()
  const g = useMemo(() => {
    const { profile: t, slot, s0, s1 } = arc
    // down the front wall, then over the top edge of every riser to the back wall
    const slope = Array.from({ length: t.rows }, (_, k) => ({ d: rowDepth(t, k + 1), y: rowHeight(t, k + 1) + SHEET.lift }))
    const rows = [{ d: t.d0 - 0.05, y: SHEET.base }, { d: t.d0 - 0.05, y: t.h0 + SHEET.lift }, ...slope]
    // the square lies on the slope, upright as seen from the pitch
    const d = (t.d0 + tierBack(t)) / 2
    const p = pathPoint(shape, slot, (s0 + s1) / 2, d)
    const angle = Math.atan(t.rise / t.rowDepth)
    const up = new Vector3(p.nx * Math.cos(angle), Math.sin(angle), p.nz * Math.cos(angle))
    const normal = new Vector3(-p.nx * Math.sin(angle), Math.cos(angle), -p.nz * Math.sin(angle))
    return {
      sheet: band(rows.map(({ d, y }) => ({ paths: segPaths(shape, [arc], d), y }))),
      concrete: blockGeometry(shape, t, slot, s0, s1),
      at: new Vector3(p.x, t.h0 + (d - t.d0) * t.rise / t.rowDepth + SHEET.lift + 0.06, p.z),
      turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(up, normal), up, normal)),
    }
  }, [arc])
  const map = useMemo(() => crestCardTexture(logo), [logo])
  return <>
    <mesh geometry={g.concrete} raycast={noRaycast} receiveShadow><meshLambertMaterial {...concrete.maps} color={concrete.color} side={2} /></mesh>
    <mesh geometry={g.sheet} raycast={noRaycast}>
      <meshStandardMaterial color={SHEET.blue} emissive={SHEET.blue} emissiveIntensity={0.22} roughness={0.85} side={2} />
    </mesh>
    <mesh position={g.at} quaternion={g.turn} raycast={noRaycast}>
      <planeGeometry args={[SHEET.square, SHEET.square]} />
      <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.22} roughness={0.85} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  </>
}

/** blue club banners with the crest, one along the curved front wall of each outer block of V */
export function Banners() {
  const logo = useCrest()
  const map = useMemo(() => {
    const texture = bannerTexture(logo, BANNER.width / BANNER.height)
    texture.repeat.set(1 / BANNER.width, 1 / BANNER.height)
    return texture
  }, [logo])
  const geometry = useMemo(() => mergeGeometries(stadium.blocks.filter((b) => b.standId === 'V' && b.slot !== 'S').map(({ slot, s0, s1, profile: t }) => {
    const d = t.d0 - BANNER.gap
    const [mid, half] = [(s0 + s1) / 2, BANNER.width / 2 / slotLength(shape, slot, d)]
    const paths = segPaths(shape, [{ slot, s0: mid - half, s1: mid + half }], d)
    const y = t.h0 - t.fascia + 0.35
    return band([{ paths, y }, { paths, y: y + BANNER.height }])
  })), [])
  return <mesh geometry={geometry} raycast={noRaycast}>
    <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.22} roughness={0.85} side={2} />
  </mesh>
}

export function PlayerBanners() {
  const geometry = useMemo(() => {
    const { inner, outer, rows } = PLAYER_BANNERS
    const back = rowDepth(east, rows)
    // the inner edge runs parallel to the slanted notch wall
    const slant = PLAYER_NOTCH.front - PLAYER_NOTCH.back
    const sheet = (side: number) => {
      const row = (edge: number, z: number): Path => (side < 0 ? [[-outer, z], [-edge, z]] : [[edge, z], [outer, z]])
      return band([
        { paths: [row(inner, FRONT_WALL - 0.06)], y: east.h0 + 0.06 },
        { paths: [row(inner - slant, FRONT_WALL + back)], y: rowHeight(east, rows) + 0.08 },
      ])
    }
    return mergeGeometries([sheet(-1), sheet(1)])
  }, [])
  return <mesh geometry={geometry} raycast={noRaycast}><meshLambertMaterial color="#294fae" side={2} /></mesh>
}

/** a solid wall from the ground between two lines of [x, z, top height] */
function wall(face: Path, back: Path) {
  const foot = (path: Path): Path => path.map(([x, z]) => [x, z])
  const strip = (paths: Path[]) => band(paths.map((path) => ({ paths: [path], y: 0 })))
  return mergeGeometries([
    strip([foot(face), face, back, foot(back)]),
    ...[0, face.length - 1].map((i) => strip([foot([face[i], back[i]]), [face[i], back[i]]])),
  ])
}

/** the open notch in the middle of V: slanted concrete walls with railings, the arch the players come out of and the yellow walk */
export function PlayersNotch() {
  const concrete = useConcrete()
  const g = useMemo(() => {
    const { front, back, rows } = PLAYER_NOTCH
    const [z0, z1] = [FRONT_WALL - 0.1, FRONT_WALL + rowDepth(east, rows)]
    const height = rowHeight(east, rows)
    const steel: Matrix4[] = []
    const rail = (a: Vector3, b: Vector3) => {
      const posts = Math.ceil(a.distanceTo(b) / 1.4)
      for (const lift of [0.55, 1.05]) steel.push(beamMatrix(a.clone().setY(a.y + lift), b.clone().setY(b.y + lift), 0.05))
      for (let k = 0; k <= posts; k++) {
        const p = a.clone().lerp(b, k / posts)
        steel.push(beamMatrix(p, p.clone().setY(p.y + 1.05), 0.05))
      }
    }
    const walls = [-1, 1].map((side) => {
      const line = (offset: number): Path => [[side * (front + offset), z0, east.h0 + 0.15], [side * (back + offset), z1, height + 0.15]]
      const [[x0, , y0], [x1, , y1]] = line(-0.05)
      rail(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1))
      return wall(line(-0.2), line(0.1))
    })
    rail(new Vector3(-back, height, z1 - 0.2), new Vector3(back, height, z1 - 0.2))
    const [w, a] = [back + 0.1, ARCH.half]
    const face = new Shape()
      .moveTo(-w, 0).lineTo(-a, 0).lineTo(-a, ARCH.spring)
      .absarc(0, ARCH.spring, a, Math.PI, 0, true)
      .lineTo(a, 0).lineTo(w, 0).lineTo(w, height).lineTo(-w, height)
    const end = z1 - ARCH.wall
    // the walk ends level with the front of the dugouts
    const start = FRONT_WALL - (DUGOUTS[0]?.front ?? 0)
    return {
      walls: mergeGeometries(walls),
      arch: new ExtrudeGeometry(face, { depth: ARCH.wall, bevelEnabled: false }).translate(0, 0, end),
      dark: new BoxGeometry(2 * a + 0.1, ARCH.spring + a + 0.1, 0.02).translate(0, (ARCH.spring + a) / 2, z1 - 0.02),
      walk: [boxMatrix(0, 0.02, (start + z1) / 2, 0, PATH_WIDTH, 0.03, z1 - start)],
      steel,
    }
  }, [])
  return <>
    {[g.walls, g.arch].map((geometry, i) => <mesh key={i} geometry={geometry} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial {...concrete.maps} color={concrete.color} side={2} />
    </mesh>)}
    <mesh geometry={g.dark} raycast={noRaycast}><meshBasicMaterial color="#050608" /></mesh>
    <Members matrices={g.walk}><meshLambertMaterial color={look.aisle('N')} /></Members>
    <Members matrices={g.steel}><meshStandardMaterial color="#b4bbc6" metalness={0.4} roughness={0.4} /></Members>
  </>
}

/** the main stand's end walls: diagonal over the lowest rows, then straight up to the boxes, sloping with the rows */
export function MainStandEnds() {
  const geometry = useMemo(() => {
    const [lower, upper] = [...new Set(stadium.blocks.filter((b) => b.slot === 'N').map((b) => b.profile))].sort((a, b) => a.d0 - b.d0)
    const w = shape.northHalfLength ?? shape.a
    const slope = (t: typeof lower, d: number) => t.h0 + (d - t.d0) * t.rise / t.rowDepth + PARAPET.height
    const knee = (row: number) => lower.d0 + row * lower.rowDepth
    const diagonal = (d: number) => w - mainStandInset((d - lower.d0) / lower.rowDepth + 0.5)
    // [depth, inner face, height]: over the diagonal the face hides the stepped ends of the rows
    const points = [
      [lower.d0 - 0.1, diagonal(lower.d0 - 0.1) - 0.4, slope(lower, lower.d0)],
      [knee(10), diagonal(knee(10)) - 0.4, slope(lower, knee(10))],
      [knee(10.5), w - 0.05, slope(lower, knee(10.5))],
      [tierBack(lower), w - 0.05, slope(lower, tierBack(lower))],
      [upper.d0, w - 0.05, slope(upper, upper.d0)],
      [tierBack(upper) + 0.6, w - 0.05, slope(upper, tierBack(upper))],
    ]
    return mergeGeometries([-1, 1].map((side) => {
      const line = (x: (inner: number, d: number) => number): Path => points.map(([d, inner, y]) => [side * x(inner, d), -(shape.r0 + d), y])
      return wall(line((inner) => inner), line((inner, d) => Math.max(inner, diagonal(Math.min(d, knee(10.5)))) + 0.55))
    }))
  }, [])
  return <mesh geometry={geometry} raycast={noRaycast} receiveShadow><meshStandardMaterial color="#c1c3c4" roughness={0.88} side={2} /></mesh>
}

export function AmbulanceBay() {
  const bay = useMemo(() => {
    const { slot, s0, s1, profile } = ambulanceBay
    const centre = pathPoint(shape, slot, (s0 + s1) / 2, profile.d0)
    const { width, height, front, rear, road } = AMBULANCE_PASSAGE
    const depth = rear - front
    const tunnelMid = -(front + rear) / 2
    return {
      centre,
      heading: Math.atan2(-centre.nx, -centre.nz),
      shell: [
        boxMatrix(0, height + 0.35, tunnelMid, 0, width + 0.6, 0.7, depth),
        ...[-1, 1].map(side => boxMatrix(side * (width / 2 + 0.12), height / 2, tunnelMid, 0, 0.24, height, depth)),
      ],
      portals: [front, rear].flatMap((d) => [
        boxMatrix(0, height + 0.35, -d, 0, width + 1.6, 0.7, 0.45),
        ...[-1, 1].map(side => boxMatrix(side * (width / 2 + 0.4), height / 2, -d, 0, 0.8, height, 0.45)),
      ]),
      road: [boxMatrix(0, -0.02, -road / 2, 0, width, 0.07, road)],
    }
  }, [])

  return <group position={[bay.centre.x, 0, bay.centre.z]} rotation-y={bay.heading}>
    <Members matrices={bay.shell}><meshLambertMaterial color="#4d504d" /></Members>
    <Members matrices={bay.portals}><meshLambertMaterial color="#85817a" /></Members>
    <Members matrices={bay.road}><meshLambertMaterial color="#494d50" /></Members>
  </group>
}

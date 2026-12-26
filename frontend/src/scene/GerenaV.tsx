import { useMemo } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Matrix4, Quaternion, Shape, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { AMBULANCE_PASSAGE, CREST_WINDOW, MAIN_PORTALS, PLAYER_BANNERS, PLAYER_NOTCH, ambulanceBay, crestBanners, mainStandInset } from '../demo/georgiAsparuhov'
import { PARAPET, pathPoint, rowDepth, rowHeight, slotLength, tierBack, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import { MIRROR } from './evening'
import { useCladding } from './architecture'
import { band, beamMatrix, boxMatrix, noRaycast, segPaths, type Path } from './band'
import { glassTexture, paint } from './canvasTextures'
import { useConcrete } from './concrete'
import { blockGeometry } from './extrude'
import { bannerTexture, crest, crestCardTexture, words } from './gerenaTextures'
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

type Draw = (g: CanvasRenderingContext2D, w: number, h: number, logo: HTMLImageElement | null) => void

/** a printed sheet or board, `width` by `height` metres; `draw` paints it at 64 pixels a metre */
export function Print({ width, height, draw, ...place }: { width: number; height: number; draw: Draw } & ThreeElements['mesh']) {
  const logo = useCrest()
  const map = useMemo(() => paint(Math.round(width * 64), Math.round(height * 64), (g) => draw(g, width * 64, height * 64, logo)), [width, height, draw, logo])
  return <mesh {...place} raycast={noRaycast}>
    <planeGeometry args={[width, height]} />
    <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.25} roughness={0.85} transparent alphaTest={0.3} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
  </mesh>
}

const roofSign: Draw = (g, w, h, logo) => {
  g.fillStyle = '#eceef0'
  g.fillRect(0, 0, w, h)
  words(g, 'ПФК ЛЕВСКИ СОФИЯ', w / 2, h / 2, h * 0.55, w * 0.74, '#17398a')
  if (logo) for (const x of [0.07, 0.93]) crest(g, logo, w * x, h / 2, h * 0.86)
}
const balconySign: Draw = (g, w, h) => {
  g.fillStyle = '#f2f3f4'
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 5; i++) words(g, 'ЛЕВСКИ 1914', w * (i + 0.5) / 5, h / 2, h * 0.8, w / 5 * 0.8, '#17398a')
}

/** the old club building on top of the middle of the stand: two glazed levels under flat roofs, the board on the roof and a wing each side */
export function CentreBuilding() {
  const clad = useCladding()
  const g = useMemo(() => {
    const [W, D, F] = [30, 10, 0.62]
    const l1 = TOP + 0.5
    const [h1, h2] = [3, 2.4]
    const l2 = l1 + h1 + 0.9
    const roof = l2 + h2 + 0.5
    const walls: Matrix4[] = []
    const dark: Matrix4[] = []
    const mullions: Matrix4[] = []
    const plant: Matrix4[] = []
    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => boxMatrix(x, y, z, 0, sx, sy, sz)
    walls.push(box(0, TOP / 2, BACK + 0.05 + D / 2, W, TOP, D))
    dark.push(box(0, TOP + 0.25, BACK + F + 0.2 + (D - F) / 2, W - 0.4, 0.5, D - F - 0.4))
    walls.push(box(0, l1 + h1 / 2, BACK + F + 0.1 + (D - F) / 2, W, h1, D - F - 0.1))
    walls.push(box(0, l1 + h1 + 0.15, BACK - 0.4 + (D + 1) / 2, W + 1.4, 0.3, D + 1))
    walls.push(box(0, l1 + h1 + 0.65, BACK + 1.4 + (D - 1.4) / 2, W - 3, 0.7, D - 1.4))
    walls.push(box(0, l2 + h2 / 2, BACK + 2 + (D - 2) / 2, W - 3.4, h2, D - 2))
    walls.push(box(0, l2 + h2 + 0.25, BACK + 0.8 + (D - 0.4) / 2, W - 2, 0.5, D - 0.4))
    dark.push(box(0, roof + 0.5, BACK + 3.5, W - 8, 1, 3))
    // the wings: a white cabin with a wide window on the right of the picture, a lower one on the left
    walls.push(box(-W / 2 - 3.3, l1 + 1.6, BACK + 3.6, 6.4, 3.2, 5.2))
    walls.push(box(-W / 2 - 3.3, l1 + 3.3, BACK + 3.6, 6.8, 0.2, 5.6))
    walls.push(box(W / 2 + 1.7, l1 + 1.1, BACK + 3.6, 3.2, 2.2, 4.4))
    dark.push(box(-W / 2 - 3.3, l1 + 1.7, BACK + 0.97, 4.4, 1.7, 0.1))
    for (let x = -W / 2 + 0.2; x <= W / 2; x += 3.7) mullions.push(box(x, l1 + h1 / 2, BACK + F - 0.08, 0.16, h1, 0.2))
    for (let x = -W / 2 + 2; x <= W / 2 - 2; x += 2.6) mullions.push(box(x, l2 + h2 / 2, BACK + 1.9, 0.1, h2, 0.14))
    for (let x = -W / 2 + 4; x < W / 2 - 3; x += 6.5) plant.push(box(x, l1 + h1 + 0.75, BACK + 0.9, 1.3, 0.8, 0.7))
    for (const x of [-9, -3, 3, 9]) mullions.push(box(x, roof + 1.6, BACK + 2.2, 0.16, 2.4, 0.16))
    const dish = new CylinderGeometry(1.2, 1.2, 0.15, 24).rotateX(Math.PI / 2).translate(-W / 2 + 0.5, roof + 2.2, BACK + 2.4)
    mullions.push(box(-W / 2 + 0.5, roof + 0.8, BACK + 2.6, 0.14, 2, 0.14))
    const pane = (xa: number, xb: number, z: number, y: number, h: number) => band([{ paths: [[[xb, z], [xa, z]]], y }, { paths: [[[xb, z], [xa, z]]], y: y + h }])
    return {
      walls, dark, mullions, plant, dish, roof, fascia: l1 + h1 + 0.15,
      glazed: [
        pane(-W / 2 + 0.3, W / 2 - 0.3, BACK + F, l1 + 0.1, h1 - 0.2),
        pane(-W / 2 + 1.9, W / 2 - 1.9, BACK + 1.95, l2 + 0.1, h2 - 0.2),
      ],
      rear: [pane(-W / 2 + 1, W / 2 - 1, BACK + D + 0.03, l1 + 0.3, 2.5), pane(-W / 2 + 1, W / 2 - 1, BACK + D + 0.06, 2.2, 3.2)],
      glow: glassTexture(h1 - 0.2),
    }
  }, [])
  return <>
    <Members matrices={g.walls} receiveShadow><meshStandardMaterial color="#d8d9d6" roughness={0.9} {...clad({ world: true, bay: [2.5, 1.55], lip: true, scan: 0.5 })} /></Members>
    <Members matrices={g.dark}><meshStandardMaterial color="#1c2128" roughness={0.6} /></Members>
    <Members matrices={g.mullions}><meshStandardMaterial color="#c3c8cd" /></Members>
    <Members matrices={g.plant}><meshStandardMaterial color="#b3bac1" roughness={0.7} /></Members>
    <mesh geometry={g.dish} raycast={noRaycast}><meshStandardMaterial color="#d5d8da" roughness={0.6} /></mesh>
    {g.glazed.map((geometry, i) => <mesh key={i} geometry={geometry} raycast={noRaycast}>
      <meshStandardMaterial color="#293b52" emissive="#ffecc9" emissiveMap={g.glow} emissiveIntensity={0.42} {...MIRROR} side={2} roughness={0.27} />
    </mesh>)}
    {g.rear.map((geometry, i) => <mesh key={i} geometry={geometry} raycast={noRaycast}>
      <meshStandardMaterial color="#1c2733" side={2} roughness={0.3} />
    </mesh>)}
    <Print width={22} height={2.8} draw={roofSign} position={[0, g.roof + 2.6, BACK + 2]} rotation-y={Math.PI} />
    <Print width={28} height={0.5} draw={balconySign} position={[0, g.fascia - 0.03, BACK - 0.93]} rotation-y={Math.PI} />
  </>
}

const crestPane: Draw = (g, w, h, logo) => {
  g.fillStyle = '#0f2c5c'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#1d4d8c'
  for (let i = 1; i < 6; i++) g.fillRect(w * i / 6 - 2, 0, 4, h)
  if (logo) crest(g, logo, w / 2, h * 0.52, h * 0.72)
}

const portalSign: Draw = (g, w, h) => {
  g.fillStyle = '#17398a'
  g.fillRect(0, 0, w, h)
  words(g, 'ЛЕВСКИ', w / 2, h / 2, h * 0.8, w * 0.86, '#ffffff')
}

/** the lit entrances of the main stand: the two big ones in the middle and the ones off the cross aisle */
export function MainPortals() {
  const g = useMemo(() => {
    const tiers = [...new Set(stadium.blocks.filter((b) => b.slot === 'N').map((b) => b.profile))].sort((a, b) => a.d0 - b.d0)
    const [lower, upper] = tiers
    const frame: Matrix4[] = [], lit: Matrix4[] = [], dark: Matrix4[] = [], rail: Matrix4[] = [], lamps: Matrix4[] = []
    const box = (x: number, y: number, d: number, sx: number, sy: number, sz: number) => boxMatrix(x, y, -(shape.r0 + d), 0, sx, sy, sz)
    /** an opening with its face at depth d, reaching `deep` into the stand */
    const portal = (x: number, y: number, top: number, d: number, width: number, deep: number) => {
      for (const side of [-1, 1]) frame.push(box(x + side * (width / 2 - 0.17), (y + top) / 2, d + deep / 2, 0.34, top - y, deep))
      frame.push(box(x, top + 0.15, d + deep / 2, width + 0.2, 0.3, deep + 0.2))
      lit.push(box(x, (y + top) / 2, d + 0.12, width - 0.7, top - y - 0.06, 0.02))
      for (const k of [-0.25, 0, 0.25]) dark.push(box(x + k * (width - 0.7), y + (top - y) * 0.37, d + 0.09, 0.07, (top - y) * 0.74, 0.02))
      dark.push(box(x, y + (top - y) * 0.74, d + 0.08, width - 0.7, 0.09, 0.02))
    }
    const at = (row: number) => lower.d0 + row * lower.rowDepth
    const height = (row: number) => lower.h0 + row * lower.rise
    const [front, mid] = MAIN_PORTALS
    const boxes = [
      { y: 0, top: 3.7, d: lower.d0 - 0.3, width: 2 * front.half - 0.5, deep: at(front.rows[1]) - lower.d0 },
      { y: height(mid.rows[0] - 1), top: height(mid.rows[0] - 1) + 2.8, d: at(mid.rows[0] - 1), width: 2 * mid.half - 0.5, deep: (mid.rows[1] - mid.rows[0]) * lower.rowDepth },
    ]
    for (const b of boxes) portal(0, b.y, b.top, b.d, b.width, b.deep)
    // the opening under the boxes: side walls, glass that hides the last steps and a railing in front
    const sill = upper.h0 + (CREST_WINDOW.from - 2) * upper.rise
    const lip = upper.d0 + (CREST_WINDOW.from - 1) * upper.rowDepth
    const deep = tierBack(upper) - lip
    const head = tierTop(upper) + 1
    for (const side of [-1, 1]) {
      frame.push(box(side * CREST_WINDOW.half, (sill + head) / 2, lip + deep / 2, 0.3, head - sill, deep))
      lamps.push(box(side * 1.6, head - 0.05, lip + 0.4, 0.35, 0.06, 0.35))
    }
    const floor = sill + upper.rise + 0.03
    dark.push(box(0, (sill + floor) / 2, lip + 0.4, 2 * CREST_WINDOW.half - 0.3, floor - sill, 0.8))
    for (const y of [0.5, 0.95]) rail.push(box(0, floor + y, lip + 0.1, 2 * CREST_WINDOW.half - 0.3, 0.06, 0.06))
    for (let x = -3; x <= 3; x += 1.5) rail.push(box(x, floor + 0.48, lip + 0.1, 0.06, 0.95, 0.06))
    const window = { width: 2 * CREST_WINDOW.half - 0.3, height: head - floor, y: (head + floor) / 2, z: -(shape.r0 + lip + 0.75) }
    const half = shape.northHalfLength!
    for (const b of stadium.blocks) {
      if (b.slot !== 'N' || b.profile !== upper || !b.s0) continue
      portal(half * (2 * b.s0 - 1), upper.h0 - upper.fascia, upper.h0 + 1.3, upper.d0 - 0.5, 3.2, 0.9)
    }
    return { frame, lit, dark, rail, lamps, window, signs: boxes.map((b) => ({ width: b.width, y: b.top + 0.15, z: -(shape.r0 + b.d - 0.13) })) }
  }, [])
  return <>
    <Members matrices={g.frame}><meshStandardMaterial color="#e4e5e1" emissive="#2b2c2e" roughness={0.9} /></Members>
    <Members matrices={g.lit}><meshBasicMaterial color={[0.95, 0.76, 0.48]} /></Members>
    <Members matrices={g.dark}><meshStandardMaterial color="#20262e" roughness={0.7} /></Members>
    <Members matrices={g.rail}><meshStandardMaterial color="#c3cad1" metalness={0.2} roughness={0.5} /></Members>
    <Members matrices={g.lamps}><meshBasicMaterial color={[1.3, 1.05, 0.7]} /></Members>
    <Print width={g.window.width} height={g.window.height} draw={crestPane} position={[0, g.window.y, g.window.z]} />
    {g.signs.map(({ width, y, z }) => <Print key={y} width={width * 0.8} height={0.55} draw={portalSign} position={[0, y + 0.02, z]} />)}
  </>
}

const clubName: Draw = (g, w, h) => words(g, 'ЛЕВСКИ', w / 2, h / 2, h * 0.9, w, '#ffffff')
const clubYear: Draw = (g, w, h) => words(g, 'СОФИЯ 1914', w / 2, h / 2, h * 0.6, w * 0.94, '#ffffff')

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
      // words above and below the square, along the slope
      words: [-1, 1].map((k) => new Vector3(p.x, t.h0 + (d - t.d0) * t.rise / t.rowDepth + SHEET.lift + 0.06, p.z).addScaledVector(up, k * (SHEET.square / 2 + 2.3))),
      turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(up, normal), up, normal)),
    }
  }, [arc])
  const map = useMemo(() => crestCardTexture(logo), [logo])
  return <>
    <mesh geometry={g.concrete} raycast={noRaycast} receiveShadow><meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors side={2} /></mesh>
    <mesh geometry={g.sheet} raycast={noRaycast}>
      <meshStandardMaterial color={SHEET.blue} emissive={SHEET.blue} emissiveIntensity={0.22} roughness={0.85} side={2} />
    </mesh>
    <mesh position={g.at} quaternion={g.turn} raycast={noRaycast}>
      <planeGeometry args={[SHEET.square, SHEET.square]} />
      <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.22} roughness={0.85} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
    <Print width={9} height={2.6} draw={clubName} position={g.words[1]} quaternion={g.turn} />
    <Print width={9} height={2.6} draw={clubYear} position={g.words[0]} quaternion={g.turn} />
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

const sheetCrest: Draw = (g, w, h, logo) => logo && crest(g, logo, w / 2, h * 0.22, h * 0.4)
const motto: Draw = (g, w, h, logo) => {
  sheetCrest(g, w, h, logo)
  words(g, 'ОТБОРА', w / 2, h * 0.58, h * 0.2, w * 0.92, '#ffffff')
  words(g, 'НА НАРОДА', w / 2, h * 0.8, h * 0.2, w * 0.92, '#ffffff')
}
const since: Draw = (g, w, h, logo) => {
  sheetCrest(g, w, h, logo)
  words(g, '1914', w / 2, h * 0.68, h * 0.52, w * 0.92, '#ffffff', { weight: 900, italic: true, face: 'wide' })
}

/** the two sheets beside the players' notch: the motto and the year, white on the blue cloth */
export function PlayerBanners() {
  const { inner, outer, rows } = PLAYER_BANNERS
  const g = useMemo(() => {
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
    const low = new Vector3(0, east.h0 + 0.06, FRONT_WALL - 0.06)
    const up = new Vector3(0, rowHeight(east, rows) + 0.08, FRONT_WALL + back).sub(low)
    const length = up.length()
    up.normalize()
    const right = new Vector3(-1, 0, 0)
    const normal = new Vector3().crossVectors(right, up)
    return {
      sheets: mergeGeometries([sheet(-1), sheet(1)]),
      // left of the picture is +x
      prints: [1, -1].map((side) => low.clone().addScaledVector(up, length / 2).addScaledVector(normal, 0.05).setX(side * (inner + outer) / 2)),
      turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, normal)),
      height: length - 1.4,
    }
  }, [inner, outer, rows])
  return <>
    <mesh geometry={g.sheets} raycast={noRaycast}><meshStandardMaterial color="#294fae" roughness={0.55} emissive="#101f47" side={2} /></mesh>
    {[motto, since].map((draw, i) => <Print key={i} width={10.5} height={g.height} draw={draw} position={g.prints[i]} quaternion={g.turn} />)}
  </>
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
  const clad = useCladding()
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
      <meshLambertMaterial {...concrete.maps} color={concrete.color} side={2} {...clad({ world: true, bay: [2.4, 1.2], dark: [0], scan: 0 })} />
    </mesh>)}
    <mesh geometry={g.dark} raycast={noRaycast}><meshBasicMaterial color="#050608" /></mesh>
    <Members matrices={g.walk}><meshLambertMaterial color={look.aisle('N')} /></Members>
    <Members matrices={g.steel}><meshStandardMaterial color="#b4bbc6" metalness={0.4} roughness={0.4} /></Members>
  </>
}

/** the main stand's end walls: diagonal over the lowest rows, then straight up to the boxes, sloping with the rows */
export function MainStandEnds() {
  const clad = useCladding()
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
  return <mesh geometry={geometry} raycast={noRaycast} receiveShadow><meshStandardMaterial color="#c1c3c4" roughness={0.88} side={2} {...clad({ world: true, bay: [3, 1.6], dark: [0], scan: 0.5 })} /></mesh>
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

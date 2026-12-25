import { BufferGeometry, Float32BufferAttribute, type Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V_ANNEX, V_BOX, V_PROFILE, V_ROOF } from '../demo/lokomotivSofia'
import { band, beamMatrix, boxMatrix } from './band'
import { tierTop } from '../stadium/geometry'
import { pushQuad, radialBoxMatrix, V_BACK_D, V_FIN_STATIONS, vContinuousPath, vPoint } from './lokomotivVKit'

function makeGeo(pos: number[], uv: number[]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

export interface SignPlacement {
  text: string
  geometry: BufferGeometry
}

export function buildVExterior() {
  const topRowY = tierTop(V_PROFILE)
  const soffit = V_ROOF.soffit
  const wallD = V_BACK_D + 0.15

  // 1. solid weathered concrete rear wall closing behind row 24 from ground y=0 up to roof soffit
  const rearWall = band([
    { paths: [vContinuousPath(wallD, 0)], y: 0 },
    { paths: [vContinuousPath(wallD, soffit)], y: 0 },
  ])
  // horizontal concrete soffit overhang between rear wall and roof back edge (exterior underside)
  const rearOverhang = band([
    { paths: [vContinuousPath(wallD, soffit - 0.15)], y: 0 },
    { paths: [vContinuousPath(V_ROOF.back, soffit - 0.15)], y: 0 },
  ])
  // rear concrete deck closing the back of the top terrace
  const topWalk = band([
    { paths: [vContinuousPath(V_BACK_D - 0.05, topRowY + 0.1)], y: 0 },
    { paths: [vContinuousPath(wallD, topRowY + 0.1)], y: 0 },
  ])

  // the cream wall seen from the pitch, 3 cm behind the windows
  const innerWall = band([
    { paths: [vContinuousPath(V_BACK_D - 0.01, topRowY + 0.1)], y: 0 },
    { paths: [vContinuousPath(V_BACK_D - 0.01, soffit - 0.15)], y: 0 },
  ])

  // 2. barred steel-grid clerestory windows between structural fin bays (wiki-2007-2.jpg)
  const winInner = band([
    { paths: [vContinuousPath(V_BACK_D - 0.04, 10.65)], y: 0 },
    { paths: [vContinuousPath(V_BACK_D - 0.04, 12.45)], y: 0 },
  ])
  const winOuter = band([
    { paths: [vContinuousPath(wallD + 0.08, 10.65)], y: 0 },
    { paths: [vContinuousPath(wallD + 0.08, 12.45)], y: 0 },
  ])
  const clerestory = mergeGeometries([winInner, winOuter])!

  // 3. central raised press/VIP commentary box (V_BOX: x in [-12, 12], y in [8, 12], btv-04.jpg)
  const bx0 = V_BOX.x[0]
  const bx1 = V_BOX.x[1]
  const bW = bx1 - bx0
  const bCx = (bx0 + bx1) / 2
  const bFrontZ = vPoint('S', 0.5, V_BACK_D - 2.6).z
  const bBackZ = vPoint('S', 0.5, V_BACK_D + 0.2).z
  const bCz = (bFrontZ + bBackZ) / 2
  const bDepth = bBackZ - bFrontZ

  const boxCladdingMatrices: Matrix4[] = [
    // lower red corrugated apron
    boxMatrix(bCx, 9.2, bFrontZ + 0.15, 0, bW, 1.35, 0.3),
    // upper red fascia overhang
    boxMatrix(bCx, 11.95, bFrontZ + 0.12, 0, bW + 0.2, 0.55, 0.45),
    // left & right side walls closing back to rear wall
    boxMatrix(bx0 + 0.18, 10.35, bCz, 0, 0.36, 3.6, bDepth),
    boxMatrix(bx1 - 0.18, 10.35, bCz, 0, 0.36, 3.6, bDepth),
    // bottom underside box soffit slab
    boxMatrix(bCx, 8.52, bCz, 0, bW, 0.24, bDepth),
  ]

  // continuous dark tinted glass strip facing the pitch
  const pgPos: number[] = []
  const pgUv: number[] = []
  pushQuad(
    pgPos, pgUv,
    new Vector3(bx0 + 0.35, 9.88, bFrontZ + 0.12),
    new Vector3(bx1 - 0.35, 9.88, bFrontZ + 0.12),
    new Vector3(bx1 - 0.35, 11.72, bFrontZ + 0.12),
    new Vector3(bx0 + 0.35, 11.72, bFrontZ + 0.12),
    0, 0, 3, 1,
  )
  const pressGlass = makeGeo(pgPos, pgUv)

  // 4. exterior undercroft structural piers & recessed dark bays behind the wall
  const pierMatrices: Matrix4[] = []
  const railMatrices: Matrix4[] = []
  const darkBayMatrices: Matrix4[] = []
  for (let i = 0; i < V_FIN_STATIONS.length; i++) {
    const fin = V_FIN_STATIONS[i]
    // sloped concrete undercroft gusset/pier visible on the exterior
    pierMatrices.push(radialBoxMatrix(fin.at(wallD + 1.25, 4.5), fin.nx, fin.nz, 0.72, 9.0, 2.5))
    if (i < V_FIN_STATIONS.length - 1) {
      const next = V_FIN_STATIONS[i + 1]
      const mid = fin.at(wallD + 0.35, 2.4).lerp(next.at(wallD + 0.35, 2.4), 0.5)
      const dist = fin.at(wallD + 0.35, 2.4).distanceTo(next.at(wallD + 0.35, 2.4))
      darkBayMatrices.push(radialBoxMatrix(mid, fin.nx, fin.nz, Math.max(1, dist - 0.8), 4.8, 0.55))
    }
  }

  // 5. 2-storey rear annex along бул. „Рожен“ (V_ANNEX: x in [-40, 42], z in [67, 87], h = 6 m)
  const ax0 = V_ANNEX.x[0]
  const ax1 = V_ANNEX.x[1]
  const az0 = V_ANNEX.z[0]
  const az1 = V_ANNEX.z[1]
  const aH = V_ANNEX.height
  const aW = ax1 - ax0
  const aD = az1 - az0
  const aCx = (ax0 + ax1) / 2
  const aCz = (az0 + az1) / 2

  const annexConcreteMatrices: Matrix4[] = [
    // ground-floor recessed dark core + flanking concrete piers
    boxMatrix(aCx, aH * 0.74, aCz, 0, aW, aH * 0.52, aD),
    // roof fascia lip
    boxMatrix(aCx, aH + 0.14, aCz, 0, aW + 0.3, 0.28, aD + 0.3),
  ]
  // recessed dark ground-floor colonnade
  darkBayMatrices.push(boxMatrix(aCx, aH * 0.24, aCz, 0, aW - 0.8, aH * 0.48, aD - 0.8))

  // concrete ground-floor columns & upper vertical pilasters along the south facade (+z)
  for (let x = ax0 + 0.6; x <= ax1 - 0.6; x += 6.5) {
    annexConcreteMatrices.push(boxMatrix(x, aH * 0.25, az1 - 0.35, 0, 0.7, aH * 0.5, 0.7))
    annexConcreteMatrices.push(boxMatrix(x, aH * 0.74, az1 + 0.12, 0, 0.38, aH * 0.46, 0.28))
  }

  // annex upper-storey ribbon windows facing бул. „Рожен“ (+z) and sides (±x)
  const awPos: number[] = []
  const awUv: number[] = []
  pushQuad(awPos, awUv, new Vector3(ax0 + 1.5, 3.45, az1 + 0.08), new Vector3(ax1 - 1.5, 3.45, az1 + 0.08), new Vector3(ax1 - 1.5, 5.25, az1 + 0.08), new Vector3(ax0 + 1.5, 5.25, az1 + 0.08), 0, 0, 8, 1)
  pushQuad(awPos, awUv, new Vector3(ax0 - 0.08, 3.45, az0 + 2), new Vector3(ax0 - 0.08, 3.45, az1 - 2), new Vector3(ax0 - 0.08, 5.25, az1 - 2), new Vector3(ax0 - 0.08, 5.25, az0 + 2), 0, 0, 2, 1)
  pushQuad(awPos, awUv, new Vector3(ax1 + 0.08, 3.45, az1 - 2), new Vector3(ax1 + 0.08, 3.45, az0 + 2), new Vector3(ax1 + 0.08, 5.25, az0 + 2), new Vector3(ax1 + 0.08, 5.25, az1 - 2), 0, 0, 2, 1)
  const annexWindows = makeGeo(awPos, awUv)

  // weathered flat grey roof of the annex
  const arPos: number[] = []
  const arUv: number[] = []
  pushQuad(arPos, arUv, new Vector3(ax0, aH + 0.29, az0), new Vector3(ax1, aH + 0.29, az0), new Vector3(ax1, aH + 0.29, az1), new Vector3(ax0, aH + 0.29, az1), 0, 0, 8, 2)
  const annexRoof = makeGeo(arPos, arUv)

  // exterior concrete entry stairs positioned cleanly in the bay beside each end of the annex
  const stairXs = [-42.3, 49.3]
  const signs: SignPlacement[] = []
  const signLabels = ['V БЛОК • ВХОД 2', 'VI БЛОК • ВХОД 1']
  for (let i = 0; i < stairXs.length; i++) {
    const sx = stairXs[i]
    const steps = 10
    for (let k = 0; k < steps; k++) {
      const y = (k + 0.5) * (3.1 / steps)
      const z = az0 + 9.2 - k * 0.42
      annexConcreteMatrices.push(boxMatrix(sx, y / 2, z, 0, 4.2, y, 0.46))
    }
    // landing slab connecting to rear entrance
    annexConcreteMatrices.push(boxMatrix(sx, 2.95, az0 + 3.2, 0, 4.6, 0.35, 3.8))
    // dark steel stair handrails
    for (const dx of [-1.95, 1.95]) {
      const bot = new Vector3(sx + dx, 0.95, az0 + 9.3)
      const top = new Vector3(sx + dx, 3.95, az0 + 5.0)
      railMatrices.push(beamMatrix(bot, top, 0.055))
      railMatrices.push(beamMatrix(bot.clone().add(new Vector3(0, -0.45, 0)), top.clone().add(new Vector3(0, -0.45, 0)), 0.035))
      for (const f of [0, 0.33, 0.66, 1]) {
        const p = bot.clone().lerp(top, f)
        railMatrices.push(beamMatrix(p.clone().add(new Vector3(0, -0.95, 0)), p, 0.04))
      }
    }
    // Bulgarian concrete entrance signage plate facing бул. „Рожен“ (+z), clear of fin piers
    const sgPos: number[] = []
    const sgUv: number[] = []
    const sy = 5.45
    const sz = az0 + 3.2
    pushQuad(sgPos, sgUv, new Vector3(sx - 2.4, sy - 0.45, sz), new Vector3(sx + 2.4, sy - 0.45, sz), new Vector3(sx + 2.4, sy + 0.45, sz), new Vector3(sx - 2.4, sy + 0.45, sz), 0, 0, 1, 1)
    signs.push({ text: signLabels[i], geometry: makeGeo(sgPos, sgUv) })
  }

  return {
    rearConcrete: mergeGeometries([rearWall, rearOverhang, topWalk])!,
    innerWall,
    clerestory,
    pressGlass,
    boxCladdingMatrices,
    pierMatrices,
    darkBayMatrices,
    annexConcreteMatrices,
    annexWindows,
    annexRoof,
    railMatrices,
    signs,
  }
}

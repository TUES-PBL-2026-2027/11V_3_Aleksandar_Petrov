import { BufferGeometry, Float32BufferAttribute, type Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V_ENDS, V_ROOF } from '../demo/lokomotivSofia'
import { band, beamMatrix } from './band'
import { pushQuad, V_FIN_STATIONS, vContinuousPath, vPoint } from './lokomotivVKit'

function makeGeo(pos: number[], uv: number[]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

export function buildVRoof() {
  const { front, back, soffit, top, coffer } = V_ROOF
  const cofferY = soffit + coffer

  // 1. pale concrete front fascia with subtle bottom drip bevel & rear overhang edge
  const frontFascia = band([
    { paths: [vContinuousPath(front, soffit)], y: 0 },
    { paths: [vContinuousPath(front, top)], y: 0 },
  ])
  const dripLip = band([
    { paths: [vContinuousPath(front, soffit)], y: 0 },
    { paths: [vContinuousPath(front + 0.45, soffit)], y: 0 },
  ])
  const rearFascia = band([
    { paths: [vContinuousPath(back, top)], y: 0 },
    { paths: [vContinuousPath(back, soffit)], y: 0 },
  ])

  // vertical end fascia caps at SE 11° and SW 169° (stadiony-exterior.jpg)
  const capPos: number[] = []
  const capUv: number[] = []
  const ends = [
    { slot: 'SE' as const, s: V_ENDS.SE.from / 90 },
    { slot: 'SW' as const, s: (V_ENDS.SW.to - 90) / 90 },
  ]
  for (const { slot, s } of ends) {
    const pF = vPoint(slot, s, front)
    const pB = vPoint(slot, s, back)
    pushQuad(
      capPos, capUv,
      new Vector3(pF.x, soffit, pF.z),
      new Vector3(pB.x, soffit, pB.z),
      new Vector3(pB.x, top, pB.z),
      new Vector3(pF.x, top, pF.z),
      0, 0, back - front, top - soffit,
    )
  }
  const fascia = mergeGeometries([frontFascia, dripLip, rearFascia, makeGeo(capPos, capUv)])!

  // 2. weathered dark-grey roof top surface (vesti-aerial.jpg)
  const roofTop = band([
    { paths: [vContinuousPath(front, top)], y: 0 },
    { paths: [vContinuousPath(back, top)], y: 0 },
  ])

  // distinct darker waterproofed central roof patch (vesti-aerial.jpg / sat-grid.png)
  const patchPos: number[] = []
  const patchUv: number[] = []
  const pF0 = vPoint('S', 0.14, front + 0.4)
  const pF1 = vPoint('S', 0.86, front + 0.4)
  const pB1 = vPoint('S', 0.86, back - 0.4)
  const pB0 = vPoint('S', 0.14, back - 0.4)
  pushQuad(
    patchPos, patchUv,
    new Vector3(pF0.x, top + 0.025, pF0.z),
    new Vector3(pF1.x, top + 0.025, pF1.z),
    new Vector3(pB1.x, top + 0.025, pB1.z),
    new Vector3(pB0.x, top + 0.025, pB0.z),
    0, 0, 12, 6,
  )
  const roofPatch = makeGeo(patchPos, patchUv)

  // 3. recessed dark-grey coffered underside panels (wiki-2007-2.jpg)
  const cofferPanels = band([
    { paths: [vContinuousPath(back - 0.25, cofferY)], y: 0 },
    { paths: [vContinuousPath(front + 0.42, cofferY)], y: 0 },
  ])

  // 4. radial concrete T-beams at every fin station + 3 transverse purlin ribs
  const beamMatrices: Matrix4[] = []
  for (const fin of V_FIN_STATIONS) {
    const a = fin.at(front + 0.45, soffit + coffer / 2)
    const b = fin.at(back - 0.2, soffit + coffer / 2)
    beamMatrices.push(beamMatrix(a, b, 0.34, coffer))
    // lower T-beam flange lip
    beamMatrices.push(beamMatrix(
      fin.at(front + 0.45, soffit + 0.06),
      fin.at(back - 0.2, soffit + 0.06),
      0.54, 0.12,
    ))
  }

  // transverse purlin ribs spanning the full arc between radial beams (wiki-2007-2.jpg)
  const purlinDepths = [
    front + (back - front) * 0.25,
    front + (back - front) * 0.52,
    front + (back - front) * 0.78,
  ]
  for (const pd of purlinDepths) {
    const pts = vContinuousPath(pd, soffit + coffer * 0.58)
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new Vector3(pts[i][0], pts[i][2]!, pts[i][1])
      const b = new Vector3(pts[i + 1][0], pts[i + 1][2]!, pts[i + 1][1])
      beamMatrices.push(beamMatrix(a, b, 0.28, coffer * 0.78))
    }
  }

  return {
    fascia,
    roofTop,
    roofPatch,
    cofferPanels,
    beams: beamMatrices,
  }
}

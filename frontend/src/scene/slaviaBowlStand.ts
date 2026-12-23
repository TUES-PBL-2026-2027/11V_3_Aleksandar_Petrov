import { Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SLAVIA_REAR } from '../demo/aleksandarShalamanov'
import { DUGOUTS, look } from './layout'
import { type Path, along, band, beamMatrix, boxMatrix, segPaths } from './band'
import { type MatrixBag, backD, frontD, frontSegs, openSegs, shape, terrace, topY, walkY } from './slaviaBowlKit'

const REAR_FENCE_H = 1.15
const WALL_COPING_H = 0.09
const WALL_COPING_D = 0.36

function chord(paths: Path[], y: number, width: number, into: MatrixBag['darkSteel']) {
  const v = (x: number, py: number, z: number) => new Vector3(x, py, z)
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      into.push(beamMatrix(v(path[i - 1][0], y, path[i - 1][1]), v(path[i][0], y, path[i][1]), width))
    }
  }
}

export function buildOpenStandAndPitchside(bag: MatrixBag) {
  // 1. white concrete front wall face & coping lip around the open curves and S stand (matching euro-06 & guide-020)
  const frontIn = segPaths(shape, frontSegs, frontD - 0.34)
  const frontOut = segPaths(shape, frontSegs, frontD + 0.02)
  const frontFace = band([
    { paths: frontIn, y: -0.05 },
    { paths: frontIn, y: terrace.h0 - 0.02 },
  ])
  const frontCoping = band([
    { paths: frontIn, y: terrace.h0 - 0.02 },
    { paths: frontOut, y: terrace.h0 - 0.02 },
  ])
  for (const p of along(frontIn, 4.0)) {
    bag.white.push(boxMatrix(p.x, terrace.h0 - WALL_COPING_H / 2, p.z, p.rot, 0.3, WALL_COPING_H, WALL_COPING_D))
  }

  // 2. rear concrete backing wall, top service walkway and outer earth/grass embankment (skipping main building N shoulder)
  const rearInner = segPaths(shape, openSegs, backD - 0.1)
  const rearOuter = segPaths(shape, openSegs, backD + SLAVIA_REAR.walkWidth)
  const slopeFoot = segPaths(shape, openSegs, backD + SLAVIA_REAR.walkWidth + SLAVIA_REAR.bankRun)

  const backing = band([
    { paths: rearInner, y: -0.1 },
    { paths: rearInner, y: walkY },
  ])
  const servicePath = band([
    { paths: rearInner, y: walkY },
    { paths: rearOuter, y: walkY },
  ])
  const embankment = band([
    { paths: rearOuter, y: walkY - 0.04 },
    { paths: slopeFoot, y: SLAVIA_REAR.footY },
  ])

  // 3. dark steel top perimeter fence / handrail along the outer edge of the service path (euro-06, guide-020)
  const fencePaths = segPaths(shape, openSegs, backD + SLAVIA_REAR.walkWidth - 0.15)
  chord(fencePaths, walkY + REAR_FENCE_H, 0.045, bag.darkSteel)
  chord(fencePaths, walkY + REAR_FENCE_H * 0.52, 0.032, bag.darkSteel)
  chord(fencePaths, walkY + 0.12, 0.032, bag.darkSteel)
  for (const p of along(fencePaths, 2.8)) {
    bag.darkSteel.push(boxMatrix(p.x, walkY + REAR_FENCE_H / 2, p.z, p.rot, 0.05, REAR_FENCE_H, 0.05))
  }

  // 4. low inner rear curb between top terrace row and service walkway
  const curbPaths = segPaths(shape, openSegs, backD + 0.05)
  chord(curbPaths, topY + 0.04, 0.16, bag.concrete)

  // 5. low opaque white end skirts on the two touchline dugouts (matching guide-050, guide-060)
  // Dugouts.tsx handles the clear arch shell, ribs and pale seats; add only the missing low white side panels
  const dugoutSkirts: MatrixBag['white'] = []
  for (const d of DUGOUTS) {
    const depth = d.front - d.back
    const skirtH = 0.38
    const sideZ = d.back + depth / 2
    for (const s of [-1, 1]) {
      const sideX = d.centre + s * (d.length / 2 + 0.015)
      // relative to N side frame; world coordinates mapped below
      dugoutSkirts.push(boxMatrix(sideX, skirtH / 2 + 0.04, sideZ, 0, 0.05, skirtH, depth))
    }
  }

  const concreteGeo = mergeGeometries([backing, servicePath])
  const whiteWallGeo = mergeGeometries([frontFace, frontCoping])
  return { concreteGeo, whiteWallGeo, embankment, dugoutSkirts, dugoutTrimColor: look.shelter.frame ?? '#deded8' }
}

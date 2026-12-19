import { Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SLOTS, pathPoint, slotLength, tierBack } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import { type Seg, band, boxMatrix, segPaths, whole } from './band'
import { CORE_D, LIP_DROP, OUTER_D, bayCount, beam } from './hristoBotevShared'
import { deckUnderside, parapetTop, rear } from './layout'

const { roof, shape } = stadium
const { hOuter } = roof

const FLOOR_Y = -0.6
const EXOSKELETON_SLOTS: SlotId[] = SLOTS.filter((s) => s !== 'N')
const ATRIUM_WIDTH = 38
const ATRIUM_BOTTOM = 4.6
const ATRIUM_TOP = 19.6
// recessed ground floor of the Central Stand street front
const N_GROUND_D = OUTER_D - 1.4
const EAVE_Y = hOuter - LIP_DROP - 0.08

/** vertical band at ring depth d between two heights */
const wall = (segs: Seg[], d: number, y0: number, y1: number) => {
  const paths = segPaths(shape, segs, d)
  return band([{ paths, y: y0 }, { paths, y: y1 }])
}

/** 1. solid closed grey concrete core with its gallery slabs and the lit bays in front of it */
function buildConcreteShell() {
  const exoSegs = whole(EXOSKELETON_SLOTS)

  // core wall around all 8 slots from ground to roof underside (zero gaps)
  const coreWall = wall(whole(SLOTS), CORE_D, FLOOR_Y, deckUnderside(CORE_D) + 0.15)
  // lower inner backing wall sealing under the terrace rear parapet
  const lowerSeal = wall(whole(SLOTS), tierBack(rear) + 0.35, FLOOR_Y, parapetTop + 0.1)
  // horizontal concourse gallery slabs bridging core to outer exoskeleton on the 7 non-N slots
  const gallerySlabs = mergeGeometries([4.6, 11.2, 17.8].map((y) =>
    band([
      { paths: segPaths(shape, exoSegs, CORE_D), y },
      { paths: segPaths(shape, exoSegs, OUTER_D - 0.1), y },
      { paths: segPaths(shape, exoSegs, OUTER_D - 0.1), y: y - 0.32 },
      { paths: segPaths(shape, exoSegs, CORE_D), y: y - 0.32 },
    ]),
  ))

  // warm golden-yellow architectural night uplight wash inside the concourse bays behind the yellow X-braces
  const uplightWall = wall(exoSegs, CORE_D + 0.08, 4.6, 20.2)
  // recessed dark ground-floor gated entrance bays around NE..NW
  const groundBays = wall(exoSegs, CORE_D + 0.12, FLOOR_Y, 4.35)

  return { coreWall: mergeGeometries([coreWall, lowerSeal]), gallerySlabs, uplightWall, groundBays }
}

/** 2. signature bright yellow exposed tubular steel X-bracing exoskeleton on NE, E, SE, S, SW, W, NW */
function addExoskeleton(yellowTubes: Matrix4[], darkMetal: Matrix4[]) {
  const y0 = 4.6
  const yMid = 11.2
  const yTop = 17.8

  for (const slot of EXOSKELETON_SLOTS) {
    const bays = bayCount(slot)
    const pt = (bay: number, y: number, d = OUTER_D) => {
      const { x, z } = pathPoint(shape, slot, bay / bays, d)
      return new Vector3(x, y, z)
    }

    for (let i = 0; i < bays; i++) {
      // vertical perimeter columns from ground to roof eave
      beam(yellowTubes, pt(i, FLOOR_Y), pt(i, EAVE_Y), 0.34)
      // horizontal yellow ring beams at each gallery level
      for (const y of [y0, yMid, yTop, EAVE_Y]) {
        beam(yellowTubes, pt(i, y), pt(i + 1, y), 0.3)
      }
      // exposed X-bracing diagonals on lower and upper concourse tiers
      beam(yellowTubes, pt(i, y0), pt(i + 1, yMid), 0.26)
      beam(yellowTubes, pt(i + 1, y0), pt(i, yMid), 0.26)
      beam(yellowTubes, pt(i, yMid), pt(i + 1, yTop), 0.26)
      beam(yellowTubes, pt(i + 1, yMid), pt(i, yTop), 0.26)
      // short diagonal/vertical ties in the crown band up to the curved eave
      beam(yellowTubes, pt(i + 0.5, yTop), pt(i + 0.5, EAVE_Y), 0.18)

      // ground-floor dark turnstile gate dividers
      const pGate = pathPoint(shape, slot, (i + 0.5) / bays, CORE_D + 0.22)
      darkMetal.push(boxMatrix(pGate.x, (FLOOR_Y + 4.35) / 2, pGate.z, Math.atan2(pGate.nx, pGate.nz), 0.18, 4.95, 0.24))
    }
  }
}

/** 3. Central Stand (N) street front: central glazed atrium + flanking silver louvers over a recessed ground floor */
function buildStreetGlazing() {
  const halfAtriumS = ATRIUM_WIDTH / 2 / slotLength(shape, 'N', OUTER_D)
  const sA0 = 0.5 - halfAtriumS
  const sA1 = 0.5 + halfAtriumS
  const atriumSeg: Seg[] = [{ slot: 'N', s0: sA0, s1: sA1 }]
  const flankSegs: Seg[] = [
    { slot: 'N', s0: 0, s1: sA0 },
    { slot: 'N', s0: sA1, s1: 1 },
  ]
  const nWhole = whole(['N'])

  const atriumGlass = wall(atriumSeg, OUTER_D, ATRIUM_BOTTOM, ATRIUM_TOP)
  const louverWall = wall(flankSegs, OUTER_D, ATRIUM_BOTTOM, ATRIUM_TOP)
  // recessed dark glazed ground-floor entrances along the entire Central Stand street front
  const nGroundGlass = wall(nWhole, N_GROUND_D, FLOOR_Y, ATRIUM_BOTTOM)
  // ground-floor overhang soffit
  const nSoffit = band([
    { paths: segPaths(shape, nWhole, N_GROUND_D), y: ATRIUM_BOTTOM },
    { paths: segPaths(shape, nWhole, OUTER_D), y: ATRIUM_BOTTOM },
  ])

  return { atriumGlass, louverWall, nGroundGlass, nSoffit }
}

function addStreetMullions(darkMetal: Matrix4[]) {
  // curtain-wall mullions on the central atrium
  const zOut = -(shape.b + shape.r0 + OUTER_D)
  const halfAtriumX = ATRIUM_WIDTH / 2
  const atriumCols = 16
  for (let i = 0; i <= atriumCols; i++) {
    const x = -halfAtriumX + (ATRIUM_WIDTH * i) / atriumCols
    darkMetal.push(boxMatrix(x, (ATRIUM_BOTTOM + ATRIUM_TOP) / 2, zOut - 0.05, 0, 0.1, ATRIUM_TOP - ATRIUM_BOTTOM, 0.14))
  }
  const atriumRows = 6
  for (let r = 0; r <= atriumRows; r++) {
    const y = ATRIUM_BOTTOM + ((ATRIUM_TOP - ATRIUM_BOTTOM) * r) / atriumRows
    darkMetal.push(boxMatrix(0, y, zOut - 0.05, 0, ATRIUM_WIDTH, 0.1, 0.14))
  }
  // ground-floor entrance mullions along N
  const zGround = -(shape.b + shape.r0 + N_GROUND_D)
  const nGroundCols = Math.round(slotLength(shape, 'N', OUTER_D) / 2.4)
  for (let i = 0; i <= nGroundCols; i++) {
    const x = -shape.a + (2 * shape.a * i) / nGroundCols
    darkMetal.push(boxMatrix(x, (FLOOR_Y + ATRIUM_BOTTOM) / 2, zGround - 0.04, 0, 0.12, ATRIUM_BOTTOM - FLOOR_Y, 0.14))
  }
}

/** bright yellow vertical columns, soffit beam, and crown truss along the N street facade */
function addStreetSteel(yellowTubes: Matrix4[]) {
  const zOut = -(shape.b + shape.r0 + OUTER_D)
  const nCols = 16
  for (let i = 0; i <= nCols; i++) {
    const x = -shape.a + (2 * shape.a * i) / nCols
    // exposed yellow columns at ground floor and rising behind/framing the louvers & atrium
    beam(yellowTubes, new Vector3(x, FLOOR_Y, zOut + 0.18), new Vector3(x, EAVE_Y, zOut + 0.18), 0.34)
    // short yellow crown posts above the louvers/atrium up to the curved eave
    beam(yellowTubes, new Vector3(x, ATRIUM_TOP, zOut - 0.02), new Vector3(x, EAVE_Y, zOut - 0.02), 0.2)
  }
  // yellow horizontal beams at soffit (y = 4.55) and crown (y = 19.65, EAVE_Y)
  for (const y of [ATRIUM_BOTTOM - 0.05, ATRIUM_TOP + 0.05, EAVE_Y]) {
    beam(yellowTubes, new Vector3(-shape.a, y, zOut - 0.02), new Vector3(shape.a, y, zOut - 0.02), 0.3)
  }
  // yellow crown truss verticals every ~2.5 m along top of N facade
  const crownPosts = 40
  for (let i = 1; i < crownPosts; i++) {
    const x = -shape.a + (2 * shape.a * i) / crownPosts
    beam(yellowTubes, new Vector3(x, ATRIUM_TOP + 0.05, zOut - 0.02), new Vector3(x, EAVE_Y, zOut - 0.02), 0.11)
  }
}

export function buildExterior() {
  const yellowTubes: Matrix4[] = []
  const darkMetal: Matrix4[] = []
  const shell = buildConcreteShell()
  addExoskeleton(yellowTubes, darkMetal)
  const street = buildStreetGlazing()
  addStreetMullions(darkMetal)
  addStreetSteel(yellowTubes)
  return { ...shell, ...street, yellowTubes, darkMetal }
}

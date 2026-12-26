import { BufferGeometry, Float32BufferAttribute, Matrix4, PlaneGeometry, Vector3 } from 'three'
import { SLAVIA_ARC, SLAVIA_END, SLAVIA_REAR } from '../demo/aleksandarShalamanov'
import { pathPoint } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { boxMatrix } from './band'
import { type MatrixBag, backD, endOpening, frontD, shape, terrace, walkY } from './slaviaBowlKit'

const PASSAGE_H = 4.6
const PORTAL_D = 3.3
const TOWER_W = 6.6
const TOWER_D = 2.9
const COL_W = 0.65
const COL_D = 0.85
const AIR_GAP = 1.55
const BOX_H = 7.2
const UPPER_H = 4.4
const STRIP_H = 0.62
const LOWER_H = BOX_H - UPPER_H - STRIP_H
const CLOCK_W = 4.45
const CLOCK_H = 3.85
const SCORE_W = 1.24
const SCORE_H = 1.72

function faceCard(x: number, y: number, z: number, w: number, h: number) {
  const g = new PlaneGeometry(w, h)
  // face -x towards the pitch centre (u=0 at north -z / viewer left, u=1 at south +z / viewer right)
  g.rotateY(-Math.PI / 2)
  g.translate(x, y, z)
  return g
}

function quad(out: number[], a: number[], b: number[], c: number[], d: number[]) {
  out.push(...a, ...b, ...c, ...a, ...c, ...d)
}

function makeGeo(pos: number[]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  const uv: number[] = []
  for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] * 0.25, pos[i + 1] * 0.25)
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

/** sloped concrete wing wall with outward-facing normals on every face */
function wingWallGeometry(x0: number, x1: number, z: number, thick: number, yFront: number, yBack: number) {
  const xa = Math.min(x0, x1)
  const xb = Math.max(x0, x1)
  const ya = x0 < x1 ? yFront : yBack
  const yb = x0 < x1 ? yBack : yFront
  const half = thick / 2
  const z0 = z - half
  const z1 = z + half
  const base = -0.05
  const v = [
    [xa, base, z0], [xb, base, z0], [xb, yb, z0], [xa, ya, z0],
    [xa, base, z1], [xb, base, z1], [xb, yb, z1], [xa, ya, z1],
  ]
  const pos: number[] = []
  quad(pos, v[0], v[3], v[2], v[1]) // north (-z)
  quad(pos, v[4], v[5], v[6], v[7]) // south (+z)
  quad(pos, v[3], v[7], v[6], v[2]) // top (+y)
  quad(pos, v[0], v[4], v[7], v[3]) // west (-x)
  quad(pos, v[1], v[2], v[6], v[5]) // east (+x)
  return makeGeo(pos)
}

/** closes the triangular gap between a straight wing wall outer face and the curved terrace edge */
function gapWedgeGeometry(slot: SlotId, s: number, wallOuterZ: number, yFront: number, yBack: number, sign: number) {
  const steps = 6
  const pos: number[] = []
  const dOuter = backD + SLAVIA_REAR.walkWidth
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps
    const t1 = (i + 1) / steps
    const d0 = frontD + (dOuter - frontD) * t0
    const d1 = frontD + (dOuter - frontD) * t1
    const p0 = pathPoint(shape, slot, s, d0)
    const p1 = pathPoint(shape, slot, s, d1)
    if (Math.abs(p0.z) <= Math.abs(wallOuterZ) && Math.abs(p1.z) <= Math.abs(wallOuterZ)) continue
    const y0 = d0 >= backD ? walkY : yFront + (yBack - yFront) * ((d0 - frontD) / (backD - frontD))
    const y1 = d1 >= backD ? walkY : yFront + (yBack - yFront) * ((d1 - frontD) / (backD - frontD))
    const a = [p0.x, y0, wallOuterZ]
    const b = [p1.x, y1, wallOuterZ]
    const c = [p1.x, y1, p1.z]
    const d = [p0.x, y0, p0.z]
    // top slope face
    if ((p1.z - wallOuterZ) * sign > 0) quad(pos, a, b, c, d)
    else quad(pos, a, d, c, b)
    // vertical side face down to ground along the curved edge
    const b0 = [p0.x, -0.05, p0.z]
    const b1 = [p1.x, -0.05, p1.z]
    quad(pos, b0, b1, c, d)
    if (i === steps - 1) {
      quad(pos, [p1.x, -0.05, wallOuterZ], b1, c, b)
    }
  }
  return pos.length ? makeGeo(pos) : null
}

export function buildEndPassagesAndTower(bag: MatrixBag) {
  const wingGeoms: BufferGeometry[] = []
  const east = endOpening('east')
  const west = endOpening('west')
  const yFront = terrace.h0 + 0.18
  const yBack = walkY + 0.08

  // axial wing walls + triangular gap closure wedges at both ends
  for (const end of [east, west]) {
    const isEast = end === east
    const xInner = end.frontX - end.sign * 0.25
    const xOuter = end.backX + end.sign * (isEast ? 0.1 : 0.4)
    const wallT = 0.5
    for (const s of [-1, 1]) {
      const wallZ = s * (end.half + wallT / 2)
      wingGeoms.push(wingWallGeometry(xInner, xOuter, wallZ, wallT, yFront, yBack))

      // dark coping rail along the sloped top of the wing wall
      const len = Math.hypot(xOuter - xInner, yBack - yFront)
      const angle = Math.atan2(yBack - yFront, xOuter - xInner)
      const rail = new Matrix4()
        .makeRotationZ(angle)
        .scale(new Vector3(len, 0.09, wallT + 0.06))
        .setPosition((xInner + xOuter) / 2, (yFront + yBack) / 2 + 0.045, wallZ)
      bag.darkSteel.push(rail)

      // close any triangular gap between the wing wall outer side and the curved terrace edge
      const slot: SlotId = isEast ? (s < 0 ? 'NE' : 'SE') : (s < 0 ? 'NW' : 'SW')
      const frac = isEast
        ? (s < 0 ? SLAVIA_ARC.eastNorthEnd : SLAVIA_ARC.eastSouthStart)
        : (s < 0 ? SLAVIA_ARC.westNorthStart : SLAVIA_ARC.westSouthEnd)
      const wedge = gapWedgeGeometry(slot, frac, s * (end.half + wallT), yFront, walkY, end.sign)
      if (wedge) wingGeoms.push(wedge)
    }
    const floorLen = Math.abs(xOuter - xInner) + (isEast ? PORTAL_D + 1.2 : 1.4)
    bag.concrete.push(boxMatrix((xInner + xOuter) / 2 + (isEast ? 1.6 : 0), 0.015, 0, 0, floorLen, 0.05, end.half * 2 + 0.1))
  }

  // east (Г) white concrete portal bridge a hair above walkY (~7.71), clear open rectangular passage underneath
  const portalX = east.backX + PORTAL_D / 2 + 0.15
  const northEdgeZ = -(east.half + 2.6)
  const southEdgeZ = east.half + 3.6
  const portalSpan = southEdgeZ - northEdgeZ
  const portalCenterZ = (northEdgeZ + southEdgeZ) / 2
  bag.white.push(boxMatrix(portalX, PASSAGE_H / 2, -(east.half + 1.3), 0, PORTAL_D, PASSAGE_H, 2.6))
  bag.white.push(boxMatrix(portalX, PASSAGE_H / 2, east.half + 1.8, 0, PORTAL_D, PASSAGE_H, 3.6))
  const lintelH = walkY + 0.02 - PASSAGE_H
  bag.white.push(boxMatrix(portalX, PASSAGE_H + lintelH / 2, portalCenterZ, 0, PORTAL_D, lintelH, portalSpan))
  // thin dark drip lip facing the pitch along the bottom edge of the portal lintel
  bag.darkSteel.push(boxMatrix(portalX - PORTAL_D / 2 - 0.02, PASSAGE_H + 0.05, 0, 0, 0.06, 0.1, east.half * 2 + 0.2))

  // elevated white scoreboard housing between two tall dark steel columns, leaving an open air gap above walkY
  const towerZ = SLAVIA_END.towerZ
  const boxX = portalX - 0.18
  const faceX = boxX - TOWER_D / 2
  const boxY0 = walkY + AIR_GAP
  const boxY1 = boxY0 + BOX_H

  // two tall dark charcoal steel pillars rising continuously from walkY to ~0.9 m above the housing roof
  const colY0 = walkY - 0.04
  const colY1 = boxY1 + 0.9
  const colX = faceX + COL_D / 2 - 0.08
  for (const s of [-1, 1]) {
    bag.darkSteel.push(boxMatrix(colX, (colY0 + colY1) / 2, towerZ + s * (TOWER_W / 2 + COL_W / 2 - 0.12), 0, COL_D, colY1 - colY0, COL_W))
  }

  // stepped bottom lip locking the housing cleanly into the dark columns (scoreboard-sportal.jpg)
  const notchH = 0.34
  bag.white.push(boxMatrix(boxX, boxY0 + notchH / 2, towerZ, 0, TOWER_D - 0.08, notchH, TOWER_W - 0.42))
  for (const s of [-1, 1]) {
    bag.white.push(boxMatrix(boxX + 0.18, boxY0 + notchH + 0.18, towerZ + s * (TOWER_W / 2 - 0.12), 0, TOWER_D - 0.42, 0.36, 0.24))
  }

  // lower white concrete panel (plain, no ads) containing left/right 5x7 lamp matrices + centre operator window
  const lowerY0 = boxY0 + notchH
  const lowerY1 = boxY0 + LOWER_H
  bag.white.push(boxMatrix(boxX, (lowerY0 + lowerY1) / 2, towerZ, 0, TOWER_D, lowerY1 - lowerY0, TOWER_W))

  // middle dark recessed team-name strip (СЛАВИЯ | ГОСТИ)
  const stripY0 = lowerY1
  const stripY1 = stripY0 + STRIP_H
  bag.white.push(boxMatrix(boxX + 0.1, (stripY0 + stripY1) / 2, towerZ, 0, TOWER_D - 0.2, STRIP_H, TOWER_W))
  bag.darkSteel.push(boxMatrix(faceX + 0.12, (stripY0 + stripY1) / 2, towerZ, 0, 0.16, STRIP_H + 0.04, TOWER_W - 0.02))

  // upper white concrete clock housing with recessed square dark clock panel
  const upperY0 = stripY1
  const upperY1 = boxY1
  const upperMidY = (upperY0 + upperY1) / 2
  const clockMidY = upperY0 + 0.2 + CLOCK_H / 2
  bag.white.push(boxMatrix(boxX + 0.22, upperMidY, towerZ, 0, TOWER_D - 0.44, UPPER_H, TOWER_W))
  const sideFrameW = (TOWER_W - CLOCK_W) / 2
  for (const s of [-1, 1]) {
    bag.white.push(boxMatrix(faceX + 0.22, upperMidY, towerZ + s * (TOWER_W / 2 - sideFrameW / 2), 0, 0.44, UPPER_H, sideFrameW))
  }
  const topFrameH = upperY1 - (clockMidY + CLOCK_H / 2)
  const botFrameH = (clockMidY - CLOCK_H / 2) - upperY0
  bag.white.push(boxMatrix(faceX + 0.22, upperY1 - topFrameH / 2, towerZ, 0, 0.44, topFrameH, TOWER_W))
  bag.white.push(boxMatrix(faceX + 0.22, upperY0 + botFrameH / 2, towerZ, 0, 0.44, botFrameH, TOWER_W))

  // dark backing inside recessed clock opening
  bag.darkSteel.push(boxMatrix(faceX + 0.26, clockMidY, towerZ, 0, 0.12, CLOCK_H + 0.08, CLOCK_W + 0.08))

  // roof trim & 3 small dark cylindrical roof fixtures between the pillar tips
  bag.darkSteel.push(boxMatrix(boxX, boxY1 + 0.04, towerZ, 0, TOWER_D + 0.08, 0.08, TOWER_W + 0.08))
  for (const dz of [-1.55, 0.1, 1.5]) {
    bag.darkSteel.push(boxMatrix(faceX + 0.55, boxY1 + 0.24, towerZ + dz, 0, 0.34, 0.36, 0.38))
  }

  // security camera bracket protruding from the north (-z) dark steel pillar
  const camZ = towerZ - (TOWER_W / 2 + COL_W)
  bag.darkSteel.push(boxMatrix(colX, boxY0 + 3.25, camZ - 0.36, 0, 0.06, 0.06, 0.78))
  bag.darkSteel.push(boxMatrix(colX, boxY0 + 3.12, camZ - 0.72, 0, 0.16, 0.22, 0.18))

  // left & right recessed score matrix frames + middle operator window (flush below team strip)
  const scoreMidY = (lowerY0 + lowerY1) / 2 + 0.04
  const scoreZOff = 1.85
  for (const s of [-1, 1]) {
    bag.darkSteel.push(boxMatrix(faceX + 0.02, scoreMidY, towerZ + s * scoreZOff, 0, 0.12, SCORE_H + 0.12, SCORE_W + 0.12))
  }
  const winW = 1.58
  const winH = 0.64
  const winMidY = stripY0 - winH / 2 - 0.04
  bag.darkSteel.push(boxMatrix(faceX + 0.03, winMidY, towerZ, 0, 0.14, winH + 0.08, winW + 0.08))
  // thin muted vertical centre bar and angled top flap lip on operator window
  bag.plate.push(boxMatrix(faceX - 0.04, winMidY, towerZ, 0, 0.04, winH, 0.04))
  const flap = new Matrix4().makeRotationZ(-0.35).scale(new Vector3(0.28, 0.04, winW + 0.08)).setPosition(faceX - 0.12, winMidY + winH / 2 + 0.03, towerZ)
  bag.darkSteel.push(flap)

  const clockGeo = faceCard(faceX + 0.18, clockMidY, towerZ, CLOCK_W, CLOCK_H)
  const stripGeo = faceCard(faceX + 0.02, (stripY0 + stripY1) / 2, towerZ, TOWER_W - 0.04, STRIP_H)
  const homeScoreGeo = faceCard(faceX - 0.05, scoreMidY, towerZ - scoreZOff, SCORE_W, SCORE_H)
  const awayScoreGeo = faceCard(faceX - 0.05, scoreMidY, towerZ + scoreZOff, SCORE_W, SCORE_H)

  return { wingGeoms, clockGeo, stripGeo, homeScoreGeo, awayScoreGeo }
}

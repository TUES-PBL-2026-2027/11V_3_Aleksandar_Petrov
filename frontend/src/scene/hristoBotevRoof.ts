import { Matrix4, Vector3 } from 'three'
import { SLOTS, pathPoint, slotLength, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import { standLit } from './architecture'
import { band, segPaths, whole } from './band'
import { ringGeometry } from './extrude'
import { LIP_DROP, OUTER_D, bayCount, beam } from './hristoBotevShared'
import { FASCIA_DROP, RIBBON, VIDEO, deckTop, deckUnderside, parapetTop, rear, videoCorners } from './layout'

const { roof, shape } = stadium
const { inner, outer, hInner, hOuter } = roof
const span = outer - inner

const POST_D = 20.4
const LIP_OUT = 0.85
const LIP_STEPS = 5

const WALK_T = 0.22
const WALK_Y = -1.95
const WALK_W = 0.85
const WALK_RAIL = 1.05
const LAMP_T = 0.08

interface Batches {
  yellowTubes: Matrix4[]
  darkSteel: Matrix4[]
  housings: Matrix4[]
  lamps: Matrix4[]
}

/** point on a slot's truss grid: bay index along the slot, t from the oculus (0) to the eave (1), height offset */
type TrussPoint = (bay: number, t: number, lift: number) => Vector3

// curved lower chord profile under the deck
const lowerLift = (t: number) => -0.72 - 1.95 * Math.sin(Math.PI * Math.pow(t, 0.78))

function buildRoofSkin() {
  const all = whole(SLOTS)
  const at = (d: number) => segPaths(shape, all, d)

  // dark slate standing-seam roof top with smooth curved outer lip dropping over the perimeter edge
  const lipRows = Array.from({ length: LIP_STEPS + 1 }, (_, k) => {
    const a = (k / LIP_STEPS) * (Math.PI / 2)
    const d = outer + LIP_OUT * Math.sin(a)
    const y = hOuter - LIP_DROP * (1 - Math.cos(a))
    return { paths: at(d), y }
  })
  const deck = band([{ paths: at(inner), y: deckTop(inner) }, ...lipRows])

  // light silver-grey ribbed underside closing cleanly back to the outer lip
  const underside = standLit(band([
    { paths: at(outer + LIP_OUT), y: hOuter - LIP_DROP },
    { paths: at(OUTER_D), y: hOuter - LIP_DROP },
    { paths: at(OUTER_D), y: deckUnderside(OUTER_D) },
    { paths: at(inner), y: deckUnderside(inner) },
  ]))

  // bright yellow inner fascia ring around the oculus
  const fascia = ringGeometry(shape, [
    [inner + 0.35, hInner + 0.14],
    [inner - 0.14, hInner + 0.14],
    [inner - 0.14, hInner - FASCIA_DROP],
    [inner + 0.35, hInner - FASCIA_DROP],
  ], true)

  return { deck, underside, fascia }
}

/** upper and curved lower chords with their zig-zag web struts */
function chords(pt: TrussPoint, i: number, tubes: Matrix4[]) {
  beam(tubes, pt(i, 0, -0.46), pt(i, 1, -0.46), 0.24)
  const segs = 8
  for (let k = 0; k < segs; k++) {
    const t0 = k / segs
    const t1 = (k + 1) / segs
    const u0 = pt(i, t0, -0.46)
    const u1 = pt(i, t1, -0.46)
    const l0 = pt(i, t0, lowerLift(t0))
    const l1 = pt(i, t1, lowerLift(t1))
    beam(tubes, l0, l1, 0.22)
    beam(tubes, l0, u0, 0.12)
    beam(tubes, k % 2 === 0 ? l0 : u0, k % 2 === 0 ? u1 : l1, 0.13)
  }
}

/** rear steel column, forward V-brace and the eave tie */
function supports(pt: TrussPoint, i: number, slot: SlotId, tubes: Matrix4[]) {
  // rear steel column landing on the rear concourse parapet + forward V-brace
  const rootT = (POST_D - inner) / span
  const foot = pt(i, rootT, 0)
  foot.y = slot === 'N' ? 11.4 : tierTop(rear)
  const colTop = pt(i, rootT, -0.46)
  beam(tubes, foot, colTop, 0.34)
  const braceStart = pt(i, rootT, 0)
  braceStart.y = parapetTop + 0.2
  beam(tubes, braceStart, pt(i, 0.62, lowerLift(0.62)), 0.22)
  // outer eave tie connecting truss tail down to exterior exoskeleton ring
  const eaveLow = pt(i, (OUTER_D - inner) / span, 0)
  eaveLow.y = hOuter - LIP_DROP - 0.1
  beam(tubes, eaveLow, pt(i, 1, -0.46), 0.22)
}

function purlins(pt: TrussPoint, i: number, tubes: Matrix4[]) {
  // longitudinal purlins between adjacent trusses
  for (let j = 0; j <= 5; j++) {
    const t = j / 5
    beam(tubes, pt(i, t, -0.45), pt(i + 1, t, -0.45), 0.15)
  }
  // inner-ring lower chord tie
  beam(tubes, pt(i, 0.04, lowerLift(0.04)), pt(i + 1, 0.04, lowerLift(0.04)), 0.18)

  // crossed roof bracing on every second bay
  if (i % 2 === 1) {
    for (let j = 1; j <= 3; j++) {
      const t0 = j / 5
      const t1 = (j + 1) / 5
      beam(tubes, pt(i, t0, -0.45), pt(i + 1, t1, -0.45), 0.09)
      beam(tubes, pt(i + 1, t0, -0.45), pt(i, t1, -0.45), 0.09)
    }
  }
}

/** maintenance catwalk */
function catwalk(pt: TrussPoint, i: number, steel: Matrix4[]) {
  const side = WALK_W / 2 / span
  beam(steel, pt(i, WALK_T, WALK_Y), pt(i + 1, WALK_T, WALK_Y), WALK_W, 0.05)
  for (const lateral of [-side, side]) {
    const t = WALK_T + lateral
    beam(steel, pt(i, t, WALK_Y + WALK_RAIL), pt(i + 1, t, WALK_Y + WALK_RAIL), 0.05)
    beam(steel, pt(i, t, WALK_Y + WALK_RAIL / 2), pt(i + 1, t, WALK_Y + WALK_RAIL / 2), 0.04)
    beam(steel, pt(i, t, WALK_Y), pt(i, t, WALK_Y + WALK_RAIL), 0.05)
    beam(steel, pt(i, t, -0.46), pt(i, t, WALK_Y), 0.05)
  }
}

/** PA speaker clusters every second bay and a linear LED floodlight bank along the inner truss ring */
function fixtures(pt: TrussPoint, i: number, slot: SlotId, bays: number, batches: Batches) {
  const { darkSteel, housings, lamps } = batches
  const { nx: sx, nz: sz } = pathPoint(shape, slot, (i + 0.5) / bays, inner)
  if (i % 2 === 1) {
    const speaker = new Matrix4()
      .makeRotationY(Math.atan2(-sx, -sz))
      .multiply(new Matrix4().makeRotationX(0.48))
      .setPosition(pt(i + 0.5, 0.45, -2.55))
      .scale(new Vector3(0.55, 0.78, 0.6))
    housings.push(speaker)
    beam(darkSteel, pt(i + 0.5, 0.45, -0.46), pt(i + 0.5, 0.45, -2.2), 0.05)
  }

  const fixture = new Matrix4()
    .makeRotationY(Math.atan2(-sx, -sz))
    .multiply(new Matrix4().makeRotationX(0.54))
    .setPosition(pt(i + 0.5, LAMP_T, -0.68))
  const bayInnerW = slotLength(shape, slot, inner) / bays
  const columns = Math.max(2, Math.floor((bayInnerW * 0.72) / 0.76))
  housings.push(fixture.clone().scale(new Vector3(columns * 0.76, 1.05, 0.56)))
  for (let col = 0; col < columns; col++) {
    for (const y of [-0.22, 0.22]) {
      const x = (col - (columns - 1) / 2) * 0.76
      lamps.push(
        fixture
          .clone()
          .multiply(new Matrix4().makeTranslation(x, y, 0.31))
          .scale(new Vector3(0.64, 0.36, 0.08)),
      )
    }
  }
}

function slotTrusses(slot: SlotId, batches: Batches) {
  const bays = bayCount(slot)
  const pt: TrussPoint = (bay, t, lift) => {
    const { x, z } = pathPoint(shape, slot, bay / bays, inner + span * t)
    return new Vector3(x, hInner + (hOuter - hInner) * t + lift, z)
  }
  for (let i = 0; i < bays; i++) {
    chords(pt, i, batches.yellowTubes)
    supports(pt, i, slot, batches.yellowTubes)
    purlins(pt, i, batches.yellowTubes)
    catwalk(pt, i, batches.darkSteel)
    fixtures(pt, i, slot, bays, batches)
  }
}

/** yellow tubular truss mounting frame behind a corner video board (clear of the screen face) */
function videoFrame(slot: SlotId, tubes: Matrix4[]) {
  const p = pathPoint(shape, slot, 0.5, RIBBON.d - 0.3)
  const hw = VIDEO.width / 2 + 0.25
  const yBot = RIBBON.top - VIDEO.height - 0.25
  const yTop = RIBBON.top + 0.2
  const vFront = 0.42
  const vBack = 2.25
  const local = (u: number, y: number, v: number) =>
    new Vector3(p.x - u * p.nz + v * p.nx, y, p.z + u * p.nx + v * p.nz)
  const cols = [-hw, -hw / 3, hw / 3, hw]
  const levels = [yBot, yBot + (yTop - yBot) / 3, yBot + ((yTop - yBot) * 2) / 3, yTop]

  for (const u of cols) {
    const roofFront = deckUnderside(RIBBON.d - 0.3 + vFront) - 0.45
    const roofBack = deckUnderside(RIBBON.d - 0.3 + vBack) - 0.45
    beam(tubes, local(u, yBot, vFront), local(u, roofFront, vFront), 0.16)
    beam(tubes, local(u, yBot, vBack), local(u, roofBack, vBack), 0.16)
    for (const y of levels) {
      beam(tubes, local(u, y, vFront), local(u, y, vBack), 0.13)
    }
    // diagonal bracing in depth
    beam(tubes, local(u, yBot, vFront), local(u, yTop, vBack), 0.11)
    beam(tubes, local(u, yTop, vFront), local(u, yBot, vBack), 0.11)
  }
  for (const y of levels) {
    beam(tubes, local(-hw, y, vFront), local(hw, y, vFront), 0.15)
    beam(tubes, local(-hw, y, vBack), local(hw, y, vBack), 0.15)
  }
  // rear cross bracing and diagonal hangers back to roof trusses
  for (let k = 0; k < cols.length - 1; k++) {
    beam(tubes, local(cols[k], yBot, vBack), local(cols[k + 1], yTop, vBack), 0.11)
    beam(tubes, local(cols[k + 1], yBot, vBack), local(cols[k], yTop, vBack), 0.11)
  }
  for (const u of [-hw, hw]) {
    const anchorY = deckUnderside(RIBBON.d - 0.3 + 5.6) - 0.46
    beam(tubes, local(u, yTop, vBack), local(u, anchorY, 5.6), 0.14)
    beam(tubes, local(u, yBot, vBack), local(u, anchorY, 5.6), 0.12)
  }
}

export function buildRoofAndTrusses() {
  const skin = buildRoofSkin()
  const batches: Batches = { yellowTubes: [], darkSteel: [], housings: [], lamps: [] }
  for (const slot of SLOTS) slotTrusses(slot, batches)
  for (const slot of videoCorners) videoFrame(slot, batches.yellowTubes)
  return { ...skin, ...batches }
}

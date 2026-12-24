import { CURVES, TIERS } from '../demo/dunav'
import { tierBack, tierFront, tierTop } from '../stadium/geometry'
import { block, C, FLOOR, type MainPiles, ringAt, v, WALK_Y } from './dunavMainKit'
import { barredGate } from './dunavMainTunnel'

/** seals one curved opening's concrete cheek wall along a radial edge (slot, s) */
function curvedCheekWall(
  { wall }: MainPiles,
  slot: 'SW' | 'NW' | 'NE' | 'SE',
  s: number,
  inwardSign: 1 | -1,
  dFront: number,
  dBack: number,
  yFront: number,
  yBack: number,
  thick = 0.34,
) {
  const ds = (thick / 54) * inwardSign
  const dOut = dBack + 3.2
  const [pF0, pB0, pO0] = [ringAt(slot, s, dFront, FLOOR), ringAt(slot, s, dBack, FLOOR), ringAt(slot, s, dOut, FLOOR)]
  const [pF1, pB1, pO1] = [ringAt(slot, s, dFront, yFront), ringAt(slot, s, dBack, yBack), ringAt(slot, s, dOut, yBack)]
  const [qF0, qB0, qO0] = [ringAt(slot, s + ds, dFront, FLOOR), ringAt(slot, s + ds, dBack, FLOOR), ringAt(slot, s + ds, dOut, FLOOR)]
  const [qF1, qB1, qO1] = [ringAt(slot, s + ds, dFront, yFront), ringAt(slot, s + ds, dBack, yBack), ringAt(slot, s + ds, dOut, yBack)]

  wall.quad(pF0, pB0, pB1, pF1, C.concrete)
  wall.quad(pB0, pO0, pO1, pB1, C.concrete)
  wall.quad(qB0, qF0, qF1, qB1, C.concreteLight)
  wall.quad(qO0, qB0, qB1, qO1, C.concreteLight)
  wall.quad(pF1, pB1, qB1, qF1, C.concreteLight)
  wall.quad(pB1, pO1, qO1, qB1, C.concreteLight)
  wall.quad(pF0, qF0, qF1, pF1, C.concrete)
  wall.quad(qO0, pO0, pO1, qO1, C.concrete)
}

/** south opening (SW 85° to NW 4.9°): steps + ramp, white middle divider rail, low side walls, blue gate */
function buildSouthOpening(piles: MainPiles) {
  const { wall, solid } = piles
  const [dF, dB] = [tierFront(TIERS.bare), tierBack(TIERS.bare)]
  const dWalk = dB + 3.4
  const yTop = tierTop(TIERS.bare)
  const sSW = CURVES.SW[CURVES.SW.length - 1] / 90
  const sNW = CURVES.NW[0] / 90

  curvedCheekWall(piles, 'SW', sSW, 1, dF, dB, TIERS.bare.h0 + 0.15, yTop + 0.45)
  curvedCheekWall(piles, 'NW', sNW, -1, dF, dB, TIERS.bare.h0 + 0.15, yTop + 0.45)

  const [pF_S, pF_N] = [ringAt('SW', sSW, dF, FLOOR), ringAt('NW', sNW, dF, FLOOR)]
  const [pB_S, pB_N] = [ringAt('SW', sSW, dB, WALK_Y), ringAt('NW', sNW, dB, WALK_Y)]
  const [pW_S, pW_N] = [ringAt('SW', sSW, dWalk, WALK_Y), ringAt('NW', sNW, dWalk, WALK_Y)]
  wall.quad(pF_S, pF_N, pB_N, pB_S, C.concreteOld)
  wall.quad(pB_S, pB_N, pW_N, pW_S, C.concreteOld)
  wall.quad(v(pW_S.x, FLOOR, pW_S.z), v(pW_N.x, FLOOR, pW_N.z), pW_N, pW_S, C.concreteDark)

  // old concrete steps on the +z half beside the ramp
  const steps = 22
  for (let k = 0; k < steps; k++) {
    const [t0, t1] = [k / steps, (k + 1) / steps]
    const [dA, dNext] = [dF + (dB - dF) * t0, dF + (dB - dF) * t1]
    const [yA, yNext] = [FLOOR + (WALK_Y - FLOOR) * t0, FLOOR + (WALK_Y - FLOOR) * t1]
    const [mA, mNext] = [ringAt('NW', 0, dA, yNext), ringAt('NW', 0, dNext, yNext)]
    const [eA, eNext] = [ringAt('SW', sSW, dA, yNext), ringAt('SW', sSW, dNext, yNext)]
    wall.quad(v(mA.x, yA, 0.16), v(eA.x, yA, eA.z), v(eA.x, yNext, eA.z), v(mA.x, yNext, 0.16), C.concreteDark)
    wall.quad(v(mA.x, yNext, 0.16), v(eA.x, yNext, eA.z), v(eNext.x, yNext, eNext.z), v(mNext.x, yNext, 0.16), C.concrete)
  }

  // white middle divider kerb and white handrail down z = 0
  const [mF, mB] = [ringAt('NW', 0, dF, FLOOR), ringAt('NW', 0, dB, WALK_Y)]
  const [k0, k1] = [-0.14, 0.14]
  solid.quad(v(mF.x, FLOOR, k0), v(mB.x, WALK_Y, k0), v(mB.x, WALK_Y + 0.3, k0), v(mF.x, FLOOR + 0.3, k0), C.white)
  solid.quad(v(mB.x, WALK_Y, k1), v(mF.x, FLOOR, k1), v(mF.x, FLOOR + 0.3, k1), v(mB.x, WALK_Y + 0.3, k1), C.white)
  solid.quad(v(mF.x, FLOOR + 0.3, k0), v(mB.x, WALK_Y + 0.3, k0), v(mB.x, WALK_Y + 0.3, k1), v(mF.x, FLOOR + 0.3, k1), C.white)
  solid.beam(v(mF.x, FLOOR + 1.1, 0), v(mB.x, WALK_Y + 1.1, 0), 0.055, 0.055, C.white)
  solid.beam(v(mF.x, FLOOR + 0.68, 0), v(mB.x, WALK_Y + 0.68, 0), 0.035, 0.035, C.white)
  for (let k = 0; k <= 6; k++) {
    const t = k / 6
    const [rx, ry] = [mF.x + (mB.x - mF.x) * t, FLOOR + (WALK_Y - FLOOR) * t]
    block(solid, rx - 0.025, rx + 0.025, ry + 0.22, ry + 1.1, -0.025, 0.025, C.white)
  }

  const [gS, gN] = [ringAt('SW', sSW + 0.34 / 54, dF, FLOOR), ringAt('NW', sNW - 0.34 / 54, dF, FLOOR)]
  barredGate(piles, [gS.x, gS.z], [gN.x, gN.z])
}

/** north opening (NE 86.6° to SE 5.3°): plain sloping concrete floor, low side walls, blue barred gate */
function buildNorthOpening(piles: MainPiles) {
  const { wall } = piles
  const [dF, dB] = [tierFront(TIERS.ring), tierBack(TIERS.ring)]
  const dWalk = dB + 3.4
  const sNE = CURVES.NE[CURVES.NE.length - 1] / 90
  const sSE = CURVES.SE[0] / 90

  curvedCheekWall(piles, 'NE', sNE, 1, dF, dB, TIERS.ring.h0 + 0.15, WALK_Y + 0.45)
  curvedCheekWall(piles, 'SE', sSE, -1, dF, dB, TIERS.ring.h0 + 0.15, WALK_Y + 0.45)

  const [pF_W, pF_E] = [ringAt('NE', sNE, dF, FLOOR), ringAt('SE', sSE, dF, FLOOR)]
  const [pB_W, pB_E] = [ringAt('NE', sNE, dB, WALK_Y), ringAt('SE', sSE, dB, WALK_Y)]
  const [pW_W, pW_E] = [ringAt('NE', sNE, dWalk, WALK_Y), ringAt('SE', sSE, dWalk, WALK_Y)]
  wall.quad(pF_W, pF_E, pB_E, pB_W, C.concreteOld)
  wall.quad(pB_W, pB_E, pW_E, pW_W, C.concreteOld)
  wall.quad(v(pW_W.x, FLOOR, pW_W.z), v(pW_E.x, FLOOR, pW_E.z), pW_E, pW_W, C.concreteDark)

  const [gW, gE] = [ringAt('NE', sNE + 0.34 / 54, dF, FLOOR), ringAt('SE', sSE - 0.34 / 54, dF, FLOOR)]
  barredGate(piles, [gW.x, gW.z], [gE.x, gE.z])
}

export function buildAxisOpenings(piles: MainPiles) {
  buildSouthOpening(piles)
  buildNorthOpening(piles)
}

import { Matrix4, Vector3 } from 'three'
import { BOARD, MASTS } from '../demo/dunav'
import { beamMatrix, boxMatrix } from './band'
import { block, C, type MainPiles, v, WALK_Y } from './dunavMainKit'

const RACK = { cols: 6, rows: 5, dx: 0.78, dy: 0.74, tilt: 0.36 }

/** builds the 4 floodlight masts (including NE concrete plinth + blue wire cage in B-6) and the south scoreboard */
export function buildMastsAndBoard({ wall, solid, cage, board }: MainPiles) {
  const poles: Matrix4[] = []
  const mastSteel: Matrix4[] = []
  const housings: Matrix4[] = []
  const lamps: Matrix4[] = []

  MASTS.feet.forEach(([x, z], idx) => {
    const isNE = idx === 1 // (72.7, -55.6) inside block B-6
    const rotY = Math.atan2(-x, -z)
    const base = new Matrix4().makeRotationY(rotY).setPosition(x, 0, z)
    const at = (px: number, py: number, pz: number) => new Vector3(px, py, pz).applyMatrix4(base)
    const box = (...m: Parameters<typeof boxMatrix>) => base.clone().multiply(boxMatrix(...m))

    // concrete plinth (bigger stepped base inside block B-6 for NE mast)
    const plinthTop = isNE ? 6.25 : WALK_Y + 0.75
    const half = isNE ? 1.45 : 1.15
    const plinthQuad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3, col: string) => wall.quad(a, b, c, d, col)
    const addRotatedBox = (hx: number, hz: number, y0: number, y1: number, col: string) => {
      const c0 = at(-hx, y0, -hz), c1 = at(hx, y0, -hz), c2 = at(hx, y0, hz), c3 = at(-hx, y0, hz)
      const t0 = at(-hx, y1, -hz), t1 = at(hx, y1, -hz), t2 = at(hx, y1, hz), t3 = at(-hx, y1, hz)
      plinthQuad(c0, c1, t1, t0, col)
      plinthQuad(c1, c2, t2, t1, col)
      plinthQuad(c2, c3, t3, t2, col)
      plinthQuad(c3, c0, t0, t3, col)
      plinthQuad(t0, t1, t2, t3, col)
    }
    addRotatedBox(half, half, 0, plinthTop, C.concrete)
    if (isNE) {
      addRotatedBox(half + 0.25, half + 0.25, 0, plinthTop - 1.2, C.concreteDark)
      addRotatedBox(0.88, 0.88, plinthTop, plinthTop + 0.32, C.concreteLight)
      // dark-blue wire mesh cage round the NE mast base inside block B-6
      const [ch, cy0, cy1] = [2.05, 4.15, 7.6]
      const corners = [[-ch, -ch], [ch, -ch], [ch, ch], [-ch, ch]] as const
      for (let i = 0; i < 4; i++) {
        const [ax, az] = corners[i]
        const [bx, bz] = corners[(i + 1) % 4]
        const [a0, b0, b1, a1] = [at(ax, cy0, az), at(bx, cy0, bz), at(bx, cy1, bz), at(ax, cy1, az)]
        const len = a0.distanceTo(b0)
        cage.quad(a0, b0, b1, a1, undefined, [[0, 0], [len, 0], [len, cy1 - cy0], [0, cy1 - cy0]])
        solid.beam(a0, a1, 0.075, 0.075, C.railBlue)
        solid.beam(a1, b1, 0.065, 0.065, C.railBlue)
        solid.beam(at(ax, (cy0 + cy1) / 2, az), at(bx, (cy0 + cy1) / 2, bz), 0.045, 0.045, C.railBlue)
        solid.beam(a0, b0, 0.065, 0.065, C.railBlue)
      }
    }

    // plain round tapering galvanised pole up to 40 m
    const poleY0 = plinthTop + (isNE ? 0.3 : 0)
    const poleTop = MASTS.lamps - 1.4
    poles.push(base.clone().multiply(new Matrix4().makeScale(1, poleTop - poleY0, 1).setPosition(0, poleY0, 0)))

    // ladder up the back of the pole with open 3-sided safety hoops
    for (const side of [-0.22, 0.22]) {
      mastSteel.push(beamMatrix(at(side, poleY0 + 1.6, -0.78), at(side, poleTop - 0.2, -0.5), 0.045))
    }
    for (let y = poleY0 + 1.8; y < poleTop - 0.2; y += 0.65) {
      const zOff = -0.78 + 0.28 * (y - poleY0) / (poleTop - poleY0)
      mastSteel.push(box(0, y, zOff, 0, 0.44, 0.032, 0.032))
    }
    for (let y = poleY0 + 5.0; y < poleTop - 2.0; y += 2.8) {
      const zOff = -0.78 + 0.28 * (y - poleY0) / (poleTop - poleY0)
      mastSteel.push(box(0, y, zOff - 0.62, 0, 0.62, 0.03, 0.03))
      for (const sx of [-0.31, 0.31]) mastSteel.push(box(sx, y, zOff - 0.31, 0, 0.03, 0.03, 0.62))
    }

    // platform 1: mid-pole service platform around y = 25 m with safety rail
    const midY = 25.4
    mastSteel.push(box(0, midY, -0.48, 0, 1.6, 0.09, 1.42))
    for (const rx of [-0.78, 0.78]) mastSteel.push(box(rx, midY + 0.55, -1.16, 0, 0.045, 1.1, 0.045))
    for (const ry of [midY + 0.55, midY + 1.08]) {
      mastSteel.push(box(0, ry, -1.16, 0, 1.6, 0.04, 0.04))
      for (const rx of [-0.78, 0.78]) mastSteel.push(box(rx, ry, -0.48, 0, 0.04, 0.04, 1.42))
    }

    // platform 2: head service platform under the lamp rack with back handrail & diagonal struts
    const [w, h] = [RACK.cols * RACK.dx, RACK.rows * RACK.dy]
    const headPlatY = MASTS.lamps - h / 2 - 0.55
    mastSteel.push(box(0, headPlatY, -0.1, 0, w + 0.7, 0.12, 1.45))
    for (const sx of [-1, 1]) {
      mastSteel.push(beamMatrix(at(sx * 0.28, headPlatY - 1.5, 0), at(sx * (w / 2 + 0.1), headPlatY - 0.05, 0), 0.08))
    }
    for (const ry of [headPlatY + 0.55, headPlatY + 1.05]) mastSteel.push(box(0, ry, -0.8, 0, w + 0.7, 0.045, 0.045))
    for (const px of [-w / 2 - 0.3, -w / 6, w / 6, w / 2 + 0.3]) {
      mastSteel.push(box(px, headPlatY + 0.52, -0.8, 0, 0.05, 1.05, 0.05))
    }

    // tilted rectangular lamp rack (5 rows x 6 columns)
    const head = base.clone().multiply(new Matrix4().makeTranslation(0, MASTS.lamps, 0.25)).multiply(new Matrix4().makeRotationX(RACK.tilt))
    for (const px of [-w / 2, -w / 6, w / 6, w / 2]) {
      mastSteel.push(head.clone().multiply(boxMatrix(px, 0, -0.28, 0, 0.09, h + 0.35, 0.09)))
    }
    for (let r = 0; r < RACK.rows; r++) {
      const y = (r - (RACK.rows - 1) / 2) * RACK.dy
      mastSteel.push(head.clone().multiply(boxMatrix(0, y, -0.22, 0, w + 0.25, 0.08, 0.08)))
      for (let c = 0; c < RACK.cols; c++) {
        const px = (c - (RACK.cols - 1) / 2) * RACK.dx
        housings.push(head.clone().multiply(boxMatrix(px, y, 0, 0, 0.54, 0.46, 0.32)))
        lamps.push(head.clone().multiply(boxMatrix(px, y, 0.18, 0, 0.46, 0.38, 0.04)))
      }
    }
  })

  // scoreboard over the south opening at BOARD.x (-105), facing +x, width 11 m, height 3 m
  const [bx, bw, bh] = [BOARD.x, BOARD.width, 3.0]
  const yBot = WALK_Y + 2.7
  const yTop = yBot + bh
  // two sturdy dark-blue steel legs rooted down through the walk + concrete footings
  for (const lz of [-3.4, 3.4]) {
    block(solid, bx - 0.22, bx + 0.22, 3.2, yBot + 0.1, lz - 0.22, lz + 0.22, C.boardNavy)
    block(wall, bx - 0.45, bx + 0.45, 2.5, WALK_Y + 0.25, lz - 0.45, lz + 0.45, C.concreteDark)
  }
  // horizontal tie & diagonal knee braces under the board
  block(solid, bx - 0.14, bx + 0.14, yBot - 0.26, yBot, -bw / 2 + 0.3, bw / 2 - 0.3, C.boardNavy)
  solid.beam(v(bx, yBot - 1.35, -3.4), v(bx, yBot - 0.15, -4.8), 0.11, 0.11, C.boardNavy)
  solid.beam(v(bx, yBot - 1.35, 3.4), v(bx, yBot - 0.15, 4.8), 0.11, 0.11, C.boardNavy)
  // dark-blue steel cabinet housing with subtle sun hood along top (closed on back & sides)
  block(solid, bx - 0.48, bx + 0.12, yBot, yTop, -bw / 2, bw / 2, C.boardNavy)
  block(solid, bx + 0.1, bx + 0.28, yTop - 0.08, yTop + 0.04, -bw / 2, bw / 2, C.boardNavy)
  // front display face at x = bx + 0.14 facing +x (viewer looking at -x has -z on right, +z on left)
  board.quad(
    v(bx + 0.14, yBot + 0.06, bw / 2 - 0.06),
    v(bx + 0.14, yBot + 0.06, -bw / 2 + 0.06),
    v(bx + 0.14, yTop - 0.06, -bw / 2 + 0.06),
    v(bx + 0.14, yTop - 0.06, bw / 2 - 0.06),
    undefined, [[0, 0], [1, 0], [1, 1], [0, 1]],
  )

  return { poles, mastSteel, housings, lamps }
}

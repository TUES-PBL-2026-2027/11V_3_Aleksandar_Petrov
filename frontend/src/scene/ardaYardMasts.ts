import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { boxMatrix } from './band'
import { BOARD, MASTS, WALK_Y } from './ardaYardKit'
import type { ClubBag, V } from './minyorClubKit'

const RACK = { cols: 8, rows: 4, dx: 0.72, dy: 0.76, tilt: 0.34 }
export const BOARD_W = BOARD.width
export const BOARD_H = BOARD.height
export const BOARD_BEZEL = 0.9
export const BOARD_POST_H = 4.5
export const BOARD_CENTER_Y = WALK_Y + BOARD_POST_H + BOARD_BEZEL + BOARD_H / 2
export const BOARD_ROT_Y = Math.atan2(-BOARD.at[0], -BOARD.at[1])

/** 9 x 6 m video board in a wide dark blue-grey frame on two thick square posts behind block 12 */
export function buildVideoBoard(bag: ClubBag) {
  const [bx, bz] = BOARD.at
  const base = new Matrix4().makeRotationY(BOARD_ROT_Y).setPosition(bx, 0, bz)
  const at = (lx: number, ly: number, lz: number): V => {
    const v = new Vector3(lx, ly, lz).applyMatrix4(base)
    return [v.x, v.y, v.z]
  }
  const addBox = (mat: string, lx: number, ly: number, lz: number, sx: number, sy: number, sz: number) => {
    bag.box(mat, at(lx, ly, lz), sx, sy, sz, BOARD_ROT_Y)
  }

  // two thick square dark blue-grey posts (4.5 m high) on concrete footings anchored down to ground
  for (const sx of [-2.1, 2.1]) {
    addBox('concrete', sx, (WALK_Y + 0.25) / 2, 0, 1.5, WALK_Y + 0.5, 1.5)
    addBox('boardFrame', sx, WALK_Y + BOARD_POST_H / 2 + 0.1, 0, 0.92, BOARD_POST_H + 0.2, 0.85)
    // rear diagonal steel bracing behind each post (p/n7-4.jpg)
    bag.beam('darkSteel', at(sx, WALK_Y + 0.2, -0.85), at(sx, WALK_Y + BOARD_POST_H, -0.35), 0.11)
    bag.beam('darkSteel', at(sx, WALK_Y + 0.2, -0.85), at(sx, WALK_Y + 0.2, 0), 0.11)
    bag.beam('darkSteel', at(sx, WALK_Y + BOARD_POST_H * 0.5, -0.6), at(sx, WALK_Y + BOARD_POST_H * 0.5, 0), 0.09)
  }

  // wide dark blue-grey cabinet housing (10.8 x 7.8 x 0.88 m)
  const cw = BOARD_W + BOARD_BEZEL * 2
  const ch = BOARD_H + BOARD_BEZEL * 2
  addBox('boardFrame', 0, BOARD_CENTER_Y, -0.1, cw, ch, 0.88)
}

/** four tapering galvanised floodlight masts (MASTS) with 4-row lamp frames and narrow platforms */
export function buildMasts(bag: ClubBag): Matrix4[] {
  const lamps: Matrix4[] = []
  for (const [mx, mz] of MASTS.feet) {
    const rotY = Math.atan2(-mx, -mz)
    const base = new Matrix4().makeRotationY(rotY).setPosition(mx, 0, mz)
    const at = (lx: number, ly: number, lz: number): V => {
      const v = new Vector3(lx, ly, lz).applyMatrix4(base)
      return [v.x, v.y, v.z]
    }
    const footY = WALK_Y + 0.7
    bag.box('concrete', [mx, footY / 2, mz], 2.1, footY + 0.2, 2.1, rotY)

    const poleH = MASTS.lamps - 1.4 - footY
    bag.add('poleSteel', new CylinderGeometry(0.28, 0.56, poleH, 16).translate(0, footY + poleH / 2, 0).applyMatrix4(base))

    for (const side of [-0.21, 0.21]) bag.beam('mastSteel', at(side, footY + 1.5, -0.74), at(side, MASTS.lamps - 1.8, -0.46), 0.042)
    for (let y = footY + 2; y < MASTS.lamps - 2; y += 0.7) {
      const zOff = -0.74 + (0.28 * (y - footY)) / poleH
      bag.box('mastSteel', at(0, y, zOff), 0.42, 0.03, 0.03, rotY)
    }

    const [w, h] = [RACK.cols * RACK.dx, RACK.rows * RACK.dy]
    const platY = MASTS.lamps - h / 2 - 0.55
    bag.box('mastSteel', at(0, platY, -0.1), w + 0.8, 0.12, 1.3, rotY)
    for (const sx of [-1, 1]) bag.beam('mastSteel', at(sx * 0.26, platY - 1.4, 0), at(sx * (w / 2 + 0.15), platY - 0.04, 0), 0.075)
    for (const ry of [platY + 0.52, platY + 1.02]) bag.beam('mastSteel', at(-w / 2 - 0.35, ry, -0.72), at(w / 2 + 0.35, ry, -0.72), 0.04)
    for (const px of [-w / 2 - 0.35, -w / 6, w / 6, w / 2 + 0.35]) bag.beam('mastSteel', at(px, platY, -0.72), at(px, platY + 1.04, -0.72), 0.045)

    const head = base.clone().multiply(new Matrix4().makeTranslation(0, MASTS.lamps, 0.28)).multiply(new Matrix4().makeRotationX(RACK.tilt))
    for (const px of [-w / 2, -w / 6, w / 6, w / 2]) {
      const a = new Vector3(px, -h / 2 - 0.15, -0.26).applyMatrix4(head)
      const b = new Vector3(px, h / 2 + 0.15, -0.26).applyMatrix4(head)
      bag.beam('mastSteel', [a.x, a.y, a.z], [b.x, b.y, b.z], 0.08)
    }
    for (let r = 0; r < RACK.rows; r++) {
      const y = (r - (RACK.rows - 1) / 2) * RACK.dy
      const a = new Vector3(-w / 2 - 0.15, y, -0.2).applyMatrix4(head)
      const b = new Vector3(w / 2 + 0.15, y, -0.2).applyMatrix4(head)
      bag.beam('mastSteel', [a.x, a.y, a.z], [b.x, b.y, b.z], 0.07)
      const pa = new Vector3(-w / 2 - 0.1, y - 0.28, -0.45).applyMatrix4(head)
      const pb = new Vector3(w / 2 + 0.1, y - 0.28, -0.45).applyMatrix4(head)
      bag.beam('mastSteel', [pa.x, pa.y, pa.z], [pb.x, pb.y, pb.z], 0.34, 0.05)
      for (let c = 0; c < RACK.cols; c++) {
        const px = (c - (RACK.cols - 1) / 2) * RACK.dx
        const hc = new Vector3(px, y, 0).applyMatrix4(head)
        bag.box('lampHousing', [hc.x, hc.y, hc.z], 0.5, 0.44, 0.3, rotY)
        lamps.push(head.clone().multiply(boxMatrix(px, y, 0.18, 0, 0.44, 0.36, 0.04)))
      }
    }
  }
  return lamps
}

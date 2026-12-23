import { BoxGeometry, type BufferGeometry, CylinderGeometry, Matrix4, PlaneGeometry } from 'three'
import { A_ANNEXES, A_HALL, A_HOSPITALITY, A_STAIRS, A_TUNNEL, aCentre, aTerrace, aUpper } from '../demo/lokomotivSofia'
import { boxMatrix } from './band'

export type HallMat =
  | 'blackWall'
  | 'roofTar'
  | 'paleConcrete'
  | 'stucco'
  | 'redTrim'
  | 'darkFrame'
  | 'windowGlass'
  | 'yellowPaint'
  | 'fasciaSign'
  | 'hallPanel'
  | 'tunnelArt'
  | 'boothWhite'
  | 'steel'

export type HallBag = Record<HallMat, BufferGeometry[]>

const emptyBag = (): HallBag => ({
  blackWall: [], roofTar: [], paleConcrete: [], stucco: [], redTrim: [],
  darkFrame: [], windowGlass: [], yellowPaint: [], fasciaSign: [],
  hallPanel: [], tunnelArt: [], boothWhite: [], steel: [],
})

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rotY = 0) => {
  const g = new BoxGeometry(1, 1, 1)
  g.applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz))
  return g
}

// plane facing a cardinal direction with clean 0..1 UVs
const card = (x: number, y: number, z: number, w: number, h: number, rotY: number) => {
  const g = new PlaneGeometry(w, h)
  g.applyMatrix4(new Matrix4().makeRotationY(rotY).setPosition(x, y, z))
  return g
}

/** builds the main sports hall, cantilevered canopy, annexes, commentary booths, hospitality parapets, tunnel hood & yellow stairs */
export function buildLokomotivAHall(): HallBag {
  const bag = emptyBag()
  const [hx0, hx1] = A_HALL.x
  const [hz0, hz1] = A_HALL.z // -98.8 (rear west wall), -64.8 (front canopy edge)
  const hallW = hx1 - hx0
  const hallCx = (hx0 + hx1) / 2
  const roofTop = A_HALL.soffit + A_HALL.fascia // 11.25 m
  const backWallZ = -72.8 // front face of the enclosed hall behind the upper rows

  // --- 1. Main Sports Hall & Cantilevered Canopy ---
  // enclosed hall body from z=-98.8 to z=-72.8
  const bodyD = backWallZ - hz0
  const bodyCz = (hz0 + backWallZ) / 2
  bag.blackWall.push(box(hallCx, A_HALL.soffit / 2, bodyCz, hallW, A_HALL.soffit, bodyD))
  // ground-level base strip on west, east and south sides
  bag.redTrim.push(box(hallCx, 0.35, hz0 - 0.08, hallW + 0.16, 0.7, 0.16))
  bag.redTrim.push(box(hx0 - 0.08, 0.35, bodyCz, 0.16, 0.7, bodyD))
  bag.redTrim.push(box(hx1 + 0.08, 0.35, bodyCz, 0.16, 0.7, bodyD))

  // flat roof slab extending continuously from rear hall wall (-98.8) to cantilever tip (-64.8)
  const roofD = hz1 - hz0 - 0.2
  const roofCz = (hz0 + hz1 - 0.2) / 2
  bag.roofTar.push(box(hallCx, roofTop - 0.15, roofCz, hallW + 0.2, 0.3, roofD))
  // low perimeter roof parapet lip on west, north and south sides
  bag.blackWall.push(box(hallCx, roofTop + 0.22, hz0 + 0.15, hallW + 0.2, 0.44, 0.3))
  bag.blackWall.push(box(hx0 + 0.05, roofTop + 0.22, roofCz, 0.3, 0.44, roofD))
  bag.blackWall.push(box(hx1 - 0.05, roofTop + 0.22, roofCz, 0.3, 0.44, roofD))
  // subtle roof seams / skylight ribs visible in aerial photo
  for (let i = 0; i < 6; i++) {
    const rx = hx0 + 8 + i * 7
    bag.darkFrame.push(box(rx, roofTop + 0.08, -76, 0.5, 0.16, 12))
  }

  // pale fascia around cantilevered canopy sides and front sign
  const fasciaY = A_HALL.soffit + A_HALL.fascia / 2
  const cantD = hz1 - backWallZ // 8.0 m cantilever
  const cantCz = (backWallZ + hz1) / 2
  bag.paleConcrete.push(box(hx0 - 0.02, fasciaY, cantCz, 0.24, A_HALL.fascia, cantD + 0.2))
  bag.paleConcrete.push(box(hx1 + 0.02, fasciaY, cantCz, 0.24, A_HALL.fascia, cantD + 0.2))
  bag.paleConcrete.push(box(hallCx, fasciaY, hz1 - 0.12, hallW + 0.2, A_HALL.fascia, 0.24))
  // crisp red club sign on pitch-facing fascia (facing +z, clear of roof slab)
  bag.fasciaSign.push(card(hallCx, fasciaY, hz1 + 0.04, hallW - 0.2, A_HALL.fascia - 0.04, 0))

  // pale soffit ceiling and regular concrete underside beams (sportlive-a.jpg)
  bag.paleConcrete.push(box(hallCx, A_HALL.soffit - 0.06, cantCz, hallW, 0.12, cantD))
  const beamCount = 9
  for (let i = 0; i < beamCount; i++) {
    const bx = hx0 + 0.4 + (i * (hallW - 0.8)) / (beamCount - 1)
    // tapered look via two-step beam depth from wall to edge
    bag.paleConcrete.push(box(bx, A_HALL.soffit - 0.42, cantCz, 0.36, 0.72, cantD - 0.3))
  }

  // dark horizontal rear windows beneath the canopy (behind top rows of aUpper / aTerrace)
  bag.paleConcrete.push(box(hallCx, 8.75, backWallZ + 0.08, hallW, 3.5, 0.22))
  const winCount = 12
  const winSpan = hallW - 2.4
  const winPitch = winSpan / winCount
  for (let i = 0; i < winCount; i++) {
    const wx = hx0 + 1.2 + (i + 0.5) * winPitch
    bag.windowGlass.push(box(wx, 8.95, backWallZ + 0.22, winPitch - 0.48, 1.35, 0.08))
    bag.darkFrame.push(box(wx, 9.65, backWallZ + 0.24, winPitch - 0.36, 0.12, 0.12))
    bag.darkFrame.push(box(wx, 8.25, backWallZ + 0.24, winPitch - 0.36, 0.12, 0.12))
  }

  // west / parking-facing exterior: 6 tall glazed window bays + 2 flanking black club panels (vesti-aerial.jpg)
  const sidePanelW = 10.2
  const centerW = hallW - 2 * sidePanelW // ~30.6 m
  const bayW = centerW / 6
  const glassTop = 8.9
  const glassBot = 0.8
  const glassH = glassTop - glassBot
  const glassCy = (glassTop + glassBot) / 2
  // glazed center wall
  bag.windowGlass.push(box(hallCx, glassCy, hz0 - 0.06, centerW - 0.4, glassH, 0.1))
  // white vertical mullions defining the 6 bays + sub-mullions
  for (let i = 0; i <= 6; i++) {
    const mx = hx0 + sidePanelW + i * bayW
    bag.stucco.push(box(mx, glassCy, hz0 - 0.14, 0.28, glassH + 0.2, 0.18))
    if (i < 6) bag.stucco.push(box(mx + bayW / 2, glassCy, hz0 - 0.11, 0.12, glassH, 0.12))
  }
  // horizontal transoms across the glazed bays
  for (const ty of [0.8, 2.8, 4.8, 6.8, 8.9]) {
    bag.stucco.push(box(hallCx, ty, hz0 - 0.13, centerW, ty === 0.8 || ty === 8.9 ? 0.26 : 0.14, 0.16))
  }
  // opaque black flanking panels carrying club branding ONLY (facing -z, rotY = PI)
  for (const px of [hx0 + sidePanelW / 2, hx1 - sidePanelW / 2]) {
    bag.hallPanel.push(card(px, 5.1, hz0 - 0.14, sidePanelW - 0.4, 8.6, Math.PI))
  }

  // --- 2. Paired Lower Side Annexes (vesti-aerial.jpg) ---
  for (const ax of A_ANNEXES) {
    const aw = ax.x[1] - ax.x[0]
    const acx = (ax.x[0] + ax.x[1]) / 2
    // extend front cleanly to meet back of aTerrace (-72.2) so no gap shows from behind
    const az0 = ax.z[0]
    const az1 = -72.0
    const ad = az1 - az0
    const acz = (az0 + az1) / 2
    bag.stucco.push(box(acx, ax.height / 2, acz, aw, ax.height, ad))
    // flat roof + dark lip + red/black trim bands
    bag.roofTar.push(box(acx, ax.height + 0.08, acz, aw + 0.16, 0.16, ad + 0.16))
    bag.darkFrame.push(box(acx, ax.height + 0.14, az0 + 0.1, aw + 0.2, 0.28, 0.24))
    bag.redTrim.push(box(acx, 3.6, az0 - 0.06, aw + 0.1, 0.45, 0.1))
    bag.darkFrame.push(box(acx, 0.55, az0 - 0.06, aw + 0.1, 1.1, 0.1))
    // small rear doors/windows
    for (let k = 0; k < 3; k++) {
      const wx = ax.x[0] + (k + 0.5) * (aw / 3)
      bag.windowGlass.push(box(wx, 2.5, az0 - 0.08, 2.6, 1.2, 0.06))
    }
  }

  // --- 3. Two White TV/Commentary Booths (gong-01.jpg) ---
  const boothXs = [A_STAIRS[1], A_STAIRS[6]] // -31.5, +31.1
  for (const bx of boothXs) {
    const bz = -73.0
    const by = 8.4 // sits above terrace top (7.01 m) on slim steel legs
    bag.boothWhite.push(box(bx, by, bz, 2.8, 2.0, 2.2))
    bag.darkFrame.push(box(bx, by + 1.05, bz, 3.0, 0.12, 2.4))
    bag.windowGlass.push(box(bx, by + 0.12, bz + 1.12, 2.3, 1.05, 0.06))
    // 4 steel support posts running down to annex roof (5.0 m)
    for (const dx of [-1.15, 1.15]) {
      for (const dz of [-0.85, 0.85]) {
        bag.steel.push(box(bx + dx, 6.2, bz + dz, 0.14, 2.4, 0.14))
      }
    }
  }

  // --- 4. Stepped Hospitality Parapets & Glazing (gong-01.jpg, sportlive-a.jpg) ---
  const [hospX0, hospX1] = A_HOSPITALITY.x // -11.6, 11.3
  const hospW = hospX1 - hospX0
  const hospCx = (hospX0 + hospX1) / 2
  const frontZ = -(44.1 + aUpper.d0) + 0.35 // ~-65.35
  const baseY = A_HOSPITALITY.dividerY // 4.5
  // solid low concrete parapet across the upper terrace front
  bag.paleConcrete.push(box(hospCx, baseY + 0.35, frontZ, hospW, 0.7, 0.28))
  // stepped side wings closing the ends of Ложа 1 & ВИП
  for (const sx of [hospX0 + 0.14, hospX1 - 0.14]) {
    bag.paleConcrete.push(box(sx, baseY + 0.8, frontZ - 1.8, 0.28, 1.6, 3.6))
    bag.paleConcrete.push(box(sx, baseY + 1.6, frontZ - 4.4, 0.28, 2.2, 2.4))
  }
  // low centre divider between Ложа 1 and ВИП (at A_TUNNEL.x)
  bag.paleConcrete.push(box(A_TUNNEL.x, baseY + 0.55, frontZ - 2.6, 0.24, 1.1, 5.2))
  // dark low-opacity handrail glazing along top of front parapet
  bag.windowGlass.push(box(hospCx, baseY + 1.05, frontZ, hospW - 0.4, 0.72, 0.06))
  // thin top rail
  bag.steel.push(box(hospCx, baseY + 1.44, frontZ, hospW, 0.06, 0.08))

  // --- 5. Central Players' Tunnel Hood (gong-01.jpg, europlan-01.jpg) ---
  const tx = A_TUNNEL.x
  const tw = A_TUNNEL.half * 2 // 3.8 m
  const hoodZ0 = -58.2 // inside notch
  const hoodZ1 = -52.1 // protrudes slightly onto halfway path
  const hoodD = hoodZ1 - hoodZ0
  const hoodCz = (hoodZ0 + hoodZ1) / 2
  const wallH = 1.65
  // dark inner walls
  bag.darkFrame.push(box(tx - tw / 2, wallH / 2 - 0.12, hoodCz, 0.14, wallH, hoodD))
  bag.darkFrame.push(box(tx + tw / 2, wallH / 2 - 0.12, hoodCz, 0.14, wallH, hoodD))
  // arched tunnel roof using half-cylinder oriented along z
  const arch = new CylinderGeometry(tw / 2 + 0.08, tw / 2 + 0.08, hoodD, 16, 1, false, 0, Math.PI)
  arch.rotateZ(Math.PI / 2)
  arch.rotateY(Math.PI / 2)
  arch.translate(tx, wallH - 0.12, hoodCz)
  bag.darkFrame.push(arch)
  // red arch trim rim at pitch mouth
  bag.redTrim.push(box(tx - tw / 2 - 0.05, wallH / 2 - 0.12, hoodZ1 - 0.08, 0.16, wallH, 0.18))
  bag.redTrim.push(box(tx + tw / 2 + 0.05, wallH / 2 - 0.12, hoodZ1 - 0.08, 0.16, wallH, 0.18))
  // club-branded side panels on tunnel hood (NO advertisers!)
  bag.tunnelArt.push(card(tx - tw / 2 - 0.1, 0.9, hoodCz, hoodD - 0.2, 1.35, -Math.PI / 2))
  bag.tunnelArt.push(card(tx + tw / 2 + 0.1, 0.9, hoodCz, hoodD - 0.2, 1.35, Math.PI / 2))

  // --- 6. Central Yellow Stair Strips Flanking the Tunnel (A_STAIRS[3], A_STAIRS[4]) ---
  const yellowXs = [A_STAIRS[3], A_STAIRS[4]] // -2.7, +2.1
  for (const sx of yellowXs) {
    for (let r = 0; r < aCentre.rows; r++) {
      const d = aTerrace.d0 + r * aTerrace.rowDepth
      const z = -(44.1 + d)
      const y = aTerrace.h0 + r * aTerrace.rise
      // tread paint slightly above concrete
      bag.yellowPaint.push(box(sx, y + 0.008, z - aTerrace.rowDepth / 2, A_TUNNEL.stair - 0.14, 0.015, aTerrace.rowDepth - 0.06))
      // riser edge nosing paint
      bag.yellowPaint.push(box(sx, y - aTerrace.rise / 2 + 0.01, z + 0.015, A_TUNNEL.stair - 0.14, aTerrace.rise - 0.04, 0.02))
    }
  }

  return bag
}

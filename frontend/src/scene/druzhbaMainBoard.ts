import { BOARD, YARD } from '../demo/druzhba'
import { paint } from './canvasTextures'
import { block, C, type MainPiles, v } from './druzhbaMainKit'
import { fillFit, signFont } from './signFont'

export function buildBoard({ solid, score }: MainPiles) {
  const { x, z, width, height, bottom } = BOARD
  const half = width / 2
  const platform = bottom - 0.12
  const front = x - 0.18
  const deckFront = front - 0.24
  const deckBack = Math.min(YARD.boardRunout - 0.8, x + 1.45)
  const side = half + 0.72
  const foot = 3.38
  const top = bottom + height
  block(solid, front, x + 0.23, bottom, top, z - half, z + half, C.black)
  for (const y of [bottom - 0.025, top + 0.025]) {
    solid.beam(v(front - 0.029, y, z - half - 0.045), v(front - 0.029, y, z + half + 0.045), 0.085, 0.065, C.steel)
  }
  for (const s of [-1, 1]) {
    const edge = z + s * (half + 0.025)
    const outer = z + s * side
    solid.beam(v(front, platform + 1.1, outer), v(front, top - 1.18, outer), 0.053, 0.053, C.steel)
    solid.beam(v(front, top - 1.18, outer), v(front, top - 1.18, edge), 0.053, 0.053, C.steel)
    solid.beam(v(front - 0.027, bottom, edge), v(front - 0.027, top, edge), 0.067, 0.067, C.steel)
    for (const px of [deckFront + 0.15, deckBack - 0.15]) {
      solid.beam(v(px, foot, outer), v(px, platform + 1.12, outer), 0.105, 0.105, C.steel)
      solid.beam(v(px, platform - 0.93, outer), v(px, platform, edge), 0.055, 0.055, C.steel)
      solid.beam(v(px, platform + 1.1, edge), v(px, platform + 1.1, outer), 0.05, 0.05, C.steel)
    }
    solid.beam(v(deckFront + 0.15, platform - 0.9, outer), v(deckBack - 0.15, platform, outer), 0.062, 0.062, C.steel)
    solid.beam(v(deckFront, platform + 1.1, outer), v(deckBack, platform + 1.1, outer), 0.05, 0.05, C.steel)
    for (let i = 1; i < 6; i++) {
      const px = deckFront + (deckBack - deckFront) * i / 6
      solid.beam(v(px, platform, outer), v(px, platform + 1.1, outer), 0.047, 0.047, C.steel)
    }
  }
  block(solid, deckFront, deckBack, platform - 0.16, platform, z - side, z + side, '#8a908c')
  const beamX = deckBack - 0.1
  solid.beam(v(beamX, platform + 1.1, z - side), v(beamX, platform + 1.1, z + side), 0.05, 0.05, C.steel)
  for (let i = 1; i < 14; i++) {
    const railZ = z - side + 2 * side * i / 14
    solid.beam(v(beamX, platform, railZ), v(beamX, platform + 1.1, railZ), 0.048, 0.048, C.steel)
  }
  const face = front - 0.006
  score.quad(v(face, bottom, z - half), v(face, bottom, z + half),
    v(face, top, z + half), v(face, top, z - half), undefined, [[0, 0], [1, 0], [1, 1], [0, 1]])
}

export function boardTexture(seconds: number) {
  const clock = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
  const cols = 120
  const rows = 97
  const mask = document.createElement('canvas')
  mask.width = cols
  mask.height = rows
  const m = mask.getContext('2d')!
  const stamp = (text: string, x: number, y: number, size: number, width: number) => {
    m.font = signFont(800, size)
    m.textAlign = 'center'
    m.textBaseline = 'middle'
    fillFit(m, text, x, y, width)
  }
  stamp('ДОБРУДЖА', 29, 9, 10, 48)
  stamp('ДОБРИЧ', 29, 19, 10, 46)
  stamp('ГОСТИ', 84, 9, 10, 47)
  stamp('0:0', 58, 49, 39, 93)
  stamp(clock, 58, 81, 19, 69)
  const pixels = m.getImageData(0, 0, cols, rows).data
  const pitch = 6
  return paint(cols * pitch, rows * pitch, (g) => {
    g.fillStyle = '#141817'
    g.fillRect(0, 0, cols * pitch, rows * pitch)
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const lit = pixels[(y * cols + x) * 4 + 3] > 92
        const edge = x >= cols - 4 && x < cols - 2 && y > 2 && y < rows - 3
        g.fillStyle = edge ? (y % 18 < 3 ? '#9eb557' : '#45cd78') : lit ? '#ffdb69' : '#202320'
        g.beginPath()
        g.arc((x + 0.5) * pitch, (y + 0.5) * pitch, lit || edge ? 2.62 : 1.45, 0, Math.PI * 2)
        g.fill()
      }
    }
  })
}

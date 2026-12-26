import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const BLUE = '#1b4f9c'
const LIGHT = '#6fb0dc'
const WHITE = '#eef0ee'

const W = 1024
const H = 1024
/** pixel rectangles of the one picture every printed board is cut from */
const RECTS = {
  club: [0, 0, 1024, 170], town: [0, 170, 1024, 170], year: [0, 340, 1024, 170], ground: [0, 510, 1024, 170],
  left: [0, 680, 180, 340], right: [190, 680, 180, 340], crest: [380, 680, 340, 340],
}
export type Board = keyof typeof RECTS
export const uvOf = (name: Board) => {
  const [x, y, w, h] = RECTS[name]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

export function boardTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const panel = (name: Board, bg: string) => { g.fillStyle = bg; g.fillRect(...(RECTS[name] as [number, number, number, number])) }
    const text = (s: string, x: number, y: number, px: number, color: string, room: number) => {
      g.fillStyle = color
      g.font = signFont(800, px, false, 'plain')
      fillFit(g, s, x, y, room)
    }
    const badge = (x: number, y: number, size: number) => { if (crest) g.drawImage(crest, x - size / 2, y - size / 2, size, size) }
    const wide: [Board, string, string, string][] = [['club', 'ЧЕРНОМОРЕЦ', BLUE, WHITE], ['town', 'БУРГАС', LIGHT, WHITE], ['year', '1919', WHITE, BLUE], ['ground', 'ЛАЗУР', BLUE, WHITE]]
    for (const [name, s, bg, fg] of wide) {
      const y = RECTS[name][1] + 85
      panel(name, bg)
      text(s, 512, y + 4, 118, fg, 700)
      badge(80, y, 130)
      badge(944, y, 130)
    }
    panel('left', BLUE)
    text('ЧЕРНОМОРЕЦ', 90, 730, 34, WHITE, 165)
    badge(90, 850, 150)
    text('БУРГАС', 90, 970, 38, WHITE, 165)
    panel('right', LIGHT)
    text('ЛАЗУР', 280, 750, 46, WHITE, 165)
    text('1919', 280, 860, 74, WHITE, 165)
    badge(280, 960, 100)
    panel('crest', WHITE)
    badge(550, 850, 300)
  })
}

/** one 2.5 m bay of white bars with the blue zigzag low on them, clear between */
export const fenceTexture = () => paint(256, 256, (g) => {
  g.fillStyle = '#e9ece8'
  for (let x = 4; x < 256; x += 16) g.fillRect(x, 0, 4, 256)
  g.fillRect(0, 2, 256, 6)
  g.fillRect(0, 232, 256, 6)
  g.strokeStyle = '#1f5fae'
  g.lineWidth = 22
  g.beginPath()
  for (let x = -32; x <= 288; x += 32) g.lineTo(x, x % 64 ? 188 : 166)
  g.stroke()
})

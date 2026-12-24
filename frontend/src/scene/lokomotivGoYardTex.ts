import { paint } from './canvasTextures'
import type { Bag, V } from './ivayloYardKit'
import { fillFit, signFont } from './signFont'

const W = 2048
const H = 1536
const PPM = 90
const BLACK = '#1b1b1e'
const WHITE = '#eceae4'
const RED = '#c5202b'
const YELLOW = '#e0a91c'
const GREEN = '#1f7a45'

/** every printed thing: size in metres, ground, letters, lines of words, and where the crest goes */
const SIGNS = {
  club: [5, 1, BLACK, WHITE, ['ЛОКОМОТИВ'], ''],
  town: [6, 1, WHITE, BLACK, ['ГОРНА ОРЯХОВИЦА'], ''],
  year: [3, 1, RED, WHITE, ['1932'], ''],
  crest: [3, 1, WHITE, BLACK, [], 'mid'],
  full: [6, 1, RED, WHITE, ['ОФК ЛОКОМОТИВ'], 'left'],
  yellow: [4, 1, YELLOW, BLACK, ['ЛОКОМОТИВ'], ''],
  council: [6, 1, WHITE, RED, ['ОБЩИНА ГОРНА ОРЯХОВИЦА'], ''],
  clothClub: [9, 3.6, YELLOW, BLACK, ['ЛОКОМОТИВ'], ''],
  clothTown: [9, 3.6, BLACK, WHITE, ['ГОРНА', 'ОРЯХОВИЦА'], 'left'],
  clothYear: [9, 3.6, YELLOW, BLACK, ['1932'], ''],
  green: [5, 1.5, GREEN, WHITE, ['ОБЩИНА', 'ГОРНА ОРЯХОВИЦА'], ''],
  black: [5, 1.5, BLACK, WHITE, ['ФК ЛОКОМОТИВ'], 'left'],
} as const
export type Sign = keyof typeof SIGNS
export const aspect = (key: Sign) => SIGNS[key][0] / SIGNS[key][1]

/** cells of the same proportions as their boards, in shelves */
const CELLS = (() => {
  const cells = {} as Record<Sign, [number, number, number, number]>
  let [x, y, row] = [0, 0, 0]
  for (const key of Object.keys(SIGNS) as Sign[]) {
    const [w, h] = [SIGNS[key][0] * PPM, SIGNS[key][1] * PPM].map(Math.round)
    if (x + w > W) [x, y, row] = [0, y + row + 8, 0]
    cells[key] = [x, y, w, h]
    x += w + 8
    row = Math.max(row, h)
  }
  return cells
})()

export function signAtlas(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const key of Object.keys(SIGNS) as Sign[]) {
      const [x, y, w, h] = CELLS[key]
      const [, , bg, fg, lines, mark] = SIGNS[key]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      const left = mark === 'left' ? h * 1.05 : 0
      if (mark && crest) {
        const high = h * 0.86
        const wide = high * crest.width / crest.height
        const cx = x + (mark === 'mid' ? w / 2 : left / 2 + h * 0.08)
        g.fillStyle = '#ffffff'
        g.beginPath()
        g.arc(cx, y + h / 2, high / 2, 0, Math.PI * 2)
        g.fill()
        g.drawImage(crest, cx - wide / 2, y + (h - high) / 2, wide, high)
      }
      const size = h * (lines.length > 1 ? 0.34 : 0.6)
      g.fillStyle = fg
      g.font = signFont(800, size)
      lines.forEach((text, i) => fillFit(g, text, x + left + (w - left) / 2, y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + h * 0.03, (w - left) * 0.88))
    }
  })
}

/** a printed face: bottom left, bottom right, top right, top left as the reader sees it */
export function sign(bag: Bag, key: Sign, a: V, b: V, c: V, d: V, [from, to] = [0, 1]) {
  const [x, y, w, h] = CELLS[key]
  const [u0, v0, u1, v1] = [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
  bag.quad('sign', a, b, c, d, [u0 + (u1 - u0) * from, v0, u0 + (u1 - u0) * to, v1])
}

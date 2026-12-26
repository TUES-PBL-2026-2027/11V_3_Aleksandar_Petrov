import { paint } from './canvasTextures'
import type { Bag, V } from './ivayloYardKit'
import { distance, fillFit, signFont, trimUv } from './signFont'

const W = 2048
const H = 1024
const PPM = 100
const GREEN = '#0c7a49'
const DARK = '#1d6b50'
const MINT = '#bcd6c8'
const WHITE = '#eef1ef'

/** every printed thing: size in metres, ground, letters, words (none: the crest alone) */
const SIGNS = {
  club: [7.1, 1, GREEN, WHITE, 'ФК ХЕБЪР'],
  town: [7.1, 1, WHITE, GREEN, 'ОБЩИНА ПАЗАРДЖИК'],
  year: [7.1, 1, '#14181a', WHITE, '1918'],
  city: [7.1, 1, '#e6b92a', '#14241c', 'ПАЗАРДЖИК'],
  ground: [7.1, 1, '#152a5c', WHITE, 'СТАДИОН „ГЕОРГИ БЕНКОВСКИ“'],
  crest: [7.1, 1, DARK, WHITE, ''],
  topClub: [2.9, 1.15, DARK, WHITE, 'ХЕБЪР'],
  topYear: [2.9, 1.15, MINT, DARK, '1918'],
  topCity: [2.9, 1.15, DARK, WHITE, 'ПАЗАРДЖИК'],
  topCrest: [2.9, 1.15, DARK, WHITE, ''],
  long: [7.6, 1.1, '#175c40', WHITE, 'ПАЗАРДЖИК'],
  gate: [8, 0.9, GREEN, WHITE, 'СТАДИОН „ГЕОРГИ БЕНКОВСКИ“'],
} as const
export type Sign = keyof typeof SIGNS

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
      const [, , bg, fg, text] = SIGNS[key]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      if (text) {
        g.fillStyle = fg
        // the town's board is set wide on the photos, the club's words as on its roof
        g.font = signFont(800, h * 0.64, false, text.includes('ПАЗАРДЖИК') ? 'wide' : 'round')
        fillFit(g, text, x + w / 2, y + h * 0.54, w * 0.9)
      } else if (crest) {
        const high = h * 0.9
        g.drawImage(crest, x + (w - high * crest.width / crest.height) / 2, y + (h - high) / 2, high * crest.width / crest.height, high)
      }
    }
  })
}

/** a printed face: bottom left, bottom right, top right, top left as its reader sees it */
export function sign(bag: Bag, key: Sign, a: V, b: V, c: V, d: V) {
  const [x, y, w, h] = CELLS[key]
  const uv = trimUv([x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H], w / h, distance(a, b) / distance(a, d))
  bag.quad('sign', a, b, c, d, uv)
}

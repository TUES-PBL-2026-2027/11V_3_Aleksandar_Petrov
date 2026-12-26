import { paint } from './canvasTextures'
import type { Bag, V } from './ivayloYardKit'
import { fillFit, signFont, trimUv } from './signFont'

const W = 2048
const H = 2048
const PPM = 80
const BLUE = '#2a2f86'
const NAVY = '#2a2a80'
const RED = '#c8182c'
const WHITE = '#eef0f2'
const GOLD = '#c9a25a'
const VIOLET = '#4a4a94'
const YELLOW = '#e8c51d'

/** every printed thing: size in metres, ground, letters, words, and whether the crest goes on it */
const SIGNS = {
  boardClub: [6.5, 1, WHITE, BLUE, 'ФК МАРЕК', ''],
  boardTown: [6.5, 1, BLUE, WHITE, 'ДУПНИЦА', ''],
  boardYear: [6.5, 1, YELLOW, BLUE, '1915', ''],
  boardCity: [6.5, 1, WHITE, RED, 'ОБЩИНА ДУПНИЦА', ''],
  boardCrest: [6.5, 1, BLUE, WHITE, '', 'mid'],
  stripClub: [7, 0.88, BLUE, WHITE, 'МАРЕК ДУПНИЦА', ''],
  stripYear: [7, 0.88, BLUE, WHITE, '1915', ''],
  stripCrest: [7, 0.88, BLUE, WHITE, '', 'mid'],
  foot: [0.94, 0.88, BLUE, WHITE, '', 'mid'],
  fans: [12.4, 0.92, RED, WHITE, 'ОТ СОФИЯ ДО СОЛУН – САМО "МАРЕК"', 'ends'],
  flagBlue: [2, 1.45, BLUE, WHITE, '', 'mid'],
  flagRed: [2, 1.45, RED, WHITE, '', 'mid'],
  wallClub: [8.4, 1.8, NAVY, WHITE, 'ФК МАРЕК', ''],
  wallTown: [8.4, 1.8, NAVY, WHITE, 'ДУПНИЦА', ''],
  wallYear: [4.4, 1.8, NAVY, WHITE, '1915', ''],
  wallCrest: [2.2, 1.8, NAVY, WHITE, '', 'mid'],
  clothClub: [24, 3.2, VIOLET, WHITE, 'МАРЕК ДУПНИЦА', 'left'],
  clothTown: [12, 3.2, VIOLET, WHITE, 'ОБЩИНА ДУПНИЦА', ''],
  gate: [1.4, 0.8, WHITE, RED, 'МАРЕК', ''],
} as const
export type Sign = keyof typeof SIGNS

type Look = [face: 'wide' | 'plain' | 'condensed' | 'serif', weight: number, italic?: boolean]
/** each board's letters as on the photos: the long navy strips are set in a serif, the town's banner in a heavy slanted face */
const LOOKS: Partial<Record<keyof typeof SIGNS, Look>> = {
  boardClub: ['plain', 800], boardTown: ['plain', 800], boardYear: ['plain', 800], boardCity: ['plain', 800],
  stripClub: ['serif', 700], stripYear: ['serif', 700], clothClub: ['serif', 700],
  fans: ['condensed', 700], gate: ['condensed', 800], clothTown: ['wide', 900, true],
}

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
      const [, , bg, fg, text, mark] = SIGNS[key]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      const badge = (cx: number, high: number) => {
        if (!crest) return
        const wide = high * crest.width / crest.height
        g.drawImage(crest, cx - wide / 2, y + (h - high) / 2, wide, high)
      }
      if (mark === 'left') {
        g.fillStyle = GOLD
        g.fillRect(x + h * 0.25, y, h * 1.15, h)
        badge(x + h * 0.825, h * 0.86)
      }
      if (mark === 'mid') badge(x + w / 2, h * 0.86)
      if (mark === 'ends') for (const cx of [x + h * 0.6, x + w - h * 0.6]) badge(cx, h * 0.86)
      if (text) {
        const shift = mark === 'left' ? h * 0.7 : 0
        // strips are trimmed to the length of their place, so their words keep well inside
        const room = key.startsWith('strip') ? 0.66 : key === 'clothClub' ? 0.72 : mark === 'ends' ? 0.82 : 0.9
        g.fillStyle = fg
        const [face, weight, italic] = LOOKS[key] ?? ['wide', 800]
        g.font = signFont(weight, h * (key.startsWith('cloth') ? 0.5 : 0.62), italic, face)
        fillFit(g, text, x + w / 2 + shift, y + h * 0.54, w * room)
      }
    }
  })
}

/** a printed face, or the slice `from`..`to` of one that is `board` wide for its height: bottom left, bottom right, top right, top left */
export function sign(bag: Bag, key: Sign, a: V, b: V, c: V, d: V, [from, to] = [0, 1], board = SIGNS[key][0] / SIGNS[key][1]) {
  const [x, y, w, h] = CELLS[key]
  const [u0, v0, u1, v1] = trimUv([x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H], w / h, board)
  bag.quad('sign', a, b, c, d, [u0 + (u1 - u0) * from, v0, u0 + (u1 - u0) * to, v1])
}

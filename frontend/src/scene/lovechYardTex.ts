import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'
import type { Bag, V } from './ivayloYardKit'

const W = 1024
const H = 1120
const NAVY = '#1d2a5c'
const VIOLET = '#5a1f55'
const GREEN = '#0f8268'
const ORANGE = '#e8702a'
const WHITE = '#f1f1ee'

const RECTS = {
  p0: [0, 0, 500, 100], p1: [512, 0, 500, 100], p2: [0, 102, 500, 100], p3: [512, 102, 500, 100], p4: [0, 204, 500, 100], p5: [512, 204, 500, 100],
  f0: [0, 306, 380, 100], f1: [390, 306, 380, 100],
  secB: [0, 408, 600, 100], secG: [0, 510, 600, 100], club: [0, 612, 600, 100],
  mast: [800, 306, 220, 800],
} as const
export type Sign = keyof typeof RECTS
export const BOARD_SIGNS: Sign[] = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5']

/** a printed board; `a` is the bottom left and `b` the bottom right as its reader sees it, the height follows the picture */
export function sign(bag: Bag, key: Sign, a: V, b: V) {
  const [x, y, w, h] = RECTS[key]
  const height = Math.hypot(b[0] - a[0], b[2] - a[2]) * h / w
  bag.quad('panel', a, b, [b[0], b[1] + height, b[2]], [a[0], a[1] + height, a[2]], [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H])
}

export function lovechTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const items: [Sign, string, string, string, boolean?][] = [
      ['p0', 'ФК ЛОВЕЧ', NAVY, WHITE, true], ['p1', 'ЛОВЧАЛИИ', ORANGE, WHITE], ['p2', 'ГРАДСКИ СТАДИОН', WHITE, NAVY],
      ['p3', 'ЛОВЕЧ 1921', VIOLET, WHITE, true], ['p4', 'ФК ЛОВЕЧ 1921', WHITE, VIOLET, true], ['p5', 'ЛОВЕЧ', GREEN, WHITE, true],
      ['f0', 'ЛОВЕЧ', GREEN, '#e9e24a', true], ['f1', '1921', '#e9e24a', GREEN, true],
      ['secB', 'СЕКТОР Б', '#14151a', WHITE], ['secG', 'СЕКТОР Г', '#14151a', WHITE],
      // loose orange letters on the grey wall, a crest at each side
      ['club', 'ФК ЛОВЕЧ', '#6c727d', '#ff8d3f', true],
    ]
    for (const [key, label, bg, fg, badge] of items) {
      const [x, y, w, h] = RECTS[key]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      g.fillStyle = fg
      const club = key === 'club'
      g.font = signFont(key.startsWith('sec') || club ? 700 : 800, club ? 66 : 56, false, 'plain')
      g.letterSpacing = club ? '6px' : '0px'
      const mark = badge && crest
      fillFit(g, label, x + w / 2 + (mark && !club ? 40 : 0), y + h / 2 + 3, w - (club ? 220 : mark ? 120 : 40))
      g.letterSpacing = '0px'
      if (mark) g.drawImage(crest, x + 12, y + 10, 80 * crest.width / crest.height, 80)
      if (mark && key === 'club') g.drawImage(crest, x + w - 12 - 80 * crest.width / crest.height, y + 10, 80 * crest.width / crest.height, 80)
    }
    const [x, y, w, h] = RECTS.mast
    g.fillStyle = GREEN
    g.fillRect(x, y, w, h)
    g.fillStyle = WHITE
    // reads from the foot up, the crest under it, as the boards on the masts were lettered
    g.save()
    g.translate(x + w / 2, y + 320)
    g.rotate(-Math.PI / 2)
    g.font = signFont(700, 150, false, 'round')
    fillFit(g, 'ЛОВЕЧ', 0, 0, 560)
    g.restore()
    if (crest) g.drawImage(crest, x + w / 2 - 80 * crest.width / crest.height, y + h - 180, 160 * crest.width / crest.height, 160)
  })
}

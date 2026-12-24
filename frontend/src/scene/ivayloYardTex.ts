import { paint } from './canvasTextures'
import { rng } from '../rng'
import { fillFit, panelUv, signFont } from './signFont'
import { DARK, PURPLE, WHITE } from './ivayloYardKit'

const W = 1024
const H = 512
const RECTS = {
  p0: [0, 0, 500, 100], p1: [512, 0, 500, 100], p2: [0, 102, 500, 100], p3: [512, 102, 500, 100], p4: [0, 204, 500, 100], p5: [512, 204, 500, 100],
  crest: [0, 306, 200, 100], start: [512, 306, 444, 100],
} as const
type Key = keyof typeof RECTS

/** the picture of the `i`th wall panel; `board` is its width / height */
export const panelAt = (i: number, board: number) => panelUv<Key>({ w: W, h: H, rects: RECTS }, ['p0', 'p1', 'p2', 'p3', 'p4', 'p5'], ['crest'], i, board)
export const startUv = () => {
  const [x, y, w, h] = RECTS.start
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

export function panelTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const items: [Key, string, string, string][] = [
      ['p0', 'ЕТЪР', PURPLE, WHITE], ['p1', 'ФК ЕТЪР', WHITE, PURPLE], ['p2', 'ВЕЛИКО ТЪРНОВО', DARK, WHITE],
      ['p3', '1924', WHITE, DARK], ['p4', 'БОЛЯРИТЕ', PURPLE, WHITE], ['p5', 'ЕТЪР 1924', WHITE, PURPLE],
      ['crest', '', WHITE, PURPLE], ['start', 'СТАРТ 97', '#1f63b0', WHITE],
    ]
    for (const [key, label, bg, fg] of items) {
      const [x, y, w, h] = RECTS[key]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      g.fillStyle = fg
      g.font = signFont(800, 62)
      const badge = (key === 'p1' || key === 'p5') && crest
      fillFit(g, label, x + w / 2 + (badge ? 44 : 0), y + h / 2 + 3, w - (badge ? 150 : 50))
      if (badge) g.drawImage(crest, x + 24, y + 10, 80, 80)
      if (key === 'crest' && crest) g.drawImage(crest, x + 58, y + 8, 84, 84)
    }
  })
}

/** pale mottling under the vertex colours of every piece of ground */
export function groundTexture() {
  const rand = rng(1924)
  const t = paint(512, 512, (g) => {
    g.fillStyle = '#e4e4e4'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 900; i++) {
      const [x, y, r, v] = [rand() * 512, rand() * 512, 4 + rand() * 22, rand() < 0.5 ? 170 : 255]
      g.fillStyle = `rgba(${v},${v},${v},0.3)`
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        g.beginPath()
        g.arc(x + dx, y + dy, r, 0, Math.PI * 2)
        g.fill()
      }
    }
  })
  t.repeat.set(1 / 24, 1 / 24)
  return t
}

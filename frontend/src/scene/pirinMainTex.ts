import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const [W, H] = [1024, 1024]
const GREEN = '#0f5a3c'
const LIGHT = '#138a4a'
const WHITE = '#eef0ec'
const RED = '#c8202e'

/** where each picture lies on the sheet, in pixels; each keeps the proportions of the board it hangs on */
const RECTS = {
  b1: [0, 0, 92, 92], b2: [96, 0, 92, 92], b3: [192, 0, 92, 92], b4: [288, 0, 92, 92], b5: [384, 0, 92, 92], b6: [480, 0, 92, 92],
  crest: [576, 0, 96, 96], crestPanel: [672, 0, 160, 120],
  media: [0, 128, 646, 128], road: [0, 260, 528, 128], tv: [532, 260, 448, 112], exit: [0, 392, 448, 64],
  flagCrest: [0, 460, 102, 504], flagBg: [108, 460, 102, 504], flagBlue: [216, 460, 102, 504], flagName: [324, 460, 102, 504], flagYear: [432, 460, 102, 504],
} as const
export type Picture = keyof typeof RECTS

export const uvOf = (key: Picture) => {
  const [x, y, w, h] = RECTS[key]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

export function panelTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const text = (words: string, x: number, y: number, px: number, colour: string, room: number, face: 'tall' | 'plain' = 'tall', weight = 700) => {
      g.font = signFont(weight, px, false, face)
      g.fillStyle = colour
      fillFit(g, words, x, y, room)
    }
    const image = (cx: number, cy: number, h: number) => {
      if (!crest) return
      const w = h * crest.width / crest.height
      g.drawImage(crest, cx - w / 2, cy - h / 2, w, h)
    }
    const board = (key: Picture, back: string, draw: (w: number, h: number) => void) => {
      const [x, y, w, h] = RECTS[key]
      g.save()
      g.translate(x, y)
      g.fillStyle = back
      g.fillRect(0, 0, w, h)
      draw(w, h)
      g.restore()
    }
    for (let i = 1; i <= 6; i++) {
      board(`b${i}` as Picture, WHITE, (w, h) => {
        text('СЕКТОР А', w / 2, h * 0.24, 16, GREEN, w * 0.9, 'plain')
        text('БЛОК', w / 2, h * 0.48, 18, GREEN, w * 0.9, 'plain')
        text(String(i), w / 2, h * 0.76, 36, GREEN, w * 0.9, 'plain', 800)
      })
    }
    board('crest', WHITE, (w, h) => image(w / 2, h / 2, h * 0.92))
    board('crestPanel', WHITE, (w, h) => image(w / 2, h / 2, h * 0.9))
    /** the two little wings painted at both sides of a cabin board's words */
    const wings = (w: number, h: number, gap: number) => {
      g.strokeStyle = WHITE
      g.lineWidth = h * 0.05
      g.lineCap = 'round'
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          g.beginPath()
          g.moveTo(w / 2 + side * gap, h * (0.6 + i * 0.1))
          g.lineTo(w / 2 + side * (gap + h * 0.16), h * (0.36 + i * 0.14))
          g.stroke()
        }
      }
    }
    board('media', GREEN, (w, h) => {
      text('МЕДИИ', w / 2, h / 2, 90, WHITE, w * 0.6)
      wings(w, h, w * 0.3)
    })
    board('road', GREEN, (w, h) => {
      text('ПЪТЯТ КЪМ', w / 2, h * 0.31, 50, WHITE, w * 0.66)
      text('СЛАВАТА', w / 2, h * 0.71, 50, WHITE, w * 0.66)
      wings(w, h, w * 0.37)
    })
    board('tv', GREEN, (w, h) => {
      text('ТЕЛЕВИЗИЯ', w / 2, h / 2, 60, WHITE, w * 0.72)
      wings(w, h, w * 0.39)
    })
    board('exit', GREEN, (w, h) => text('ИЗХОД ИГРАЧИ', w / 2, h / 2, 40, WHITE, w * 0.92))
    /** words running up a flag */
    const up = (words: string, w: number, h: number) => {
      g.translate(w / 2, h / 2)
      g.rotate(-Math.PI / 2)
      text(words, 0, 0, 70, WHITE, h * 0.86, 'plain', 800)
    }
    board('flagCrest', WHITE, (w, h) => {
      for (const y of [0.18, 0.5, 0.82]) image(w / 2, h * y, w * 0.95)
    })
    board('flagBg', WHITE, (w, h) => {
      g.fillStyle = LIGHT
      g.fillRect(w / 3, 0, w / 3, h)
      g.fillStyle = RED
      g.fillRect(w * 2 / 3, 0, w / 3, h)
    })
    board('flagBlue', '#8796a3', (w, h) => {
      g.fillStyle = '#5d6f80'
      g.fillRect(w / 2, 0, w / 2, h)
    })
    board('flagName', GREEN, (w, h) => up('ПИРИН', w, h))
    board('flagYear', GREEN, (w, h) => up('1922', w, h))
  })
}

import { paint } from './canvasTextures'
import { fillFit, fillSpread, signFont, SIGN_CAP } from './signFont'

const [W, H] = [1024, 1024]
const GREEN = '#0a7d4f'
const WHITE = '#eef1ef'
const INK = '#2c3432'

/** where each picture lies on the sheet, in pixels; each keeps the proportions of the board it hangs on */
const RECTS = {
  passage: [0, 0, 512, 256], wreath: [520, 0, 190, 230], plate1: [720, 0, 80, 100], plate2: [810, 0, 80, 100],
  home: [0, 270, 360, 90], away: [370, 270, 360, 90], building: [0, 370, 1024, 100],
  eu: [0, 480, 240, 160], bg: [250, 480, 240, 160], town: [500, 480, 240, 160], crest: [750, 480, 160, 192],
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
    const text = (words: string, x: number, y: number, px: number, colour: string, room: number) => {
      // the club's own letters on the roof are a Futura-like face, so its boards here take it too
      g.font = signFont(700, px, false, 'round')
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
    board('passage', WHITE, (w, h) => {
      image(w / 2, h * 0.4, h * 0.68)
      text('ФК·ХЕБЪР·', w / 2, h * 0.86, 40, '#6d7573', w * 0.9)
    })
    board('wreath', '#9fd6d2', (w, h) => {
      // two branches of gold leaves round the crest
      g.fillStyle = '#b8964a'
      for (const side of [-1, 1]) {
        for (let k = 0; k < 11; k++) {
          const a = Math.PI / 2 + side * (0.25 + k * 0.22)
          const [x, y] = [w / 2 + 80 * Math.cos(a), h * 0.47 + 88 * Math.sin(a)]
          for (const out of [-1, 1]) {
            g.beginPath()
            g.ellipse(x + out * 6 * Math.cos(a), y + out * 6 * Math.sin(a), 11, 4.5, a + Math.PI / 2 - side * out * 0.6, 0, Math.PI * 2)
            g.fill()
          }
        }
      }
      image(w / 2, h * 0.45, h * 0.6)
      text('1918', w / 2, h * 0.92, 24, '#8a6f30', w)
    })
    for (const [key, n] of [['plate1', '1'], ['plate2', '2']] as const) {
      board(key, '#e3c63a', (w, h) => {
        text('БЛОК', w / 2, h * 0.24, 24, INK, w * 0.86)
        text(n, w / 2, h * 0.66, 54, INK, w * 0.8)
      })
    }
    board('home', WHITE, (w, h) => text('ДОМАКИН', w / 2, h / 2, 56, GREEN, w * 0.92))
    board('away', WHITE, (w, h) => text('ГОСТ', w / 2, h / 2, 56, GREEN, w * 0.8))
    board('building', WHITE, (w, h) => text('СТАДИОН „ГЕОРГИ БЕНКОВСКИ“', w / 2, h / 2, 60, GREEN, w * 0.96))
    board('eu', '#163c8c', (w, h) => {
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6
        text('★', w / 2 + 50 * Math.cos(a), h / 2 + 50 * Math.sin(a), 22, '#f0c930', w)
      }
    })
    board('bg', WHITE, (w, h) => {
      g.fillStyle = '#1c8a55'
      g.fillRect(0, h / 3, w, h / 3)
      g.fillStyle = '#c8282f'
      g.fillRect(0, h * 2 / 3, w, h / 3)
    })
    board('town', '#12874c', (w, h) => {
      g.fillStyle = WHITE
      g.fillRect(0, h / 3, w, h / 3)
      image(w / 2, h / 2, h * 0.52)
    })
    board('crest', WHITE, (w, h) => image(w / 2, h / 2, h * 0.92))
  })
}

/** the green letters on the roof's edge, 9.8 m of them with 0.95 m capitals, on a clear ground */
export const LETTERS = { w: 10, h: 1.15 }
export function lettersTexture() {
  const px = 100
  return paint(LETTERS.w * px, LETTERS.h * px, (g) => {
    g.font = signFont(800, 0.84 * px / SIGN_CAP, false, 'round')
    g.textAlign = 'left'
    g.textBaseline = 'alphabetic'
    g.lineJoin = 'round'
    const [x, y, wide] = [0.1 * px, 1.04 * px, 9.8 * px]
    g.strokeStyle = WHITE
    g.lineWidth = 0.17 * px
    // the outline takes the same gaps as the fill
    g.letterSpacing = '0px'
    const words = 'ФК·ХЕБЪР·1918'
    const gap = (wide - g.measureText(words).width) / (words.length - 1)
    g.letterSpacing = `${gap}px`
    g.strokeText(words, x, y)
    g.letterSpacing = '0px'
    g.fillStyle = GREEN
    fillSpread(g, words, x - gap / 2, y, wide)
  })
}

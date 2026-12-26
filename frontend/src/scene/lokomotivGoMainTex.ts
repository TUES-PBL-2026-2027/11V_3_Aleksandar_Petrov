import { paint } from './canvasTextures'
import { fillFit, signFont, SIGN_CAP } from './signFont'

const [W, H] = [2048, 512]

/** where each picture lies on the sheet, in pixels; each keeps the proportions of the board it hangs on */
const RECTS = {
  banner: [0, 0, 2048, 79], // 28.5 x 1.1 m
  slope: [0, 90, 490, 340], // 5.75 x 4 m
  lip: [660, 90, 720, 80], // 3.6 x 0.4 m
  sign: [660, 190, 1320, 110], // 6.6 x 0.55 m
  crest: [660, 310, 120, 120],
} as const
export type Picture = keyof typeof RECTS

export const uvOf = (key: Picture) => {
  const [x, y, w, h] = RECTS[key]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

const INK = '#35363a'
const WHITE = '#eef0ec'
const BLACK = '#1b1b1e'
const YELLOW = '#e0a91c'
const RED = '#bd3533'

/** a football, as printed on the balcony banner and on the club's boards */
export function ball(g: CanvasRenderingContext2D, x: number, y: number, r: number, skin: string, patch: string) {
  g.fillStyle = skin
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = patch
  for (const [d, size] of [[0, 0.36], [0.82, 0.19]]) {
    for (let i = 0; i < (d ? 5 : 1); i++) {
      const a = -Math.PI / 2 + i * Math.PI * 0.4
      g.beginPath()
      for (let k = 0; k < 5; k++) g.lineTo(x + r * (d * Math.cos(a) + size * Math.cos(a + k * Math.PI * 0.4)), y + r * (d * Math.sin(a) + size * Math.sin(a + k * Math.PI * 0.4)))
      g.fill()
    }
  }
}

export function panelTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const text = (words: string, x: number, y: number, cap: number, colour: string, room: number, face: 'condensed' | 'plain' = 'condensed', weight = 800) => {
      g.font = signFont(weight, cap / SIGN_CAP, false, face)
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
      g.beginPath()
      g.rect(0, 0, w, h)
      g.clip()
      g.fillStyle = back
      g.fillRect(0, 0, w, h)
      draw(w, h)
      g.restore()
    }
    board('banner', WHITE, (w, h) => {
      // black and white slanted stripes at both ends
      g.fillStyle = BLACK
      for (const from of [0, w - 190]) {
        for (let x = from + 8; x < from + 180; x += 30) {
          g.beginPath()
          for (const [px, py] of [[x + 14, 0], [x + 28, 0], [x + 14, h], [x, h]]) g.lineTo(px, py)
          g.fill()
        }
      }
      ball(g, w * 0.47, h / 2, h * 0.27, INK, WHITE)
      g.letterSpacing = '9px'
      text('ОФК ЛОКОМОТИВ', (200 + w * 0.47 - 40) / 2, h / 2 + 2, 48, INK, w * 0.47 - 250, 'plain', 700)
      text('ГОРНА ОРЯХОВИЦА', (w * 0.47 + 40 + w - 200) / 2, h / 2 + 2, 48, INK, w * 0.53 - 250, 'plain', 700)
      g.letterSpacing = '0px'
    })
    board('slope', BLACK, (w, h) => text('ЛОКОМОТИВ', w / 2, h / 2, 90, YELLOW, w * 0.9))
    board('lip', YELLOW, (w, h) => text('ЛОКОМОТИВ', w / 2, h / 2 + 1, 50, BLACK, w * 0.92))
    board('sign', RED, (w, h) => {
      image(60, h / 2, h * 0.94)
      text('СТАДИОН ЛОКОМОТИВ', (w + 120) / 2, h / 2 + 2, 66, WHITE, w - 150, 'plain')
    })
    board('crest', WHITE, (w, h) => image(w / 2, h / 2, h * 0.92))
  })
}

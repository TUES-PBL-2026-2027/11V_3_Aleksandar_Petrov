import { paint } from './canvasTextures'
import { fillFit, signFont, SIGN_CAP } from './signFont'

const [W, H] = [2048, 1024]
const RED = '#c8182c'
const BLUE = '#20307f'
const GOLD = '#c9a25a'
const WHITE = '#f1f2ef'

/** where each picture lies on the sheet, in pixels; each keeps the proportions of the board it hangs on */
const RECTS = {
  backLeft: [0, 0, 830, 220], backRight: [840, 0, 830, 220],
  sign: [0, 230, 800, 280], banner: [0, 520, 1020, 96],
  slope: [840, 230, 630, 198], kasa: [1480, 230, 240, 90], vip1: [1760, 230, 180, 60], vip2: [1760, 300, 180, 60],
  crest: [1480, 330, 256, 300],
} as const
export type Picture = keyof typeof RECTS

export const uvOf = (key: Picture) => {
  const [x, y, w, h] = RECTS[key]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

/** a ball as painted on the wall: black ring, pentagon and seams */
function ball(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const at = (a: number, d: number): [number, number] => [x + d * r * Math.cos(a), y + d * r * Math.sin(a)]
  const pentagon = (cx: number, cy: number, size: number, turn: number) => {
    g.beginPath()
    for (let i = 0; i < 5; i++) g.lineTo(cx + size * Math.cos(turn + i * Math.PI * 0.4), cy + size * Math.sin(turn + i * Math.PI * 0.4))
    g.fill()
  }
  g.save()
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = WHITE
  g.fill()
  g.clip()
  g.fillStyle = g.strokeStyle = '#121314'
  g.lineWidth = r * 0.07
  pentagon(x, y, r * 0.34, -Math.PI / 2)
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 0.4
    g.beginPath()
    g.moveTo(...at(a, 0.3))
    g.lineTo(...at(a, 0.8))
    g.stroke()
    pentagon(...at(a, 1.02), r * 0.3, a + Math.PI)
  }
  g.restore()
  g.lineWidth = r * 0.12
  g.beginPath()
  g.arc(x, y, r * 0.94, 0, Math.PI * 2)
  g.stroke()
}

export function panelTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const text = (words: string, x: number, y: number, cap: number, colour: string, room: number, face: 'condensed' | 'serif' = 'condensed', weight = 800) => {
      g.font = signFont(weight, cap / SIGN_CAP, false, face)
      g.fillStyle = colour
      fillFit(g, words, x, y, room)
    }
    const image = (cx: number, cy: number, h: number) => {
      if (!crest) return
      const w = h * crest.width / crest.height
      g.drawImage(crest, cx - w / 2, cy - h / 2, w, h)
    }
    const board = (key: Picture, back: string | null, draw: (w: number, h: number) => void) => {
      const [x, y, w, h] = RECTS[key]
      g.save()
      g.translate(x, y)
      g.beginPath()
      g.rect(0, 0, w, h)
      g.clip()
      if (back) {
        g.fillStyle = back
        g.fillRect(0, 0, w, h)
      }
      draw(w, h)
      g.restore()
    }
    const stripe = (x: number, w: number, h: number) => {
      g.fillStyle = GOLD
      g.beginPath()
      for (const [px, py] of [[x + 30, 0], [x + 30 + w, 0], [x - 30 + w, h], [x - 30, h]]) g.lineTo(px, py)
      g.fill()
    }
    // crest at the tunnel's end of each shelter, seen from the seats
    for (const [key, tunnel] of [['backLeft', 0], ['backRight', 1]] as const) {
      board(key, BLUE, (w, h) => {
        const at = tunnel ? w - 110 : 110
        stripe(at - 70, 140, h)
        image(at, h / 2, h * 0.84)
        const mid = tunnel ? (w - 220) / 2 : (w + 220) / 2
        text('ОБЩИНА ДУПНИЦА', mid, h * 0.4, 46, WHITE, w - 280, 'serif', 700)
        for (let i = 0; i < 7; i++) image(mid - 210 + i * 70, h * 0.77, 50)
      })
    }
    board('slope', BLUE, (w, h) => {
      stripe(w * 0.5, 110, h)
      image(w * 0.5 + 55, h / 2, h * 0.8)
    })
    board('sign', null, (w, h) => {
      // 100 px a metre: red letters over their dark blue shadow, a ball at each side
      for (const [words, y] of [['СТАДИОН', h * 0.27], ['БОНЧУК', h * 0.75]] as const) {
        text(words, w / 2 + 6, y + 6, 92, BLUE, w * 0.62)
        text(words, w / 2, y, 92, RED, w * 0.62)
      }
      ball(g, 75, h / 2, 66)
      ball(g, w - 75, h / 2, 66)
    })
    board('banner', WHITE, (w, h) => {
      const cell = w / 5
      for (let i = 0; i < 5; i++) {
        const red = i % 2 === 0
        g.fillStyle = red ? RED : WHITE
        g.fillRect(i * cell, 0, cell + 1, h)
        image(i * cell + h * 0.55, h / 2, h * 0.82)
        text('МАРЕК', i * cell + h + (cell - h) / 2, h * 0.36, 30, red ? WHITE : RED, cell - h - 8)
        text('1915', i * cell + h + (cell - h) / 2, h * 0.73, 22, red ? WHITE : BLUE, cell - h - 8)
      }
    })
    board('kasa', null, (w, h) => text('КАСА', w / 2, h / 2, 62, WHITE, w * 0.96, 'condensed', 700))
    board('vip1', RED, (w, h) => text('ВИП 1', w / 2, h / 2, 28, WHITE, w * 0.86))
    board('vip2', RED, (w, h) => text('ВИП 2', w / 2, h / 2, 28, WHITE, w * 0.86))
    board('crest', null, (w, h) => image(w / 2, h / 2, Math.min(h * 0.98, crest ? w * 0.98 * crest.height / crest.width : h)))
  })
}

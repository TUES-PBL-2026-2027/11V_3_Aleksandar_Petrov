import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const W = 2048
const ROW = 128
const ROWS = 5
const YELLOW = '#f2bf12'
const BLACK = '#1d1d20'

/** uv bounds [u0, u1, v0, v1] of one row of the atlas */
export const artUv = (row: number, from = 0, to = 1): [number, number, number, number] =>
  [from, to, 1 - (row + 1) / ROWS + 0.002, 1 - row / ROWS - 0.002]
/** rows of the atlas: low panels, three runs of big panels, faded banner */
export const ART = { low: 0, big: [1, 2, 3], banner: 4 }
/** how much of its row each run of big panels fills: they are 2.2 m high and 21 to 26 m long, a full row would be 35 m */
export const BIG_FILL = [0.63, 0.74, 0.6]

function hammers(g: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string, ground: string) {
  g.fillStyle = ground
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = ink
  g.lineWidth = r * 0.1
  g.stroke()
  for (const side of [-1, 1]) {
    g.save()
    g.translate(x, y)
    g.rotate(side * Math.PI / 4)
    g.fillStyle = ink
    g.fillRect(-r * 0.07, -r * 0.6, r * 0.14, r * 1.3)
    g.fillRect(-r * 0.3, -r * 0.62, r * 0.6, r * 0.24)
    g.restore()
  }
}

function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number, colour: string) {
  g.fillStyle = colour
  g.font = signFont(900, size)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  fillFit(g, text, x, y + size * 0.05, width)
}

/** what the fans painted, traced off a photo of the real walls: the murals in three rows, then the wall text; sizes in pixels */
const GRAFFITI = { h: 831, row: 245, mural: 237, text: 96 }
export const muralUv = (row: number, from = 0, to = 1): [number, number, number, number] =>
  [from, to, 1 - (row * GRAFFITI.row + GRAFFITI.mural) / GRAFFITI.h, 1 - row * GRAFFITI.row / GRAFFITI.h]
export const TEXT_UV: [number, number, number, number] = [0, 1, 0.002, GRAFFITI.text / GRAFFITI.h - 0.002]

/** every printed surface of the stands in one texture; the crest joins the big panels once it has loaded */
export function artTexture(crest: HTMLImageElement | null) {
  const t = paint(W, ROW * ROWS, (g) => {
    const panel = (row: number, x: number, width: number, text: string, yellow: boolean) => {
      g.fillStyle = yellow ? YELLOW : BLACK
      g.fillRect(x, row * ROW, width, ROW)
      const ink = yellow ? BLACK : YELLOW
      const lines = width < 400 ? text.split(' ') : [text]
      if (text) return lines.forEach((line, i) => label(g, line, x + width / 2, row * ROW + ROW * (i + 1) / (lines.length + 1), width - 40, lines.length > 1 ? 46 : 62, ink))
      if (crest) g.drawImage(crest, x + width / 2 - 56, row * ROW + 8, 112, 112)
      else hammers(g, x + width / 2, row * ROW + ROW / 2, 52, ink, yellow ? YELLOW : BLACK)
    }
    const row = (at: number, texts: string[], fill = 1) => texts.forEach((text, i) => panel(at, i * W * fill / texts.length, W * fill / texts.length, text, i % 2 === 0))
    row(ART.low, ['МИНЬОР', 'ПЕРНИК', '1919', 'МИНЬОР'])
    row(ART.big[0], ['МИНЬОР', 'ВЪГЛЕН БАНК', '', 'СТРУМА ЕНЕРГИЯ'], BIG_FILL[0])
    row(ART.big[1], ['ПЕРНИК', '1919', 'МИНЬОР ПЕРНИК', ''], BIG_FILL[1])
    row(ART.big[2], ['ЧЕРНО ЗЛАТО', '', 'МИНЬОР', '1919'], BIG_FILL[2])

    // a white cloth gone grey, blotched with old yellow paint
    const banner = ART.banner * ROW
    g.fillStyle = '#dcdad0'
    g.fillRect(0, banner, W, ROW)
    g.save()
    g.beginPath()
    g.rect(0, banner, W, ROW)
    g.clip()
    for (let i = 0; i < 90; i++) {
      const [x, y, r] = [(i * 311) % W, banner + 20 + (i * 29) % 90, 24 + (i * 17) % 40]
      const blot = g.createRadialGradient(x, y, 0, x, y, r)
      blot.addColorStop(0, i % 3 ? 'rgba(150,148,138,0.3)' : 'rgba(232,206,90,0.55)')
      blot.addColorStop(1, 'rgba(220,218,208,0)')
      g.fillStyle = blot
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    g.restore()
  })
  t.wrapS = t.wrapT = 1001
  return t
}

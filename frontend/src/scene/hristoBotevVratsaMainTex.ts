import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const W = 1536
const H = 1157
/** the green cover over the tunnel (5 by 11.57 m) and the sign on the balcony (9.8 by 0.95 m) */
const RECTS = { cover: [0, 0, 500, 1157], house: [516, 0, 990, 96] } as const

export const mainUv = (key: keyof typeof RECTS) => {
  const [x, y, w, h] = RECTS[key]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

// the sign's narrow capitals, traced from p/y10 as strokes on a grid 10 high: width, then the path
const O = 'M3 0C1 0 0 1 0 3V7C0 9 1 10 3 10C5 10 6 9 6 7V3C6 1 5 0 3 0Z'
const GLYPHS: Record<string, [number, string]> = {
  '1': [2.5, 'M0 2L2.5 0V10'], '0': [6, O], 'О': [6, O],
  'Г': [5, 'M0 10V0H5'], 'Д': [7, 'M0 11.5V9H7V11.5M1 9C2 7 2 4 2.2 0H6V9'], 'И': [6, 'M0 0V10L6 0V10'], 'Н': [6, 'M0 0V10M6 0V10M0 5H6'],
  'Б': [5.5, 'M5 0H0V10H3C5 10 5.5 9 5.5 7.3C5.5 5.6 5 4.6 3 4.6H0'], 'Т': [6, 'M0 0H6M3 0V10'], 'Е': [5, 'M5 0H0V10H5M0 4.8H4.5'],
  'В': [5.5, 'M0 0H3C4.6 0 5 1 5 2.4C5 3.8 4.6 4.8 3 4.8H0M3 4.8C5 4.8 5.5 6 5.5 7.4C5.5 9 5 10 3 10H0V0'],
  'Р': [5.5, 'M0 10V0H3C5 0 5.5 1.2 5.5 2.7C5.5 4.3 5 5.4 3 5.4H0'], 'А': [6.5, 'M0 10L3.25 0L6.5 10M1.2 6.6H5.3'],
  'Ц': [6.5, 'M0 0V10H5.6V0M5.6 10H6.8V12'],
}

function traced(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, cap: number) {
  const u = cap / 10
  const width = (c: string) => (c === ' ' ? 3.2 : GLYPHS[c][0]) + 2.2
  let x = cx - ([...text].reduce((sum, c) => sum + width(c), 0) - 2.2) * u / 2
  for (const c of text) {
    if (c !== ' ') {
      g.save()
      g.translate(x, cy - cap / 2)
      g.scale(u, u)
      g.stroke(new Path2D(GLYPHS[c][1]))
      g.restore()
    }
    x += width(c) * u
  }
}

export function mainTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.fillStyle = '#146b41'
    g.fillRect(...RECTS.cover as unknown as [number, number, number, number])
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#f2f1ea'
    if (crest) g.drawImage(crest, 100, 120, 300, 300)
    g.font = signFont(800, 96, false, 'plain')
    for (const [text, y] of [['ФК БОТЕВ', 560], ['ВРАЦА', 690]] as const) fillFit(g, text, 250, y, 440)
    if (crest) g.drawImage(crest, 150, 830, 200, 200)

    const [x, y, w, h] = RECTS.house
    g.fillStyle = '#eeede6'
    g.fillRect(x, y, w, h)
    g.strokeStyle = '#174b38'
    g.lineWidth = 1.5
    g.lineCap = 'square'
    traced(g, '100 ГОДИНИ БОТЕВ ВРАЦА', x + w / 2, y + h / 2 - 3, 44)
    if (crest) for (const cx of [x + 52, x + w - 52]) g.drawImage(crest, cx - 40, y + 8, 80, 80)
  })
}

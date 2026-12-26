import { paint } from './canvasTextures'
import { fillFit, fillSpread, signFont } from './signFont'

const BLUE = '#1d4ed8'
const WHITE = '#e8ecf2'
const TEAL = '#086994'

type Crest = HTMLImageElement | null

function crestAt(g: CanvasRenderingContext2D, crest: Crest, cx: number, cy: number, h: number, alpha = 1, w = crest ? h * crest.naturalWidth / crest.naturalHeight : 0) {
  if (!crest) return
  g.globalAlpha = alpha
  g.drawImage(crest, cx - w / 2, cy - h / 2, w, h)
  g.globalAlpha = 1
}

function words(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, max: number, colour: string) {
  g.fillStyle = colour
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = signFont(700, size, false, 'plain')
  fillFit(g, text, x, y, max)
}

/** the teal front of the main roof, 30.3 x 0.5 m */
const fascia = (crest: Crest) => paint(2048, 34, (g) => {
  g.fillStyle = TEAL
  g.fillRect(0, 0, 2048, 34)
  words(g, 'ФК СПАРТАК ВАРНА', 1024, 18, 27, 460, '#ffffff')
  for (const x of [300, 1750]) crestAt(g, crest, x, 17, 32)
})

/** the cover over the players' tunnel, seen from the pitch: the crest uphill, a pale emblem below, thin grey rays */
const tunnel = (crest: Crest, emblem: Crest) => paint(256, 1200, (g) => {
  g.fillStyle = '#dfe3e6'
  g.fillRect(0, 0, 256, 1200)
  g.strokeStyle = '#8d96a0'
  g.lineWidth = 3
  for (let i = -5; i <= 5; i++) {
    for (const [from, to] of [[0, 190], [1200, 880]]) {
      g.beginPath()
      g.moveTo(128 + i * 12, to)
      g.lineTo(128 + i * 42, from)
      g.stroke()
    }
  }
  // drawn long, as it is painted, so it reads as a shield from the pitch
  crestAt(g, crest, 128, 360, 450, 1, 226)
  g.strokeStyle = '#7b93b8'
  g.strokeRect(24, 590, 208, 270)
  if (emblem) g.drawImage(emblem, 33, 615, 190, 210)
})

/** the crest alone, for the board on the roof and the two doors */
const crestCard = (crest: Crest) => paint(230, 256, (g) => crestAt(g, crest, 115, 128, 250))

/** the low wall behind Соколъ, one repeat is two 2 m panels */
const low = (crest: Crest) => {
  const t = paint(512, 140, (g) => {
    for (const [i, bg, fg] of [[0, BLUE, WHITE], [1, WHITE, BLUE]] as const) {
      g.fillStyle = bg
      g.fillRect(i * 256, 0, 256, 140)
      crestAt(g, crest, i * 256 + 40, 70, 72)
      words(g, i ? 'СОКОЛИТЕ' : 'ВАРНА', i * 256 + 164, 72, 38, 156, fg)
    }
  })
  t.repeat.set(1 / 4, 1 / 1.1)
  return t
}

/** the high banner wall along the street, `length` x 3.4 m: the long line on top, club panels under it */
const high = (crest: Crest, length: number) => {
  const h = 192
  const w = Math.round(h * length / 3.4)
  const t = paint(w, h, (g) => {
    g.fillStyle = BLUE
    g.fillRect(0, 0, w, 96)
    // widely spaced letters over most of the wall
    const line = 'ВИНАГИ ВЕРНИ НА СПАРТАК ВАРНА'
    g.fillStyle = WHITE
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = signFont(700, 100, false, 'condensed')
    fillSpread(g, line, w * 0.49, 50, w * 0.45)
    const panel = w / Math.round(length / 6.5)
    for (let i = 0; i * panel < w - 1; i++) {
      const x = i * panel
      g.fillStyle = i % 2 ? BLUE : WHITE
      g.fillRect(x, 96, panel, 96)
      crestAt(g, crest, x + panel * 0.14, 144, 74)
      words(g, 'ФК СПАРТАК ВАРНА', x + panel * 0.6, 128, 27, panel * 0.68, i % 2 ? WHITE : BLUE)
      words(g, '1918', x + panel * 0.6, 165, 30, panel * 0.68, i % 2 ? WHITE : '#f20000')
      // the long line carries on as panels at both ends
      if (x + panel < w * 0.25 || x > w * 0.74) {
        g.fillStyle = i % 2 ? WHITE : BLUE
        g.fillRect(x, 0, panel, 96)
        crestAt(g, crest, x + panel * 0.16, 48, 70)
        words(g, 'СПАРТАК ВАРНА', x + panel * 0.62, 50, 26, panel * 0.66, i % 2 ? BLUE : WHITE)
      }
    }
  })
  t.repeat.set(1 / length, 1 / 3.4)
  return t
}

const rearSigns = (crest: Crest) => paint(400, 110, (g) => {
  g.fillStyle = '#172750'
  g.fillRect(0, 0, 400, 110)
  g.fillStyle = WHITE
  g.fillRect(7, 53, 386, 4)
  g.beginPath()
  g.arc(200, 55, 37, 0, Math.PI * 2)
  g.fill()
  crestAt(g, crest, 200, 55, 60)
  words(g, 'СПАРТАК', 76, 33, 30, 134, WHITE)
  words(g, 'ВАРНА', 324, 76, 30, 134, WHITE)
})

export const spartakMaps = (crest: Crest, emblem: Crest, wall: number) => ({
  fascia: fascia(crest), tunnel: tunnel(crest, emblem), rearSigns: rearSigns(crest), crest: crestCard(crest), low: low(crest), high: high(crest, wall),
})

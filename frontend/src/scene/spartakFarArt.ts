import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const BLUE = '#1d4ed8'
const WHITE = '#e8ecf2'
const RED = '#f20000'
type G = CanvasRenderingContext2D

function words(g: G, text: string, x: number, y: number, w: number, px: number, color: string, weight = 700) {
  g.fillStyle = color
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = signFont(weight, px, false, 'plain')
  fillFit(g, text, x, y, w)
}
function badge(g: G, crest: HTMLImageElement | null, x: number, y: number, size: number) {
  if (!crest) return
  const w = (size * crest.naturalWidth) / crest.naturalHeight
  g.drawImage(crest, x - w / 2, y - size / 2, w, size)
}

/** panels of `panel` by `height` metres, alternately blue and white; an empty text is the crest */
function strip(texts: string[], panel: number, height: number, crest: HTMLImageElement | null, whiteFirst = false) {
  const px = 160 / height
  const [pw, h] = [Math.round(panel * px), 160]
  const t = paint(pw * texts.length, h, (g) => {
    texts.forEach((text, i) => {
      const white = (i % 2 === 0) === whiteFirst
      const x = i * pw
      g.fillStyle = white ? WHITE : BLUE
      g.fillRect(x, 0, pw, h)
      if (text) words(g, text, x + pw / 2, h * 0.53, pw * 0.86, h * 0.64, white ? BLUE : WHITE)
      else {
        g.fillStyle = WHITE
        g.beginPath()
        g.arc(x + pw / 2, h / 2, h * 0.46, 0, Math.PI * 2)
        g.fill()
        badge(g, crest, x + pw / 2, h / 2, h * 0.8)
      }
      g.fillStyle = 'rgba(0,0,0,0.25)'
      g.fillRect(x, 0, 3, h)
    })
  })
  t.repeat.set(1 / (panel * texts.length), 1 / height)
  return t
}

export const BOARD_PANEL = 3.4
/** the middle of the crest's panel, which has the most free room around it */
export const BOARD_CREST = 2.5
export const boardTexture = (crest: HTMLImageElement | null) => strip(['СПАРТАК', '1918', '', 'ВАРНА'], BOARD_PANEL, 0.85, crest)
/** the eight panels under the front edge of „Козирката“, `width` metres together */
export const fasciaTexture = (crest: HTMLImageElement | null, width: number, height: number) =>
  strip(['СПАРТАК', 'ВАРНА', '1918', '', 'СПАРТАК', 'ВАРНА', '1918', ''], width / 8, height, crest, true)

export function familyTexture(crest: HTMLImageElement | null) {
  const t = paint(1536, 128, (g) => {
    g.fillStyle = '#10276b'
    g.fillRect(0, 0, 1536, 128)
    badge(g, crest, 70, 64, 104)
    words(g, '„СЕМЕЕН СЕКТОР“', 450, 68, 620, 72, WHITE)
    words(g, 'С поглед към бъдещето!', 1150, 68, 720, 60, WHITE)
    g.fillStyle = RED
    g.fillRect(0, 116, 1536, 12)
  })
  t.repeat.set(1 / 13.2, 1 / 1.1)
  return t
}

/** the run of panels on the back fence over the painted steps, ending in the white banner; fitted to `width` metres */
export function backTexture(crest: HTMLImageElement | null, width: number, height: number) {
  const h = 128
  const w = Math.round(h * width / height)
  const t = paint(w, h, (g) => {
    const panels = ['СПАРТАК 1918', '', 'ВАРНА']
    const banner = w * 0.56
    const pw = (w - banner) / panels.length
    panels.forEach((text, i) => {
      g.fillStyle = i === 1 ? WHITE : BLUE
      g.fillRect(i * pw, 0, pw, h)
      if (text) words(g, text, i * pw + pw / 2, 68, pw * 0.88, 66, WHITE)
      else badge(g, crest, i * pw + pw / 2, 64, 112)
    })
    g.fillStyle = WHITE
    g.fillRect(w - banner, 0, banner, h)
    words(g, 'ДО ПОСЛЕДЕН ДЪХ!', w - banner / 2, 68, banner * 0.9, 96, '#122a63', 500)
  })
  t.repeat.set(1 / width, 1 / height)
  return t
}

export function tarpTexture(width: number, height: number) {
  const [w, h] = [1536, Math.round((1536 * height) / width)]
  const t = paint(w, h, (g) => {
    g.fillStyle = '#1743b8'
    g.fillRect(0, 0, w, h)
    // creases of a sheet lying over steps
    for (let y = h / 14; y < h; y += h / 7) {
      g.fillStyle = 'rgba(255,255,255,0.08)'
      g.fillRect(0, y, w, 6)
      g.fillStyle = 'rgba(0,0,0,0.18)'
      g.fillRect(0, y + 6, w, 8)
    }
    words(g, 'СПАРТАК ВАРНА', w / 2, h * 0.53, w * 0.86, h * 0.34, WHITE)
    for (let i = 0; i < 5; i++) {
      words(g, '★', w * (0.3 + i * 0.1), h * 0.2, 100, h * 0.18, WHITE)
      words(g, '★', w * (0.3 + i * 0.1), h * 0.84, 100, h * 0.18, WHITE)
    }
  })
  t.repeat.set(1 / width, 1 / height)
  return t
}

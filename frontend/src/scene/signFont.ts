import '@fontsource-variable/montserrat/wght.css'
import '@fontsource-variable/montserrat/wght-italic.css'

/** the one typeface of every made-up sign, banner and board: shipped with the site, so all devices draw the same letters */
const FAMILY = '"Montserrat Variable", sans-serif'
/** its capitals' height as a fraction of the font size */
export const SIGN_CAP = 0.7

export const signFont = (weight: number, px: number, italic = false) => `${italic ? 'italic ' : ''}${weight} ${px}px ${FAMILY}`

/** canvases are painted once, so the letters have to be there before the scene is. without them a system font is used */
export const signFontReady = () =>
  Promise.all([signFont(800, 40), signFont(800, 40, true)].map((font) => document.fonts.load(font, 'Жа1A'))).catch(() => [])

/** fillText that makes a line too long for `room` smaller; the canvas's own limit would squash the letters */
export function fillFit(g: CanvasRenderingContext2D, text: string, x: number, y: number, room: number) {
  const { font } = g
  const wide = g.measureText(text).width
  if (wide > room) g.font = font.replace(/([\d.]+)px/, (_, px) => `${px * room / wide}px`)
  g.fillText(text, x, y)
  g.font = font
}

/** a line on a long wall: the letters keep their shape and the gaps between them grow until it is `width` wide */
export function fillSpread(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number) {
  g.letterSpacing = '0px'
  const gap = (width - g.measureText(text).width) / (text.length - 1)
  g.letterSpacing = `${gap}px`
  g.fillText(text, x + gap / 2, y)
  g.letterSpacing = '0px'
}

type Uv = [number, number, number, number]
export const distance = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, i) => v - b[i]))
/** the middle part of a picture that fits a narrower board, so nothing on it is squeezed; both sizes are width / height */
export function trimUv([u0, v0, u1, v1]: Uv, picture: number, board: number): Uv {
  const cut = (u1 - u0) * Math.max(0, 1 - board / picture) / 2
  return [u0 + cut, v0, u1 - cut, v1]
}

/** picks the next picture for a board from a sheet: a `short` one where a full one would lose its words */
export function panelUv<K extends string>(sheet: { w: number; h: number; rects: Record<K, readonly [number, number, number, number]> }, full: K[], short: K[], i: number, board: number): Uv {
  const [, , fw, fh] = sheet.rects[full[0]]
  const keys = board < 0.72 * fw / fh ? short : full
  const [x, y, w, h] = sheet.rects[keys[i % keys.length]]
  return trimUv([x / sheet.w, 1 - (y + h) / sheet.h, (x + w) / sheet.w, 1 - y / sheet.h], w / h, board)
}

export interface Lettering { text: string; weight?: number; italic?: boolean }
const lettering = ({ weight = 800, italic }: Lettering) => signFont(weight, 100 / SIGN_CAP, italic)

/** width of a line whose capitals are `cap` tall */
export function lineWidth(g: CanvasRenderingContext2D, line: Lettering, cap: number) {
  g.save()
  g.font = lettering(line)
  const { width } = g.measureText(line.text)
  g.restore()
  return width * cap / 100
}

/** draws a line with capitals `cap` tall, starting on the baseline at x, y; `across` undoes a surface's own stretch */
export function drawLine(g: CanvasRenderingContext2D, line: Lettering, x: number, y: number, cap: number, color: string, across = 1) {
  g.save()
  g.translate(x, y)
  g.scale(cap / 100 * across, cap / 100)
  g.font = lettering(line)
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.fillStyle = color
  g.fillText(line.text, 0, 0)
  g.restore()
}

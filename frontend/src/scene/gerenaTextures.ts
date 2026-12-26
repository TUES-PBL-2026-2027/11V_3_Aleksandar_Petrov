import { paint } from './canvasTextures'
import { fillFit, type Lettering, signFont } from './signFont'

/** the whole crest inside a box of the given size centred on x, y */
export function crest(g: CanvasRenderingContext2D, logo: HTMLImageElement, x: number, y: number, size: number) {
  const scale = Math.min(size / logo.naturalHeight, size / logo.naturalWidth)
  const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
  g.drawImage(logo, x - w / 2, y - h / 2, w, h)
}

/** a blue banner with the crest on a white disc, for the front wall of the old stand */
export function bannerTexture(logo: HTMLImageElement | null, aspect = 3) {
  const [w, h] = [256 * aspect, 256]
  return paint(w, h, (g) => {
    const fill = g.createLinearGradient(0, 0, 0, h)
    fill.addColorStop(0, '#2149ad')
    fill.addColorStop(1, '#183a8c')
    g.fillStyle = fill
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#eef0f2'
    g.lineWidth = 6
    g.strokeRect(10, 10, w - 20, h - 20)
    if (!logo) return
    g.fillStyle = '#f1eee8'
    g.beginPath()
    g.arc(w / 2, h / 2, 96, 0, Math.PI * 2)
    g.fill()
    crest(g, logo, w / 2, h / 2, 138)
  })
}

/** the white square in the middle of a corner sheet */
export function crestCardTexture(logo: HTMLImageElement | null) {
  return paint(512, 512, (g) => {
    g.fillStyle = '#f1eee8'
    g.fillRect(0, 0, 512, 512)
    if (logo) crest(g, logo, 256, 256, 440)
  })
}

/** plain club-blue hoarding with the crest once per repeat; a repeat is `tile` metres wide and `height` metres tall */
export function hoardingTexture(logo: HTMLImageElement | null, tile: number, height: number, blue: string) {
  const [w, h] = [Math.round((256 * tile) / height), 256]
  const t = paint(w, h, (g) => {
    g.fillStyle = blue
    g.fillRect(0, 0, w, h)
    if (!logo) return
    const size = h * 0.74
    g.drawImage(logo, (w - size) / 2, (h - size) / 2, size, size)
  })
  t.repeat.set(1 / tile, 1 / height)
  return t
}

/** a centred line with its middle at x, y; `size` is the font size in pixels */
export function words(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, room: number, color: string, { weight = 800, italic = false, face = 'plain' }: Omit<Lettering, 'text'> = {}) {
  g.font = signFont(weight, size, italic, face)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = color
  fillFit(g, text, x, y, room)
}

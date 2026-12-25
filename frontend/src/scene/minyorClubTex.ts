import { rng } from '../rng'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const YELLOW = '#f2bf12'
const BLACK = '#1d1d20'
const W = 2048
const H = 1024

/** pixel rectangles of the one picture every banner is cut from */
const RECTS = {
  history: [0, 0, 1024, 252], sponsor: [1024, 0, 1024, 252], crest: [0, 256, 320, 252], stripes: [320, 256, 320, 252],
  name: [640, 256, 1408, 56], fence0: [0, 512, 512, 252], fence1: [512, 512, 512, 252], fence2: [1024, 512, 512, 252], fence3: [1536, 512, 512, 252],
  shelter: [0, 768, 1024, 250],
}
export const uvOf = (name: keyof typeof RECTS): [number, number, number, number] => {
  const [x, y, w, h] = RECTS[name]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

export function bannerTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    const fill = ([x, y, w, h]: number[], color: string) => { g.fillStyle = color; g.fillRect(x, y, w, h) }
    const text = (s: string, x: number, y: number, px: number, color: string, room: number) => {
      g.fillStyle = color
      g.font = signFont(800, px)
      fillFit(g, s, x, y, room)
    }
    const hammers = (x: number, y: number, size: number, color: string) => {
      for (const side of [-1, 1]) {
        g.save()
        g.translate(x, y)
        g.rotate(side * Math.PI / 4)
        g.fillStyle = color
        g.fillRect(-size * 0.06, -size * 0.45, size * 0.12, size)
        g.fillRect(-size * 0.25, -size * 0.55, size * 0.5, size * 0.2)
        g.restore()
      }
    }
    const badge = (x: number, y: number, size: number) => {
      if (crest) g.drawImage(crest, x - size / 2, y - size / 2, size, size)
    }
    for (const [name, rect] of Object.entries(RECTS)) fill(rect, name === 'shelter' || name === 'sponsor' || name === 'name' || name === 'fence1' || name === 'fence3' ? YELLOW : BLACK)

    hammers(130, 126, 170, YELLOW)
    g.textAlign = 'left'
    text('МИНЬОР', 260, 70, 108, '#f4f1e6', 720)
    text('ИСТОРИЯ И ТРАДИЦИИ', 262, 150, 54, '#f4f1e6', 720)
    text('ОТ 1919 ГОДИНА', 262, 212, 54, '#f4f1e6', 720)
    g.textAlign = 'center'
    text('РУДНИЧАР', 1536, 105, 160, BLACK, 940)
    text('ПЕРНИШКА МИНЕРАЛНА ВОДА', 1536, 210, 46, BLACK, 940)
    badge(160, 382, 220)
    for (let i = 0; i < 5; i += 2) fill([320 + i * 64, 256, 64, 252], '#e9e4cf')
    text('МИНЬОР ПЕРНИК', 1344, 286, 46, BLACK, 900)
    badge(1010, 284, 52)
    badge(1678, 284, 52)
    text('МИНЬОР', 256, 638, 120, YELLOW, 360)
    text('ПЕРНИК', 768, 638, 120, BLACK, 360)
    hammers(1280, 640, 190, YELLOW)
    text('1919', 1792, 638, 150, BLACK, 360)
    text('ОБЩИНА', 400, 845, 104, BLACK, 620)
    text('ПЕРНИК', 400, 948, 104, BLACK, 620)
    badge(860, 893, 200)
  })
}

/** mottled ground: a base colour with soft blots of the others and fine grain */
export function mottled(base: string, blots: string[], count: number, radius: number, seed: number) {
  const rand = rng(seed)
  return paint(1024, 640, (g) => {
    g.fillStyle = base
    g.fillRect(0, 0, 1024, 640)
    for (let i = 0; i < count; i++) {
      const [x, y, r] = [rand() * 1024, rand() * 640, radius * (0.3 + rand())]
      const color = blots[Math.floor(rand() * blots.length)]
      const blot = g.createRadialGradient(x, y, 0, x, y, r)
      blot.addColorStop(0, `${color}99`)
      blot.addColorStop(1, `${color}00`)
      g.fillStyle = blot
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    const px = g.getImageData(0, 0, 1024, 640)
    for (let i = 0; i < px.data.length; i += 4) {
      const n = (rand() - 0.5) * 18
      px.data[i] += n
      px.data[i + 1] += n
      px.data[i + 2] += n
    }
    g.putImageData(px, 0, 0)
  })
}

/** mowing stripes, one light and one dark per repeat */
export const stripeTexture = () => paint(512, 512, (g) => {
  const rand = rng(7)
  for (const [x, hue] of [[0, 94], [256, 98]]) {
    g.fillStyle = `hsl(${hue} 46% ${x ? 33 : 41}%)`
    g.fillRect(x, 0, 256, 512)
  }
  // short blades
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = `hsla(${84 + rand() * 24} 45% ${18 + rand() * 40}% / 0.3)`
    g.fillRect(rand() * 512, rand() * 512, 1.5, 3 + rand() * 5)
  }
})

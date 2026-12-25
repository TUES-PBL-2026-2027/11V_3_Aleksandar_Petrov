import { CanvasTexture, ClampToEdgeWrapping, RepeatWrapping, SRGBColorSpace } from 'three'
import { COLORS } from '../colors'
import type { Match } from '../match'
import { rng } from '../rng'
import { signFont } from './signFont'

export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!)
  const t = new CanvasTexture(cv)
  if (srgb) t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.anisotropy = 8
  return t
}

/** sets how many metres of the surface one texture repeat covers */
function metres<T extends CanvasTexture>(t: T, across: number, up: number) {
  t.repeat.set(1 / across, 1 / up)
  return t
}

// metres of one club panel and its height
export const PANELS = { unit: 7.2, height: 2.7 }

/** the club mark: a white Cyrillic Л drawn as one stroke */
export function drawMark(g: CanvasRenderingContext2D, cx: number, cy: number, h: number, colour = '#ffffff') {
  g.strokeStyle = colour
  g.lineWidth = h * 0.2
  g.lineJoin = 'miter'
  g.lineCap = 'butt'
  g.beginPath()
  g.moveTo(cx - h * 0.42, cy + h * 0.5)
  g.lineTo(cx - h * 0.02, cy - h * 0.5)
  g.lineTo(cx + h * 0.4, cy - h * 0.5)
  g.lineTo(cx + h * 0.4, cy + h * 0.5)
  g.stroke()
}

/** the club's own boards: the full crest on panels in its colour, no advertising */
export function clubBoardTexture(height: number, panel: string, logo: HTMLImageElement | null) {
  const px = 95
  const tile = PANELS.unit * 2
  const t = paint(Math.round(tile * px), Math.round(PANELS.height * px), (g) => {
    g.fillStyle = '#040a1c'
    g.fillRect(0, 0, g.canvas.width, g.canvas.height)
    for (let k = 0; k < 2; k++) {
      const x = k * PANELS.unit * px
      g.fillStyle = panel
      g.fillRect(x + 0.2 * px, 0.4 * px, (PANELS.unit - 0.4) * px, 1.85 * px)
      if (!logo) continue
      const scale = Math.min((1.6 * px) / logo.naturalHeight, (1.6 * px) / logo.naturalWidth)
      const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
      g.drawImage(logo, x + (PANELS.unit * px - w) / 2, 1.325 * px - h / 2, w, h)
    }
  })
  const across = (tile * height) / PANELS.height
  return { tex: metres(t, across, height), tile: across }
}

const SCREEN_ROWS = 448

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const shade = (c: number[], k: number) => `rgb(${c.map((x) => Math.min(255, Math.round(x * k))).join(',')})`
const mix = (a: string, b: string, k: number) => `rgb(${rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * k)).join(',')})`

// LED pixel pitch of the video screen texture, in texels
const PIXEL = 4

/** the home crest, the score and the visitors' crest on a dark club-coloured glow, the match time below, for a screen of `width` by `height` metres */
export function scoreScreen(accent = COLORS.free, width: number, height: number) {
  const cv = document.createElement('canvas')
  cv.width = Math.round(SCREEN_ROWS * width / height)
  cv.height = SCREEN_ROWS
  const g = cv.getContext('2d')!
  const tex = new CanvasTexture(cv)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  const { width: w, height: h } = cv
  /** centred on `y`; every digit gets the same cell */
  const digits = (text: string, y: number, px: number) => {
    g.font = signFont(800, px)
    const cell = (ch: string) => px * (ch === ':' ? 0.47 : 0.78)
    let x = (w - [...text].reduce((sum, ch) => sum + cell(ch), 0)) / 2
    for (const ch of text) {
      g.fillText(ch, x + cell(ch) / 2, y)
      x += cell(ch)
    }
  }
  const draw = (home: HTMLImageElement | null, away: HTMLImageElement | null, { score, time }: Match) => {
    const glow = g.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, w * 0.62)
    glow.addColorStop(0, mix(accent, COLORS.ground, 0.08))
    glow.addColorStop(0.6, mix(accent, COLORS.ground, 0.5))
    glow.addColorStop(1, mix(accent, COLORS.ground, 0.85))
    g.fillStyle = glow
    g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(0,0,0,0.3)'
    for (let x = 0; x < w; x += PIXEL) g.fillRect(x, 0, 1, h)
    for (let y = 0; y < h; y += PIXEL) g.fillRect(0, y, w, 1)
    const middle = h * 0.42
    for (const [crest, x] of [[home, 0.19], [away, 0.81]] as const) {
      if (!crest) continue
      const scale = Math.min((h * 0.62) / crest.naturalHeight, (w * 0.3) / crest.naturalWidth)
      const [cw, ch] = [crest.naturalWidth * scale, crest.naturalHeight * scale]
      g.drawImage(crest, w * x - cw / 2, middle - ch / 2, cw, ch)
    }
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    digits(score.join(':'), middle, Math.min(h * 0.34, w * 0.13))
    digits(time, h * 0.88, h * 0.12)
    tex.needsUpdate = true
  }
  return { tex, draw }
}

// warm interior behind dark glass: four bays per repeat, each a little different
export const GLASS_BAY = 2.2
export function glassTexture(height: number) {
  const rand = rng(77)
  const bays = 4
  const t = paint(bays * 192, 192, (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#030201'
    g.fillRect(0, 0, w, h)
    for (let k = 0; k < bays; k++) {
      const x = (k * w) / bays
      const glow = 0.55 + rand() * 0.45
      const fill = g.createLinearGradient(0, 0, 0, h)
      fill.addColorStop(0, `rgba(255, 214, 150, ${glow})`)
      fill.addColorStop(0.16, `rgba(222, 150, 80, ${glow * 0.7})`)
      fill.addColorStop(0.7, `rgba(110, 62, 28, ${glow * 0.5})`)
      fill.addColorStop(1, 'rgba(20, 10, 4, 0.9)')
      g.fillStyle = fill
      g.fillRect(x + 4, 4, w / bays - 8, h - 8)
      for (const at of [0.2, 0.5, 0.8]) {
        const [cx, cy] = [x + (w / bays) * at, h * 0.1]
        const spot = g.createRadialGradient(cx, cy, 0, cx, cy, 26)
        spot.addColorStop(0, 'rgba(255,240,205,0.95)')
        spot.addColorStop(1, 'rgba(255,240,205,0)')
        g.fillStyle = spot
        g.fillRect(cx - 26, cy - 26, 52, 52)
      }
    }
  })
  return metres(t, bays * GLASS_BAY, height)
}

// broad weathering runs parallel to the ribs and wraps at the tile edges
function sheetWeather(g: CanvasRenderingContext2D, x: number, width: number, rand: ReturnType<typeof rng>) {
  const edge = 0.018 + rand() * 0.018
  const weather = g.createLinearGradient(x, 0, x + width, 0)
  for (const [at, opacity] of [[0, edge], [0.26, rand() * 0.036], [0.62, rand() * 0.036], [1, edge]]) {
    weather.addColorStop(at, `rgba(0,0,0,${opacity})`)
  }
  g.fillStyle = weather
  g.fillRect(x, 0, width, g.canvas.height)
}

/** trapezoid sheeting with ribs across the tile and a lapped joint every SHEET metres */
export const RIB = 0.34
const SHEET = 6
export function ribTexture() {
  const t = paint(64, 64, (g) => {
    const { width: w, height: h } = g.canvas
    const rib = g.createLinearGradient(0, 0, w, 0)
    for (const [at, v] of [[0, 0.82], [0.09, 0.82], [0.22, 0.91], [0.28, 1], [0.34, 0.95], [0.78, 0.94], [0.91, 0.87], [1, 0.82]]) {
      const c = Math.round(v * 255)
      rib.addColorStop(at, `rgb(${c},${c},${c})`)
    }
    g.fillStyle = rib
    g.fillRect(0, 0, w, h)
    sheetWeather(g, 0, w, rng(37))
    g.fillStyle = 'rgba(0,0,0,0.12)'
    g.fillRect(0, 0, w, 2)
    g.fillRect(0, h - 1, w, 1)
    g.fillStyle = 'rgba(255,255,255,0.12)'
    g.fillRect(0, 2, w, 2)
  })
  return metres(t, RIB, SHEET)
}

// translucent roof strip: pale louvred panels in a dark frame
export const PANEL = { across: 5.5, up: 2.7 }
export function panelTexture() {
  const t = paint(128, 128, (g) => {
    g.fillStyle = '#d4dce4'
    g.fillRect(0, 0, 128, 128)
    for (let k = 0; k < 9; k++) {
      g.fillStyle = 'rgba(255,255,255,0.4)'
      g.fillRect(3, 6 + k * 13.5, 125, 4)
      g.fillStyle = 'rgba(70,82,96,0.45)'
      g.fillRect(3, 10 + k * 13.5, 125, 3)
    }
    g.fillStyle = '#4f5964'
    g.fillRect(0, 0, 128, 5)
    g.fillRect(0, 0, 5, 128)
  })
  return metres(t, PANEL.across, PANEL.up)
}

/** light-grey roof sheeting seen from above: standing seams down the slope, a cross joint every LEAF.up metres */
export const LEAF = { across: 4.8, up: 9 }
export function deckTopTexture() {
  const t = paint(256, 128, (g) => {
    const rand = rng(31)
    const { width: w, height: h } = g.canvas
    const panelWidth = w / 4
    for (let k = 0; k < 4; k++) {
      const x = k * panelWidth
      const v = 204 + Math.round(rand() * 17)
      g.fillStyle = `rgb(${v},${v + 3},${v + 8})`
      g.fillRect(x, 0, panelWidth, h)
      sheetWeather(g, x, panelWidth, rand)
      g.fillStyle = 'rgba(0,0,0,0.12)'
      g.fillRect(x, 0, 3, h)
      g.fillRect(x + panelWidth - 1, 0, 1, h)
      g.fillStyle = 'rgba(255,255,255,0.28)'
      g.fillRect(x + 3, 0, 3, h)
    }
    g.fillStyle = 'rgba(0,0,0,0.12)'
    g.fillRect(0, 0, w, 2)
    g.fillRect(0, h - 1, w, 1)
  })
  return metres(t, LEAF.across, LEAF.up)
}

/** reads the second uv set of a roof sheet: metres along the ring, and 0 at the opening to 1 at the outer edge across */
function onEdgeUv(t: CanvasTexture, bay: number) {
  t.channel = 1
  t.wrapT = ClampToEdgeWrapping
  t.repeat.set(1 / bay, 1)
  return t
}

/**
 * the glazed strip along the opening seen from above: pale louvred panels in dark frames, braced with an X in every third one.
 * the emissive map keeps the strip lit from the stands below and tints it with the LED row on its outer edge
 */
export const STRIP_PANEL = 5.5
export function stripTopTextures(glow: string) {
  const [pw, h, panels, bars] = [128, 128, 3, 10]
  const red = rgb(glow)
  const pale = [158, 164, 174]
  const draw = (face: (b: number) => string, line: string, base: string) => paint(pw * panels, h, (g) => {
    g.fillStyle = base
    g.fillRect(0, 0, pw * panels, h)
    for (let p = 0; p < panels; p++) {
      const x = p * pw
      for (let b = 0; b < bars; b++) {
        g.fillStyle = face(b)
        g.fillRect(x, (b * h) / bars, pw, h / bars - 2)
      }
      g.strokeStyle = line
      g.fillStyle = line
      g.fillRect(x, 0, 4, h)
      g.fillRect(x, 0, pw, 3)
      g.fillRect(x, h - 3, pw, 3)
      if (p === 1) {
        g.lineWidth = 4
        g.beginPath()
        g.moveTo(x, 0)
        g.lineTo(x + pw, h)
        g.moveTo(x + pw, 0)
        g.lineTo(x, h)
        g.stroke()
      }
    }
  })
  const map = draw((b) => (b % 2 ? '#c9d1d9' : '#dce2e8'), '#434a54', '#8b949e')
  const emissive = draw((b) => {
    const v = 1 - (b + 0.5) / bars
    const t = Math.min(1, Math.max(0, (v - 0.45) / 0.55)) ** 1.5
    const c = pale.map((x, i) => x + (red[i] * 1.1 - x) * t)
    return shade(c, 0.82 + 0.18 * (b % 2))
  }, '#20252b', '#000')
  for (const t of [map, emissive]) onEdgeUv(t, STRIP_PANEL * panels)
  return { map, emissive }
}

/** horizontal louvres on the faces of the roof plant enclosures, one repeat per face */
export function louvreTexture() {
  return paint(32, 64, (g) => {
    g.fillStyle = '#c4cad2'
    g.fillRect(0, 0, 32, 64)
    for (let k = 0; k < 7; k++) {
      g.fillStyle = '#8d949c'
      g.fillRect(0, k * 8 + 5, 32, 2)
    }
  })
}

/** the club crest on a white disc with a thin red ring, for the facade above the main entrance */
export function crestTexture(logo: HTMLImageElement, ring: string) {
  return paint(512, 512, (g) => {
    g.fillStyle = '#f1eee8'
    g.beginPath()
    g.arc(256, 256, 250, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = ring
    g.lineWidth = 12
    g.beginPath()
    g.arc(256, 256, 232, 0, Math.PI * 2)
    g.stroke()
    const scale = Math.min(330 / logo.naturalHeight, 330 / logo.naturalWidth)
    const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
    g.drawImage(logo, 256 - w / 2, 256 - h / 2, w, h)
  })
}

/** diamond wire mesh on a transparent ground, one repeat per cell */
export const MESH_CELL = 0.12
export function meshTexture(cell?: [width: number, height: number]) {
  const t = paint(64, 64, (g) => {
    g.strokeStyle = '#ffffff'
    g.lineWidth = 6
    g.beginPath()
    if (cell) {
      g.moveTo(32, 0)
      g.lineTo(32, 64)
      g.moveTo(0, 32)
      g.lineTo(64, 32)
    } else {
      g.moveTo(0, 0)
      g.lineTo(64, 64)
      g.moveTo(64, 0)
      g.lineTo(0, 64)
    }
    g.stroke()
  })
  return metres(t, ...(cell ?? [MESH_CELL, MESH_CELL]))
}

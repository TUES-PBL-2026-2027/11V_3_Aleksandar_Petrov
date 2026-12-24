import { RepeatWrapping } from 'three'
import { rng } from '../rng'
import { paint } from './canvasTextures'
import { drawLine, type Lettering, lineWidth } from './signFont'
import { CTR_Z, NORTH_X, R_IN, SOUTH_X, TRACK_UV } from './druzhbaYardKit'

const CLUB: Lettering = { text: 'ДОБРУДЖА', italic: true }
const TOWN: Lettering = { text: 'ДОБРИЧ', italic: true }
const YEAR: Lettering = { text: '1919', italic: true }
const SMALL: Lettering = { text: 'ПРОФЕСИОНАЛЕН ФУТБОЛЕН КЛУБ · 1919', weight: 500, italic: true }

const GREEN = '#167042'
const DARK_GREEN = '#0e4d2d'
const YELLOW = '#e9bd1c'
const WHITE = '#eff1ea'

const W = 1024
const H = 1024

// atlas rectangles for pitch-side boards, front-fence boards and shelter backs
const RECTS = {
  p0: [0, 0, 512, 128],
  p1: [512, 0, 512, 128],
  p2: [0, 128, 512, 128],
  p3: [512, 128, 512, 128],
  p4: [0, 256, 512, 128],
  p5: [512, 256, 512, 128],
  f0: [0, 384, 512, 128],
  f1: [512, 384, 512, 128],
  f2: [0, 512, 512, 128],
  f3: [512, 512, 512, 128],
  shelter: [0, 648, 1024, 169],
  shelterCrest: [0, 824, 320, 196],
} as const

export type BoardKey = keyof typeof RECTS
export const PITCH_BOARDS: BoardKey[] = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5']
export const FENCE_BOARDS: BoardKey[] = ['f0', 'f1', 'f2', 'f3']

export const uvOf = (key: BoardKey): [number, number, number, number] => {
  const [x, y, w, h] = RECTS[key]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

export function boardTexture(crest: HTMLImageElement | null) {
  return paint(W * 2, H * 2, (g) => {
    g.scale(2, 2)
    const badge = (x: number, y: number, size: number) => {
      if (crest) g.drawImage(crest, x - size / 2, y - size / 2, size, size)
    }
    /** a plain printed board: words in a row, centred, with the crest in front of them where asked */
    const board = (key: BoardKey, bg: string, fg: string, words: Lettering[], cap: number, logo = false) => {
      const [x, y, w, h] = RECTS[key]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      const gap = cap * 0.55
      const badgeWidth = logo ? 92 + gap : 0
      let at = x + (w - badgeWidth - words.reduce((sum, word) => sum + lineWidth(g, word, cap), 0) - gap * (words.length - 1)) / 2
      if (logo) badge(at + 46, y + h / 2, 92)
      at += badgeWidth
      for (const word of words) {
        drawLine(g, word, at, y + (h + cap) / 2, cap, fg)
        at += lineWidth(g, word, cap) + gap
      }
    }

    board('p0', YELLOW, DARK_GREEN, [CLUB], 44)
    board('p1', GREEN, WHITE, [TOWN], 48)
    board('p2', WHITE, DARK_GREEN, [CLUB], 34, true)
    board('p3', DARK_GREEN, YELLOW, [YEAR], 60, true)
    board('p4', YELLOW, DARK_GREEN, [TOWN, YEAR], 42)
    board('p5', GREEN, YELLOW, [CLUB], 44)

    board('f0', YELLOW, DARK_GREEN, [CLUB], 44)
    board('f1', DARK_GREEN, WHITE, [TOWN, YEAR], 42)
    board('f2', WHITE, GREEN, [CLUB], 34, true)
    board('f3', GREEN, WHITE, [CLUB], 44)

    const [sx, sy, sw, sh] = RECTS.shelter
    g.fillStyle = '#12462b'
    g.fillRect(sx, sy, sw, sh)
    const cap = 58
    const width = lineWidth(g, CLUB, cap)
    drawLine(g, CLUB, sx + (sw - width) / 2 + 70, sy + (sh + cap) / 2, cap, WHITE)
    badge(sx + (sw - width) / 2 - 20, sy + sh / 2, 120)
    // the short one for the officials has room for the crest only
    const [cx, cy, cw, ch] = RECTS.shelterCrest
    g.fillStyle = '#12462b'
    g.fillRect(cx, cy, cw, ch)
    badge(cx + cw / 2, cy + ch / 2, 140)
  })
}

/** the covers lie almost flat, so letters of normal width look flattened from the pitch */
const NARROW = 0.76
/** the curve covers in metres: from the walkway to the rim, and along the terrace (the plain one repeats) */
export const TARP = { height: 11.7, green: 43, plain: 25.4 }
const TARP_PX = 60

/** what makes it cloth: it sags between the benches under it, is sewn from strips and has some dirt and creases */
function cloth(g: CanvasRenderingContext2D, seed: number) {
  const { width: w, height: h } = g.canvas
  const rand = rng(seed)
  const rows = 15
  const step = h / rows
  const cell = 12
  const waves = Array.from({ length: rows + 1 }, () => [rand() * 6, rand() * 6, 0.55 + rand() * 0.45])
  for (let r = 0; r <= rows; r++) {
    const [p1, p2, depth] = waves[r]
    for (let x = 0; x < w; x += cell) {
      // whole turns across the canvas, so a repeated cover has no visible joint
      const t = x / w * Math.PI * 2
      const wave = Math.sin(t * 3 + p1) * 0.5 + Math.sin(t * 8 + p2) * 0.5
      const y = r * step + wave * step * 0.16
      const force = depth * (0.65 + 0.35 * Math.sin(t * 5 + p2))
      const fold = g.createLinearGradient(0, y, 0, y + step)
      fold.addColorStop(0, `rgba(255,255,255,${0.17 * force})`)
      fold.addColorStop(0.2, 'rgba(255,255,255,0)')
      fold.addColorStop(0.45, 'rgba(8,20,12,0)')
      fold.addColorStop(0.86, `rgba(8,20,12,${0.25 * force})`)
      fold.addColorStop(1, 'rgba(8,20,12,0)')
      g.fillStyle = fold
      g.fillRect(x, y, cell, step)
    }
  }
  const strips = Math.round(w / TARP_PX / 4.2)
  for (let i = 0; i < strips; i++) {
    const x = (i + 0.5) * w / strips
    g.fillStyle = 'rgba(8,20,12,0.16)'
    g.fillRect(x, 0, 2, h)
    g.fillStyle = 'rgba(255,255,255,0.1)'
    g.fillRect(x + 2, 0, 3, h)
  }
  for (let i = 0; i < 90; i++) {
    const [x, y, a] = [rand() * w, rand() * h, (rand() - 0.5) * 1.1]
    const len = 20 + rand() * 70
    g.strokeStyle = rand() < 0.5 ? 'rgba(8,20,12,0.09)' : 'rgba(255,255,255,0.09)'
    g.lineWidth = 1.5 + rand() * 3
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + len / 2, y + a * 22, x + len * Math.cos(a), y + len * Math.sin(a))
    g.stroke()
  }
}

/** a cover drawn in metres from its upper left corner */
const cover = (length: number, seed: number, draw: (g: CanvasRenderingContext2D) => void) =>
  paint(Math.round(length * TARP_PX), Math.round(TARP.height * TARP_PX), (g) => {
    g.save()
    g.scale(TARP_PX, TARP_PX)
    draw(g)
    g.restore()
    cloth(g, seed)
  })

/** north-east curve: green cloth with white splashes at both ends, a big round badge and the name in two lines */
export const greenTarp = (crest: HTMLImageElement | null) => cover(TARP.green, 41, (g) => {
  const { green: w, height: h } = TARP
  const green = '#2f8f3a'
  const white = '#e6e9e2'
  g.fillStyle = green
  g.fillRect(0, 0, w, h)
  const dot = (x: number, y: number, r: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, y, r * 1.12, r, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = white
  g.fill(new Path2D(`M0 ${h}V5.6C1.6 5.2 2.2 6.6 2 7.8C1.8 9.2 3.4 9.4 4.4 8.6C5.6 7.7 6.8 8.6 6.3 9.8C5.9 10.8 7.6 10.6 8.4 ${h}Z`))
  g.fill(new Path2D(`M${w} 0H31.6C31 1.6 32.2 2.8 33.8 2.6C35.6 2.4 36.6 3.4 36 4.8C35.3 6.4 36.4 7.2 38 6.6C39.8 6 40.6 7.4 39.8 8.8C39 10.2 40.4 11 41 ${h}H${w}Z`))
  dot(3.6, 3, 1, white)
  dot(6.2, 5.7, 0.55, white)
  dot(30.4, 3.6, 0.55, white)
  dot(33.9, 6.4, 0.95, white)
  dot(37.6, 9.2, 0.6, white)
  dot(38.6, 3.3, 0.7, green)
  if (crest) g.drawImage(crest, 8.6, 1.5, 7.2, 8.4)
  drawLine(g, { text: 'ПФК' }, 17.8, 4.3, 2.5, white, NARROW)
  drawLine(g, { text: CLUB.text }, 17.8, 7.9, 2.5 * 0.68, white, NARROW)
  drawLine(g, SMALL, 17.9, 9.4, 0.5, white, NARROW)
})

/** the other two covered curves: one colour, the name large and slanted, one small line under it */
export const plainTarp = () => cover(TARP.plain, 87, (g) => {
  const { plain: w, height: h } = TARP
  const cap = 2.7
  const x = (w - lineWidth(g, CLUB, cap) * NARROW) / 2
  const ink = '#17402a'
  g.fillStyle = '#d9b02c'
  g.fillRect(0, 0, w, h)
  drawLine(g, CLUB, x, 6.2, cap, ink, NARROW)
  drawLine(g, SMALL, x + 3.4, 8.3, 0.66, ink, NARROW)
})

// simple deterministic 2d value noise for natural earth/cinder variation
const hash2 = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const vnoise = (x: number, y: number) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash2(ix, iy)
  const b = hash2(ix + 1, iy)
  const c = hash2(ix, iy + 1)
  const d = hash2(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}
const fbm = (x: number, y: number) =>
  vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 17, y * 2.1 + 9) * 0.3 + vnoise(x * 4.5 + 31, y * 4.5 + 23) * 0.15

/** world-mapped worn cinder, pale dust and ragged grassy-edge track texture matching the April 2026 drone */
export function trackTexture() {
  const rand = rng(1919)
  const tw = 1024
  const th = 576
  const wx = (u: number) => TRACK_UV.x0 + u * (TRACK_UV.x1 - TRACK_UV.x0)
  const wz = (v: number) => TRACK_UV.z0 + v * (TRACK_UV.z1 - TRACK_UV.z0)

  return paint(tw, th, (g) => {
    const img = g.createImageData(tw, th)
    for (let row = 0; row < th; row++) {
      const z = wz(row / th)
      for (let col = 0; col < tw; col++) {
        const x = wx(col / tw)
        const cx = Math.max(SOUTH_X, Math.min(NORTH_X, x))
        const dr = Math.hypot(x - cx, z - CTR_Z) - R_IN
        const nBig = fbm(x * 0.045, z * 0.045)
        const nMed = fbm(x * 0.14 + 5, z * 0.14 + 11)
        const grain = (rand() - 0.5) * 16

        // base dusty grey-brown earth along straights
        let r = 148 + (nBig - 0.5) * 32 + (nMed - 0.5) * 20
        let gr = 132 + (nBig - 0.5) * 28 + (nMed - 0.5) * 18
        let b = 104 + (nBig - 0.5) * 24 + (nMed - 0.5) * 14

        // reddish-brown old cinder on SW curve (x < -30)
        const sw = Math.max(0, Math.min(1, (-28 - x) / 34))
        const swMix = sw * (0.65 + 0.35 * nBig)
        r = r * (1 - swMix) + (108 + nMed * 28) * swMix
        gr = gr * (1 - swMix) + (75 + nMed * 20) * swMix
        b = b * (1 - swMix) + (55 + nMed * 14) * swMix

        // pale sandy ochre dust on NE curve & scoreboard run-in (x > 42)
        const ne = Math.max(0, Math.min(1, (x - 40) / 30))
        const neMix = ne * (0.62 + 0.38 * nBig)
        r = r * (1 - neMix) + (214 + (nMed - 0.5) * 24) * neMix
        gr = gr * (1 - neMix) + (192 + (nMed - 0.5) * 22) * neMix
        b = b * (1 - neMix) + (142 + (nMed - 0.5) * 18) * neMix

        // lighter compacted earth along west straight flanking the technical zone
        if (z < -36 && Math.abs(x) > 16 && Math.abs(x) < 44) {
          const wMix = 0.35 + 0.25 * nMed
          r = r * (1 - wMix) + 186 * wMix
          gr = gr * (1 - wMix) + 168 * wMix
          b = b * (1 - wMix) + 130 * wMix
        }

        // organic ragged grass weeds along inner rim (clear of dusty NE vehicle apron)
        const dryNe = x > 68 && Math.abs(z) < 22 ? Math.max(0, Math.min(1, (x - 68) / 10)) : 0
        const innerEdge = (1.35 + (nMed - 0.5) * 1.6) * (1 - dryNe * 0.85)
        const grassIn = Math.max(0, Math.min(1, (innerEdge - dr) / 1.15))
        // sparse grass strip right at outer wall foot (dr > 7.8)
        const outerEdge = 7.7 + (nMed - 0.5) * 1.4
        const grassOut = Math.max(0, Math.min(1, (dr - outerEdge) / 1.5)) * (1 - dryNe) * 0.55
        const gMix = Math.max(grassIn * 0.82, grassOut)
        if (gMix > 0.01) {
          const grR = 82 + nMed * 24
          const grG = 114 + nMed * 32
          const grB = 46 + nMed * 16
          r = r * (1 - gMix) + grR * gMix
          gr = gr * (1 - gMix) + grG * gMix
          b = b * (1 - gMix) + grB * gMix
        }

        const i = (row * tw + col) * 4
        img.data[i] = Math.max(0, Math.min(255, r + grain))
        img.data[i + 1] = Math.max(0, Math.min(255, gr + grain))
        img.data[i + 2] = Math.max(0, Math.min(255, b + grain))
        img.data[i + 3] = 255
      }
    }
    g.putImageData(img, 0, 0)
  })
}

/** warm golden-buff limestone block masonry for the NE passage retaining walls */
export function stoneTexture() {
  const rand = rng(73)
  const t = paint(512, 256, (g) => {
    g.fillStyle = '#8b806c'
    g.fillRect(0, 0, 512, 256)
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -28
      while (x < 512) {
        const w = 40 + rand() * 46
        const shade = Math.round(166 + (rand() - 0.5) * 38)
        g.fillStyle = `rgb(${shade + 16},${shade + 5},${shade - 18})`
        g.fillRect(x + 2, r * rh + 2, w - 4, rh - 4)
        x += w
      }
    }
    g.strokeStyle = 'rgba(58,50,38,0.48)'
    g.lineWidth = 3
    for (let r = 0; r <= rows; r++) {
      g.beginPath()
      g.moveTo(0, r * rh)
      g.lineTo(512, r * rh)
      g.stroke()
    }
  })
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  return t
}

/** thin vertical steel picket bars (tinted by vertex color) */
export function barTexture() {
  const t = paint(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.fillStyle = '#ffffff'
    for (let x = 6; x < 256; x += 22) g.fillRect(x, 0, 2.0, 256)
    g.fillRect(0, 126, 256, 2.6)
  })
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  return t
}

/** diagonal wire mesh for the low yellow west fence by the tunnel */
export function meshTexture() {
  const t = paint(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.strokeStyle = '#ffffff'
    g.lineWidth = 3.0
    for (let i = -256; i <= 512; i += 28) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i + 256, 256)
      g.moveTo(i + 256, 0)
      g.lineTo(i, 256)
      g.stroke()
    }
  })
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  return t
}

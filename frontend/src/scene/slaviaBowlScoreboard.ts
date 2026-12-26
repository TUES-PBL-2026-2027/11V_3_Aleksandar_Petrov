import { CanvasTexture, SRGBColorSpace } from 'three'
import { signFont } from './signFont'

const DIGITS: Record<number, string[]> = {
  0: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  1: ['...#.', '..##.', '.#.#.', '...#.', '...#.', '...#.', '...#.'],
  2: ['.###.', '#...#', '#...#', '..##.', '.#...', '#....', '#####'],
  3: ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
}

const makeTex = (cv: HTMLCanvasElement) => {
  const tex = new CanvasTexture(cv)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** retro analog clock with 60-cell bezel, 4-pane crosshair, 12 tapered marks and match-clock hands */
export function createClockTextures(seconds: number) {
  const size = 768
  const c = size / 2
  const cv = document.createElement('canvas')
  const em = document.createElement('canvas')
  cv.width = em.width = size
  cv.height = em.height = size
  const g = cv.getContext('2d')!
  const eg = em.getContext('2d')!

  // weathered charcoal square backing
  g.fillStyle = '#14171a'
  g.fillRect(0, 0, size, size)
  eg.fillStyle = '#000000'
  eg.fillRect(0, 0, size, size)

  // subtle vertical weathering streaks on the painted metal face
  for (let i = 0; i < 18; i++) {
    const x = ((i * 53) % size)
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.04)'
    g.fillRect(x, 0, 14 + (i % 5) * 6, size)
  }

  // outer dark scalloped bezel backing ring
  g.fillStyle = '#1e2226'
  g.beginPath()
  g.arc(c, c, size * 0.455, 0, Math.PI * 2)
  g.fill()

  g.fillStyle = '#0e1013'
  g.beginPath()
  g.arc(c, c, size * 0.44, 0, Math.PI * 2)
  g.fill()

  // 60 dark metal square lamp-hood cells forming the outer ring
  const cellR = size * 0.415
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2
    g.save()
    g.translate(c, c)
    g.rotate(a)
    g.fillStyle = i % 5 === 0 ? '#32363a' : '#262a2e'
    g.fillRect(cellR - 14, -10, 28, 20)
    g.fillStyle = '#0b0d0f'
    g.fillRect(cellR - 8, -6, 16, 12)
    g.fillStyle = '#1c1f22'
    g.beginPath()
    g.arc(cellR, 0, 3, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }

  // dark grey-slate dial face inside the 60-cell ring
  const dialR = size * 0.378
  const dialGrad = g.createRadialGradient(c, c - dialR * 0.15, dialR * 0.1, c, c, dialR)
  dialGrad.addColorStop(0, '#3a4044')
  dialGrad.addColorStop(1, '#2b3034')
  g.fillStyle = dialGrad
  g.beginPath()
  g.arc(c, c, dialR, 0, Math.PI * 2)
  g.fill()

  // 12 bold off-white tapered radial hour markers
  const drawMarks = (ctx: CanvasRenderingContext2D, color: string) => {
    ctx.fillStyle = color
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2
      ctx.save()
      ctx.translate(c, c)
      ctx.rotate(a)
      ctx.beginPath()
      ctx.moveTo(size * 0.25, -9)
      ctx.lineTo(size * 0.365, -14.5)
      ctx.lineTo(size * 0.365, 14.5)
      ctx.lineTo(size * 0.25, 9)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
  }
  drawMarks(g, '#e9e6de')
  drawMarks(eg, '#e2dfd6')

  // thin black inner circle (~62% of dial radius) and 4-pane crosshair dividers
  const innerR = dialR * 0.62
  g.strokeStyle = '#101214'
  g.lineWidth = 6
  g.beginPath()
  g.arc(c, c, innerR, 0, Math.PI * 2)
  g.stroke()

  g.lineWidth = 5
  g.beginPath()
  g.moveTo(c - dialR, c)
  g.lineTo(c + dialR, c)
  g.moveTo(c, c - dialR)
  g.lineTo(c, c + dialR)
  g.stroke()

  const minute = (seconds / 60) % 60
  const hour = (seconds / 3600) % 12
  const hourA = (hour / 12) * Math.PI * 2 - Math.PI / 2
  const minA = (minute / 60) * Math.PI * 2 - Math.PI / 2

  const drawHand = (ctx: CanvasRenderingContext2D, angle: number, len: number, baseW: number, midW: number, tipLen: number, color: string) => {
    ctx.save()
    ctx.translate(c, c)
    ctx.rotate(angle)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-len * 0.16, -baseW / 2)
    ctx.lineTo(len - tipLen, -midW / 2)
    ctx.lineTo(len, 0)
    ctx.lineTo(len - tipLen, midW / 2)
    ctx.lineTo(-len * 0.16, baseW / 2)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  // hour hand (shorter, wider) then minute hand (longer, pointed tip)
  drawHand(g, hourA, size * 0.255, 34, 42, 16, '#ebe8e0')
  drawHand(eg, hourA, size * 0.255, 34, 42, 16, '#e2dfd6')
  g.strokeStyle = 'rgba(0,0,0,0.28)'
  g.lineWidth = 3
  drawHand(g, minA, size * 0.355, 28, 36, 30, '#f0ede5')
  drawHand(eg, minA, size * 0.355, 28, 36, 30, '#e8e5dc')

  g.fillStyle = '#d4d0c7'
  g.beginPath()
  g.arc(c, c, 9, 0, Math.PI * 2)
  g.fill()

  return { map: makeTex(cv), emissiveMap: makeTex(em) }
}

/** recessed dark team-name strip: СЛАВИЯ | ГОСТИ */
export function createTeamStripTextures() {
  const w = 1354
  const h = 128
  const cv = document.createElement('canvas')
  const em = document.createElement('canvas')
  cv.width = em.width = w
  cv.height = em.height = h
  const g = cv.getContext('2d')!
  const eg = em.getContext('2d')!

  g.fillStyle = '#222528'
  g.fillRect(0, 0, w, h)
  eg.fillStyle = '#000000'
  eg.fillRect(0, 0, w, h)

  // subtle top/bottom recessed lip shadow
  const topShade = g.createLinearGradient(0, 0, 0, 18)
  topShade.addColorStop(0, 'rgba(0,0,0,0.55)')
  topShade.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = topShade
  g.fillRect(0, 0, w, 18)

  // thin dark vertical centre divider
  g.fillStyle = '#111315'
  g.fillRect(w / 2 - 5, 0, 10, h)

  // the board's letter plates: heavy condensed capitals, their Л a pointed one no face has
  const cap = 88
  const drawLabel = (ctx: CanvasRenderingContext2D, text: string, cx: number, color: string) => {
    ctx.save()
    ctx.font = signFont(800, cap / 0.711, false, 'condensed')
    ctx.letterSpacing = '5px'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = color
    const letters = Array.from(text)
    const widths = letters.map((letter) => (letter === 'Л' ? cap * 0.66 + 8 : ctx.measureText(letter).width))
    let x = cx - widths.reduce((a, b) => a + b) / 2
    const y = (h + cap) / 2
    letters.forEach((letter, i) => {
      if (letter === 'Л') {
        ctx.beginPath()
        for (const [px, py] of [[0, 0], [0.21, 1], [0.45, 1], [0.66, 0], [0.45, 0], [0.33, 0.66], [0.21, 0]]) ctx.lineTo(x + 3 + px * cap, y - py * cap)
        ctx.fill()
      } else ctx.fillText(letter, x, y)
      x += widths[i]
    })
    ctx.restore()
  }

  drawLabel(g, 'СЛАВИЯ', w * 0.25, '#e8e5dd')
  drawLabel(g, 'ГОСТИ', w * 0.75, '#e8e5dd')
  drawLabel(eg, 'СЛАВИЯ', w * 0.25, '#c8c5bc')
  drawLabel(eg, 'ГОСТИ', w * 0.75, '#c8c5bc')

  return { map: makeTex(cv), emissiveMap: makeTex(em) }
}

/** 5x7 concave circular reflector cups with warm incandescent amber lit bulbs */
export function createDigitMatrixTextures(digit: number) {
  const cols = 5
  const rows = 7
  const w = 360
  const h = 504
  const cv = document.createElement('canvas')
  const em = document.createElement('canvas')
  cv.width = em.width = w
  cv.height = em.height = h
  const g = cv.getContext('2d')!
  const eg = em.getContext('2d')!

  g.fillStyle = '#1b1d20'
  g.fillRect(0, 0, w, h)
  eg.fillStyle = '#000000'
  eg.fillRect(0, 0, w, h)

  const pad = 10
  const cellW = (w - pad * 2) / cols
  const cellH = (h - pad * 2) / rows
  const cupR = Math.min(cellW, cellH) * 0.45
  const pattern = DIGITS[digit] ?? DIGITS[0]

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = pad + (c + 0.5) * cellW
      const cy = pad + (r + 0.5) * cellH
      const lit = pattern[r]?.[c] === '#'

      // dark grey concave metal reflector cup rim
      const cupGrad = g.createRadialGradient(cx, cy - cupR * 0.28, cupR * 0.08, cx, cy, cupR)
      cupGrad.addColorStop(0, '#2a2e32')
      cupGrad.addColorStop(0.55, '#1e2125')
      cupGrad.addColorStop(0.86, '#3c4044')
      cupGrad.addColorStop(1, '#1a1c1f')
      g.fillStyle = cupGrad
      g.beginPath()
      g.arc(cx, cy, cupR, 0, Math.PI * 2)
      g.fill()

      // subtle top crescent highlight on the reflector dish
      g.strokeStyle = 'rgba(220,224,230,0.22)'
      g.lineWidth = 2.2
      g.beginPath()
      g.arc(cx, cy, cupR * 0.82, Math.PI * 1.15, Math.PI * 1.85)
      g.stroke()

      if (lit) {
        const bulbGrad = g.createRadialGradient(cx, cy, cupR * 0.06, cx, cy, cupR * 0.96)
        bulbGrad.addColorStop(0, '#fff9d6')
        bulbGrad.addColorStop(0.32, '#ffcf54')
        bulbGrad.addColorStop(0.68, '#ff9d22')
        bulbGrad.addColorStop(0.92, '#c86812')
        bulbGrad.addColorStop(1, '#4a260a')
        g.fillStyle = bulbGrad
        g.beginPath()
        g.arc(cx, cy, cupR * 0.94, 0, Math.PI * 2)
        g.fill()

        const emGrad = eg.createRadialGradient(cx, cy, cupR * 0.06, cx, cy, cupR * 1.05)
        emGrad.addColorStop(0, '#fff6c8')
        emGrad.addColorStop(0.38, '#ffbf42')
        emGrad.addColorStop(0.74, '#d97814')
        emGrad.addColorStop(1, '#000000')
        eg.fillStyle = emGrad
        eg.beginPath()
        eg.arc(cx, cy, cupR * 1.05, 0, Math.PI * 2)
        eg.fill()
      } else {
        // tiny dark central socket dot in unlit cup
        g.fillStyle = '#0e1012'
        g.beginPath()
        g.arc(cx, cy, cupR * 0.16, 0, Math.PI * 2)
        g.fill()
      }
    }
  }

  return { map: makeTex(cv), emissiveMap: makeTex(em) }
}

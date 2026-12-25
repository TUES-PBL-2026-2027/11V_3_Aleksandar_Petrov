import { CanvasTexture, ClampToEdgeWrapping, RepeatWrapping, SRGBColorSpace } from 'three'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

function drawCrest(g: CanvasRenderingContext2D, logo: HTMLImageElement | null, cx: number, cy: number, size: number) {
  if (!logo) {
    g.fillStyle = '#ffffff'
    g.fillRect(cx - size * 0.28, cy - size * 0.34, size * 0.56, size * 0.68)
    g.fillStyle = '#9a1824'
    g.font = signFont(900, size * 0.22)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('1948', cx, cy)
    return
  }
  const s = Math.min(size / logo.naturalWidth, size / logo.naturalHeight)
  const w = logo.naturalWidth * s
  const h = logo.naturalHeight * s
  g.drawImage(logo, cx - w / 2, cy - h / 2, w, h)
}

/** one repeat of the club banner in pixels */
export const BANNER = { w: 1024, h: 192 }

/** continuous dark-red club banner wrap (no real advertisers): ЦСКА 1948, ЧЕСТТА ПРЕДИ ВСИЧКО, 1948, crest */
export function clubBannerTexture(logo: HTMLImageElement | null): CanvasTexture {
  const { w, h } = BANNER
  const t = paint(w, h, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#961522')
    grad.addColorStop(0.55, '#b81e2c')
    grad.addColorStop(1, '#7a121b')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)

    // subtle white border rails top & bottom
    g.fillStyle = 'rgba(255,255,255,0.22)'
    g.fillRect(0, 0, w, 5)
    g.fillRect(0, h - 5, w, 5)

    // diagonal separator slashes like the real booth & banner panels
    const drawSlash = (x: number) => {
      g.fillStyle = 'rgba(255,255,255,0.75)'
      g.beginPath()
      g.moveTo(x + 12, 16)
      g.lineTo(x + 22, 16)
      g.lineTo(x + 2, h - 16)
      g.lineTo(x - 8, h - 16)
      g.closePath()
      g.fill()
    }

    // panel 1: ЧЕСТТА ПРЕДИ ВСИЧКО
    g.fillStyle = '#f5f6f4'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = signFont(900, 50)
    g.fillText('ЧЕСТТА', 160, h * 0.4)
    g.font = signFont(800, 28)
    g.fillText('ПРЕДИ ВСИЧКО', 160, h * 0.72)
    drawSlash(322)

    // panel 2: crest
    drawCrest(g, logo, 412, h * 0.5, 144)
    drawSlash(492)

    // panel 3: ЦСКА 1948
    g.fillStyle = '#f5f6f4'
    g.font = signFont(900, 66)
    g.fillText('ЦСКА', 636, h * 0.46)
    g.font = signFont(800, 34)
    g.fillStyle = 'rgba(255,255,255,0.92)'
    g.fillText('1948', 636, h * 0.79)
    drawSlash(770)

    // panel 4: big 1948 + crest
    g.fillStyle = '#6c0f18'
    g.fillRect(796, 14, 212, h - 28)
    g.fillStyle = '#f5f6f4'
    g.font = signFont(900, 58)
    g.fillText('1948', 902, h * 0.52)
  })
  t.wrapS = RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  t.colorSpace = SRGBColorSpace
  return t
}

/** tall red crest panel behind the nnw goal */
export function crestPanelTexture(logo: HTMLImageElement | null): CanvasTexture {
  const w = 512
  const h = 384
  const t = paint(w, h, (g) => {
    g.fillStyle = '#b41d2b'
    g.fillRect(0, 0, w, h)
    // slight vertical bevel bands like the real masonry panel
    g.fillStyle = '#8b1420'
    g.fillRect(0, 0, 26, h)
    g.fillRect(w - 26, 0, 26, h)
    g.fillStyle = 'rgba(255,255,255,0.12)'
    g.fillRect(26, 0, 4, h)
    g.fillRect(w - 30, 0, 4, h)
    drawCrest(g, logo, w / 2, h * 0.5, 290)
  })
  t.wrapS = ClampToEdgeWrapping
  t.wrapT = ClampToEdgeWrapping
  return t
}

/** red modular halfway booth front: central door, flanking crests, white barred windows, slogan above */
export function boothFrontTexture(logo: HTMLImageElement | null): CanvasTexture {
  const w = 1024
  const h = 280
  const t = paint(w, h, (g) => {
    g.fillStyle = '#b81e2c'
    g.fillRect(0, 0, w, h)

    // roof trim bar
    g.fillStyle = '#e8ebe6'
    g.fillRect(0, 0, w, 12)

    const drawBarredWindow = (x: number, y: number, ww: number, wh: number) => {
      // dark interior
      g.fillStyle = '#181c20'
      g.fillRect(x, y, ww, wh)
      // subtle interior grey window sashes
      g.fillStyle = '#5e656c'
      g.fillRect(x + ww * 0.33, y, 6, wh)
      g.fillRect(x + ww * 0.66, y, 6, wh)
      // white security bars
      g.fillStyle = '#e6e8e4'
      const bars = 14
      for (let i = 0; i <= bars; i++) {
        g.fillRect(x + (ww * i) / bars - 3, y, 6, wh)
      }
      // white outer frame
      g.strokeStyle = '#eceee9'
      g.lineWidth = 10
      g.strokeRect(x, y, ww, wh)
    }

    // left & right barred windows
    drawBarredWindow(36, 94, 300, 174)
    drawBarredWindow(688, 94, 300, 174)

    // slogans above windows
    g.fillStyle = '#f5f6f4'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = signFont(900, 36)
    g.fillText('ЧЕСТТА', 186, 40)
    g.fillText('ЧЕСТТА', 838, 40)
    g.font = signFont(800, 20)
    g.fillText('ПРЕДИ ВСИЧКО', 186, 70)
    g.fillText('ПРЕДИ ВСИЧКО', 838, 70)

    // diagonal white stripes framing the centre bay
    const slash = (x: number) => {
      g.fillStyle = '#f2f3f0'
      g.beginPath()
      g.moveTo(x + 12, 16)
      g.lineTo(x + 22, 16)
      g.lineTo(x - 6, h - 10)
      g.lineTo(x - 16, h - 10)
      g.closePath()
      g.fill()
    }
    slash(364)
    slash(660)

    // central red door with recessed outline and handle
    g.fillStyle = '#a31724'
    g.fillRect(390, 96, 86, 180)
    g.strokeStyle = '#75101a'
    g.lineWidth = 4
    g.strokeRect(390, 96, 86, 180)
    g.fillStyle = '#d4d8dc'
    g.fillRect(460, 186, 10, 5)

    // centre wordmark above door
    g.fillStyle = '#f5f6f4'
    g.font = signFont(900, 42)
    fillFit(g, 'ЦСКА 1948', 512, 54, 220)

    // two club crests beside the door
    drawCrest(g, logo, 524, 174, 92)
    drawCrest(g, logo, 614, 174, 92)
  })
  t.wrapS = ClampToEdgeWrapping
  t.wrapT = ClampToEdgeWrapping
  return t
}

/** white and pale sage/mint vertical stripes for the sse hall back & end walls */
export function hallStripeTexture(): CanvasTexture {
  const w = 512
  const h = 256
  const t = paint(w, h, (g) => {
    const stripes = 8
    const sw = w / stripes
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? '#eef1ed' : '#b2cbb8'
      g.fillRect(i * sw, 0, sw + 1, h)
    }
    // subtle plinth shadow at bottom
    g.fillStyle = 'rgba(0,0,0,0.08)'
    g.fillRect(0, h - 22, w, 22)
    // roof edge trim
    g.fillStyle = '#d8dcd8'
    g.fillRect(0, 0, w, 10)
  })
  t.wrapS = RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  return t
}

/** sse hall pitch-facing facade wrapped in dark-red club banners with 1 door and 1 green-framed opening */
export function hallPitchTexture(logo: HTMLImageElement | null): CanvasTexture {
  const w = 1024
  const h = 224
  // the wall is longer than this layout, so the picture is wider and only the words and crest keep their own shape
  const wide = 1.44
  const t = paint(Math.round(w * wide), h, (g) => {
    g.save()
    g.scale(wide, 1)
    g.fillStyle = '#9e1925'
    g.fillRect(0, 0, w, h)
    // subtle darker banner panels
    g.fillStyle = '#b61e2c'
    g.fillRect(10, 12, 460, h - 20)
    g.fillRect(500, 12, 514, h - 20)

    g.fillStyle = 'rgba(255,255,255,0.22)'
    g.fillRect(0, 0, w, 5)
    g.fillRect(0, h - 5, w, 5)

    g.restore()

    // banner text & crests (NO real advertisers)
    g.fillStyle = '#f4f5f2'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = signFont(900, 72)
    fillFit(g, 'ЦСКА 1948', 302, 92, 520)
    g.font = signFont(800, 38)
    fillFit(g, 'ЧЕСТТА ПРЕДИ ВСИЧКО', 302, 152, 520)

    drawCrest(g, logo, 535 * wide, 108, 126)

    g.font = signFont(900, 54)
    g.fillText('1948', 705 * wide, 92)

    g.save()
    g.scale(wide, 1)
    // white door near the middle (u ~ 0.42)
    g.fillStyle = '#e2e6e4'
    g.fillRect(420, 104, 42, 118)
    g.fillStyle = '#2c3438'
    g.fillRect(425, 110, 32, 110)
    g.fillStyle = '#d4d8dc'
    g.fillRect(446, 168, 7, 4)

    // green-framed opening on the SSE-WSW side of the hall face (u ~ 0.84)
    g.fillStyle = '#1b3e2d'
    g.fillRect(830, 84, 78, 76)
    g.strokeStyle = '#dde2dc'
    g.lineWidth = 5
    g.strokeRect(830, 84, 78, 76)
    g.restore()
  })
  t.wrapS = ClampToEdgeWrapping
  t.wrapT = ClampToEdgeWrapping
  return t
}

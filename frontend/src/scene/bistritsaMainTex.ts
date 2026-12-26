import { RepeatWrapping } from 'three'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

/** the club's banners use one heavy condensed face */
export const clubFont = (px: number) => signFont(800, px, false, 'condensed')

/** the slogan as printed: a big first word over the rest, spaced a little wider than it; centred on x, y */
export function slogan(g: CanvasRenderingContext2D, x: number, y: number, px: number) {
  g.font = clubFont(px)
  g.fillText('ЧЕСТТА', x, y - px * 0.25)
  g.font = clubFont(px / 2)
  g.letterSpacing = `${px * 0.05}px`
  g.fillText('ПРЕДИ ВСИЧКО', x, y + px * 0.43)
  g.letterSpacing = '0px'
}

function drawLogo(g: CanvasRenderingContext2D, logo: HTMLImageElement | null, cx: number, cy: number, size: number) {
  if (!logo) {
    g.fillStyle = '#f2f3f5'
    g.font = clubFont(Math.round(size * 0.36))
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fillFit(g, '1948', cx, cy, size)
    return
  }
  const scale = Math.min(size / logo.naturalWidth, size / logo.naturalHeight)
  const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
  g.drawImage(logo, cx - w / 2, cy - h / 2, w, h)
}

/** pale sage corrugated steel roof top texture */
export function sageRoofTexture() {
  const t = paint(256, 256, (g) => {
    g.fillStyle = '#b8cfb2'
    g.fillRect(0, 0, 256, 256)
    const rib = 8
    for (let x = 0; x < 256; x += rib) {
      g.fillStyle = 'rgba(255,255,255,0.16)'
      g.fillRect(x, 0, 2, 256)
      g.fillStyle = 'rgba(28,50,36,0.18)'
      g.fillRect(x + 4, 0, 2, 256)
    }
    g.fillStyle = 'rgba(30,52,38,0.14)'
    g.fillRect(0, 127, 256, 2)
  })
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(16, 2)
  return t
}

/** alternating green and off-white front-to-back panels seen from beneath */
export function roofUnderTexture() {
  const t = paint(256, 64, (g) => {
    g.fillStyle = '#6b8f5a'
    g.fillRect(0, 0, 128, 64)
    g.fillStyle = '#e6ebe3'
    g.fillRect(128, 0, 128, 64)
    // subtle seam between panels
    g.fillStyle = 'rgba(20,40,28,0.28)'
    g.fillRect(0, 0, 3, 64)
    g.fillRect(127, 0, 3, 64)
  })
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(27, 1)
  return t
}

/** red club pitch-side board texture (no real advertisers) */
export function mainBoardTexture(logo: HTMLImageElement | null) {
  const w = 1024
  const h = 128
  const t = paint(w, h, (g) => {
    g.fillStyle = '#a51a26'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#7a141d'
    g.fillRect(0, 0, w, 12)
    g.fillRect(0, h - 12, w, 12)
    g.fillStyle = '#f2f3f5'
    g.textAlign = 'center'
    g.textBaseline = 'middle'

    drawLogo(g, logo, 86, h / 2, 76)
    g.font = clubFont(50)
    g.fillText('ЦСКА 1948', 300, h / 2 + 2)

    drawLogo(g, logo, 512, h / 2, 76)
    slogan(g, 748, h / 2, 66)

    g.fillStyle = '#f2f3f5'
    g.fillRect(944, 24, 3, h - 48)
    g.font = clubFont(40)
    fillFit(g, '1948', 985, h / 2 + 2, 60)
  })
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(2, 1)
  return t
}

/** dark-red crest wrap for the curved dugout roofs */
export function dugoutWrapTexture(logo: HTMLImageElement | null, mode: 'team' | 'booth') {
  const w = mode === 'team' ? 1290 : 512
  const h = 256
  const t = paint(w, h, (g) => {
    g.fillStyle = '#6f161f'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#4c0f15'
    g.fillRect(0, 0, w, 20)
    g.fillRect(0, h - 20, w, 20)
    g.fillStyle = '#f2f3f5'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    if (mode === 'booth') {
      drawLogo(g, logo, w / 2, h / 2, 168)
      return
    }
    slogan(g, 370, h / 2, 120)
    drawLogo(g, logo, 836, h / 2, 152)
    g.font = clubFont(64)
    g.fillText('1948', 1090, h / 2 + 2)
  })
  return t
}

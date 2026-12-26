import { CanvasTexture, ClampToEdgeWrapping, SRGBColorSpace } from 'three'
import { signFont } from './signFont'

function makeCanvas(w: number, h: number) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return { cv, g: cv.getContext('2d')! }
}

function toTex(cv: HTMLCanvasElement) {
  const tex = new CanvasTexture(cv)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping
  tex.anisotropy = 8
  return tex
}

/** draws centered text compensated for a quad whose aspect (quadW / quadH) differs from the canvas aspect */
function drawScaledText(
  g: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  quadAspect: number,
  stroke?: { color: string; width: number },
) {
  const sx = (g.canvas.width / g.canvas.height) / quadAspect
  g.save()
  g.translate(cx, cy)
  g.scale(sx, 1)
  if (stroke) {
    g.lineWidth = stroke.width
    g.strokeStyle = stroke.color
    g.strokeText(text, 0, 0)
  }
  g.fillText(text, 0, 0)
  g.restore()
}

/** dark blue roof front fascia board with white „PFC ARDA“ in the middle (quad ~33.0 x 1.14 m) */
export function pfcArdaFasciaTex() {
  const [w, h] = [2048, 128]
  const { cv, g } = makeCanvas(w, h)
  g.fillStyle = '#17318f'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#eaedf2'
  g.fillRect(0, 0, w, 8)
  g.fillRect(0, h - 8, w, 8)
  g.fillStyle = '#f4f6f9'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = signFont(700, 125, false, 'condensed')
  g.letterSpacing = '10px'
  drawScaledText(g, 'PFC ARDA', w / 2, h / 2 + 3, 29)
  return toTex(cv)
}

/** sloping grey concrete tunnel roof carrying dark blue „ARENA ARDA“ (quad ~8.86 x 3.26 m) */
export function tunnelRoofTex() {
  const [w, h] = [1024, 384]
  const { cv, g } = makeCanvas(w, h)
  const bg = g.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#82868d')
  bg.addColorStop(1, '#979ba1')
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#6d727a'
  g.lineWidth = 6
  g.strokeRect(4, 4, w - 8, h - 8)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = signFont(700, 105, false, 'condensed')
  g.letterSpacing = '20px'
  g.fillStyle = '#15286b'
  drawScaledText(g, 'ARENA  ARDA', w / 2, h * 0.49, 2.72, { color: 'rgba(214, 220, 230, 0.8)', width: 5 })
  return toTex(cv)
}

/** dark blue entrance canopy fascia with crisp white „PFC ARDA 1924“ (quad ~14.4 x 0.76 m) */
export function canopySignTex() {
  const [w, h] = [1024, 128]
  const { cv, g } = makeCanvas(w, h)
  g.fillStyle = '#17318f'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#1c4fa8'
  g.fillRect(0, 0, w, 10)
  g.fillStyle = '#f4f7fb'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = signFont(700, 128, false, 'condensed')
  g.letterSpacing = '17px'
  drawScaledText(g, 'PFC ARDA 1924', w / 2, h / 2 + 3, 18.9)
  return toTex(cv)
}

/** freestanding blue white-outlined roof-edge letters „ARENA  ARDA“ (quad ~23.6 x 1.94 m) */
export function roofLettersTex() {
  const [w, h] = [2048, 256]
  const { cv, g } = makeCanvas(w, h)
  const { cv: em, g: eg } = makeCanvas(w, h)

  const drawText = (ctx: CanvasRenderingContext2D, stroke: string, fill: string, glow: boolean) => {
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = signFont(700, 278, false, 'condensed')
    ctx.letterSpacing = '66px'
    ctx.lineJoin = 'round'
    if (glow) {
      ctx.shadowColor = '#a6ccff'
      ctx.shadowBlur = 14
    }
    ctx.fillStyle = fill
    drawScaledText(ctx, 'ARENA   ARDA', w / 2, h * 0.54, 12.16, { color: stroke, width: 16 })
    ctx.restore()
  }
  drawText(g, '#f2f5f9', '#1b3a90', false)
  drawText(eg, '#eef5ff', '#2950b4', true)
  return { map: toTex(cv), emissiveMap: toTex(em) }
}

/** 5 x 3 m facade LED video wall showing the club crest on deep club blue */
export function facadeVideoTex(crest: HTMLImageElement | null) {
  const [w, h] = [512, 320]
  const { cv, g } = makeCanvas(w, h)
  const { cv: em, g: eg } = makeCanvas(w, h)

  const drawScreen = (ctx: CanvasRenderingContext2D, bright: boolean) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.62)
    grad.addColorStop(0, bright ? '#2359bd' : '#1b479c')
    grad.addColorStop(0.65, bright ? '#143375' : '#10285a')
    grad.addColorStop(1, '#0a193a')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    if (crest) {
      const box = h * 0.76
      const s = Math.min(box / crest.naturalWidth, box / crest.naturalHeight)
      const [lw, lh] = [crest.naturalWidth * s, crest.naturalHeight * s]
      ctx.drawImage(crest, (w - lw) / 2, (h - lh) / 2, lw, lh)
    } else {
      ctx.fillStyle = '#e8eef5'
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, h * 0.28, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)'
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1)
    for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h)
  }
  drawScreen(g, false)
  drawScreen(eg, true)
  return { map: toTex(cv), emissiveMap: toTex(em) }
}

/** ground-floor medium-dark grey facade panel with the club crest centered on it */
export function facadeCrestPanelTex(crest: HTMLImageElement | null) {
  const [w, h] = [256, 384]
  const { cv, g } = makeCanvas(w, h)
  g.fillStyle = '#68707a'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#555c65'
  for (let y = 12; y < h - 12; y += 22) g.fillRect(10, y, w - 20, 4)
  g.strokeStyle = '#393f48'
  g.lineWidth = 8
  g.strokeRect(4, 4, w - 8, h - 8)
  if (crest) {
    const box = w * 0.58
    const s = Math.min(box / crest.naturalWidth, box / crest.naturalHeight)
    const [lw, lh] = [crest.naturalWidth * s, crest.naturalHeight * s]
    g.drawImage(crest, (w - lw) / 2, h * 0.5 - lh / 2, lw, lh)
  }
  return toTex(cv)
}

/** crisp club crest on transparent background for VIP seat covers */
export function seatCrestTex(crest: HTMLImageElement | null) {
  const [w, h] = [128, 128]
  const { cv, g } = makeCanvas(w, h)
  if (crest) {
    const box = 112
    const s = Math.min(box / crest.naturalWidth, box / crest.naturalHeight)
    const [lw, lh] = [crest.naturalWidth * s, crest.naturalHeight * s]
    g.drawImage(crest, (w - lw) / 2, (h - lh) / 2, lw, lh)
  }
  return toTex(cv)
}

import { CanvasTexture, ClampToEdgeWrapping, SRGBColorSpace } from 'three'
import type { Match } from '../match'
import { fillFit, signFont } from './signFont'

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

/** „ОБЩИНА РУСЕ“ banner with waving blue-white ribbons and simplified Ruse coat of arms */
export function bannerTexture() {
  const [w, h] = [1382, 256]
  const { cv, g } = makeCanvas(w, h)

  const bg = g.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#c8e0f4')
  bg.addColorStop(0.5, '#eef5fb')
  bg.addColorStop(1, '#d2e5f6')
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)

  // soft diagonal blue waves across the banner like the real vinyl
  g.fillStyle = 'rgba(42, 114, 196, 0.28)'
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(w, 0)
  g.lineTo(w, h * 0.24)
  g.bezierCurveTo(w * 0.68, h * 0.34, w * 0.32, h * 0.08, 0, h * 0.28)
  g.closePath()
  g.fill()

  g.fillStyle = '#1f5fc4'
  g.beginPath()
  g.moveTo(0, h * 0.72)
  g.bezierCurveTo(w * 0.28, h * 0.58, w * 0.72, h * 0.88, w, h * 0.66)
  g.lineTo(w, h)
  g.lineTo(0, h)
  g.closePath()
  g.fill()

  g.fillStyle = '#7bb4e6'
  g.beginPath()
  g.moveTo(0, h * 0.78)
  g.bezierCurveTo(w * 0.3, h * 0.68, w * 0.7, h * 0.94, w, h * 0.76)
  g.lineTo(w, h)
  g.lineTo(0, h)
  g.closePath()
  g.fill()

  // simplified Ruse municipal coat of arms in the centre
  const [cx, cy] = [w * 0.5, h * 0.44]
  // small mural crown above shield
  g.fillStyle = '#d4b45a'
  g.strokeStyle = '#1b2f66'
  g.lineWidth = 3
  g.fillRect(cx - 26, cy - 72, 52, 15)
  g.strokeRect(cx - 26, cy - 72, 52, 15)
  for (const dx of [-22, -7, 8, 20]) g.fillRect(cx + dx - 3, cy - 80, 9, 8)
  // heraldic shield
  g.beginPath()
  g.moveTo(cx - 34, cy - 54)
  g.lineTo(cx + 34, cy - 54)
  g.lineTo(cx + 34, cy + 8)
  g.quadraticCurveTo(cx + 34, cy + 44, cx, cy + 56)
  g.quadraticCurveTo(cx - 34, cy + 44, cx - 34, cy + 8)
  g.closePath()
  g.fillStyle = '#1f5fc4'
  g.fill()
  g.lineWidth = 5
  g.strokeStyle = '#e8eef5'
  g.stroke()
  // white fortress tower & Danube wave inside the shield
  g.fillStyle = '#f2f6fa'
  g.fillRect(cx - 16, cy - 28, 32, 30)
  for (const dx of [-16, -5, 6]) g.fillRect(cx + dx, cy - 38, 10, 10)
  g.fillStyle = '#1b2f66'
  g.fillRect(cx - 6, cy - 12, 12, 14)
  g.strokeStyle = '#8ec5f4'
  g.lineWidth = 6
  g.beginPath()
  g.moveTo(cx - 24, cy + 20)
  g.quadraticCurveTo(cx - 12, cy + 12, cx, cy + 20)
  g.quadraticCurveTo(cx + 12, cy + 28, cx + 24, cy + 20)
  g.stroke()

  // bold dark navy italic Cyrillic labels flanking the arms
  g.fillStyle = '#11224d'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = signFont(800, 125, true, 'condensed')
  fillFit(g, 'ОБЩИНА', w * 0.24, h * 0.47, w * 0.4)
  fillFit(g, 'РУСЕ', w * 0.74, h * 0.47, w * 0.36)

  return toTex(cv)
}

// the board's own lamps: 5 x 7 dots per sign, one number per row, its bits left to right
const DOTS: Record<string, number[]> = {
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  ':': [0, 4, 4, 0, 4, 4, 0], ' ': [0, 0, 0, 0, 0, 0, 0],
  Д: [6, 10, 10, 10, 10, 31, 17], У: [17, 17, 17, 15, 1, 17, 14], Н: [17, 17, 17, 31, 17, 17, 17], А: [14, 17, 17, 31, 17, 17, 17], В: [30, 17, 17, 30, 17, 17, 30],
  Г: [31, 16, 16, 16, 16, 16, 16], О: [14, 17, 17, 17, 17, 17, 14], С: [14, 17, 16, 16, 16, 17, 14], Т: [31, 4, 4, 4, 4, 4, 4], И: [17, 17, 19, 21, 25, 17, 17],
}

function ledText(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, pitch: number) {
  const left = cx - (text.length * 6 - 1) * pitch / 2
  g.beginPath()
  ;[...text].forEach((sign, i) => DOTS[sign].forEach((bits, row) => {
    for (let col = 0; col < 5; col++) {
      if (!(bits & 16 >> col)) continue
      const [x, y] = [left + (i * 6 + col + 0.5) * pitch, cy + (row - 3) * pitch]
      g.moveTo(x + pitch * 0.42, y)
      g.arc(x, y, pitch * 0.42, 0, Math.PI * 2)
    }
  }))
  g.fill()
}

/** 11 x 3 m scoreboard: white club panels at both ends, matte black red-LED matrix in the middle */
export function scoreboardTextures(crest: HTMLImageElement | null, { score, time }: Match) {
  const [w, h] = [1024, 280]
  const { cv, g } = makeCanvas(w, h)
  const { cv: em, g: eg } = makeCanvas(w, h)

  g.fillStyle = '#122242'
  g.fillRect(0, 0, w, h)
  eg.fillStyle = '#000000'
  eg.fillRect(0, 0, w, h)

  const pad = 12
  const sideW = 192
  const ledX = pad + sideW + 12
  const ledW = w - ledX * 2
  const innerH = h - pad * 2

  // two white end panels with club crest and „РУСЕ“
  const drawEndPanel = (x: number) => {
    g.fillStyle = '#eef2f6'
    g.fillRect(x, pad, sideW, innerH)
    g.fillStyle = '#1f5fc4'
    g.fillRect(x, pad, sideW, 12)
    g.fillRect(x, pad + innerH - 12, sideW, 12)
    // soft dusk readability on the white vinyl panels
    eg.fillStyle = '#242a34'
    eg.fillRect(x, pad, sideW, innerH)

    if (crest) {
      const box = 136
      const s = Math.min(box / crest.naturalWidth, box / crest.naturalHeight)
      const [lw, lh] = [crest.naturalWidth * s, crest.naturalHeight * s]
      g.drawImage(crest, x + (sideW - lw) / 2, pad + 22, lw, lh)
    } else {
      g.fillStyle = '#1f5fc4'
      g.beginPath()
      g.arc(x + sideW / 2, pad + 90, 52, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = '#1b2f66'
    g.font = signFont(800, 46, false, 'plain')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fillFit(g, 'РУСЕ', x + sideW / 2, pad + innerH - 42, sideW - 24)
  }
  drawEndPanel(pad)
  drawEndPanel(w - pad - sideW)

  // matte black LED matrix housing in the middle
  g.fillStyle = '#0c0e12'
  g.fillRect(ledX, pad, ledW, innerH)
  g.strokeStyle = '#243452'
  g.lineWidth = 4
  g.strokeRect(ledX, pad, ledW, innerH)

  // subtle unlit LED module grid
  g.fillStyle = '#161920'
  for (let x = ledX + 8; x < ledX + ledW - 6; x += 9) {
    for (let y = pad + 8; y < pad + innerH - 6; y += 9) {
      g.fillRect(x, y, 3, 3)
    }
  }

  // glowing red LED typography (clock, team names, score)
  const drawLed = (ctx: CanvasRenderingContext2D, glow: boolean) => {
    ctx.save()
    if (glow) {
      ctx.shadowColor = '#ff1f1a'
      ctx.shadowBlur = 14
    }
    ctx.fillStyle = glow ? '#ff3a2e' : '#ff4b3e'
    ledText(ctx, time, w / 2, pad + 56, 7)

    ctx.fillStyle = glow ? '#ff2b22' : '#ff3d33'
    ledText(ctx, 'ДУНАВ', ledX + ledW * 0.27, pad + 132, 5)
    ledText(ctx, 'ГОСТИ', ledX + ledW * 0.73, pad + 132, 5)
    ledText(ctx, score.join(' : '), w / 2, pad + 206, 8)
    ctx.restore()
  }
  drawLed(g, false)
  drawLed(eg, true)

  // subtle horizontal LED scanlines over the emissive map so it reads as discrete LEDs
  eg.fillStyle = 'rgba(0,0,0,0.28)'
  for (let y = pad; y < pad + innerH; y += 6) eg.fillRect(ledX, y, ledW, 2)

  return { map: toTex(cv), emissiveMap: toTex(em) }
}

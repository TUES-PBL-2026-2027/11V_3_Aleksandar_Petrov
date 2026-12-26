import { ClampToEdgeWrapping } from 'three'
import { ROOF } from '../demo/beroe'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const ATLAS_W = 4096
const ATLAS_ROWS = 8
const ROW_H = 128

/** club panels & roof fascia atlas (4096 x 1024, 8 rows of 128 px) */
export function atlasTexture(crest: HTMLImageElement | null) {
  const t = paint(ATLAS_W, ATLAS_ROWS * ROW_H, (g) => {
    const w = ATLAS_W
    const badge = (cx: number, cy: number, h: number, sx = 1) => {
      if (!crest) return
      const bw = h * crest.naturalWidth / crest.naturalHeight
      g.save()
      g.translate(cx, cy)
      g.scale(sx, 1)
      g.drawImage(crest, -bw / 2, -h / 2, bw, h)
      g.restore()
    }
    const text = (s: string, x: number, y: number, size: number, fill: string, maxW?: number, sx = 1) => {
      g.save()
      g.translate(x, y)
      g.scale(sx, 1)
      g.fillStyle = fill
      g.font = signFont(800, size, false, 'plain')
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      if (maxW) fillFit(g, s, 0, 0, maxW)
      else g.fillText(s, 0, 0)
      g.restore()
    }

    // row 0: light-grey roof fascia (94.6 m x 1.52 m -> pre-scale x so letters & crest stay true 1:1)
    const fasciaAspect = (ROOF.x[1] - ROOF.x[0] - 0.2) / (ROOF.fascia - 0.08)
    const kx = (w / ROW_H) / fasciaAspect // ~0.514
    g.fillStyle = '#828a89'
    g.fillRect(0, 0, w, ROW_H)
    g.fillStyle = '#6f7776'
    g.fillRect(0, 0, w, 10)
    g.fillRect(0, ROW_H - 10, w, 10)
    const drawLetter = (ch: string, frac: number) => {
      g.save()
      g.translate(frac * w, 66)
      g.scale(kx, 1)
      g.font = signFont(800, 104, false, 'plain')
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.lineWidth = 7
      g.strokeStyle = '#e5ece7'
      g.strokeText(ch, 0, 0)
      g.fillStyle = '#158f52'
      g.fillText(ch, 0, 0)
      g.restore()
    }
    // left half Cyrillic "Б Е Р О Е", crest, gap, right half Latin "P F C  B E R O E" (z-main.jpg)
    const cyr = ['Б', 'Е', 'Р', 'О', 'Е']
    cyr.forEach((ch, i) => drawLetter(ch, 0.075 + i * 0.068))
    badge(0.415 * w, 64, 104, kx)
    const lat: [string, number][] = [
      ['P', 0.60], ['F', 0.642], ['C', 0.684],
      ['B', 0.752], ['E', 0.794], ['R', 0.836], ['O', 0.878], ['E', 0.92],
    ]
    for (const [ch, f] of lat) drawLetter(ch, f)

    // rows 1..4: black panels in front of the black seats, four 8:1 cells a row
    const vipRows: [string, string, string][] = [
      ['БЕРОЕ', '#121518', '#22ad64'],
      ['СТАРА ЗАГОРА', '#121518', '#eef0ec'],
      ['1916 · БЕРОЕ', '#127a46', '#ffffff'],
      ['ПФК БЕРОЕ', '#121518', '#eef0ec'],
    ]
    vipRows.forEach(([label, bg, fg], idx) => {
      const y = (1 + idx) * ROW_H
      g.fillStyle = bg
      g.fillRect(0, y, w, ROW_H)
      g.fillStyle = '#14824b'
      g.fillRect(0, y, w, 10)
      g.fillRect(0, y + ROW_H - 10, w, 10)
      // 4 repeating panels across the 4096 px row (each 1024x128 = 8:1, matching card aspect ~7.2:1)
      for (let k = 0; k < 4; k++) {
        const cx = (k + 0.5) * (w / 4)
        g.fillStyle = '#252a2e'
        g.fillRect(k * (w / 4), y + 10, 8, ROW_H - 20)
        text(label, cx + 45, y + 66, 62, fg, 760)
        badge(cx - 380, y + 64, 88)
      }
    })

    // rows 5..6: edges of the press pit canopies
    const pitRows: [string, string, string][] = [
      ['БЕРОЕ · СТАРА ЗАГОРА', '#dfe3de', '#127a46'],
      ['ПФК БЕРОЕ · 1916', '#127a46', '#ffffff'],
    ]
    pitRows.forEach(([label, bg, fg], idx) => {
      const y = (5 + idx) * ROW_H
      g.fillStyle = bg
      g.fillRect(0, y, w, ROW_H)
      for (let k = 0; k < 4; k++) {
        const cx = (k + 0.5) * (w / 4)
        text(label, cx + 40, y + 66, 56, fg, 940, 0.84)
        badge(cx - 390, y + 64, 92, 0.84)
      }
    })

    // row 7: the board over the players' tunnel, 3.56 x 1.8 m from the middle of the row, so its letters are stretched 4.5 times here
    const y7 = 7 * ROW_H
    g.fillStyle = '#127844'
    g.fillRect(0, y7, w, ROW_H)
    g.fillStyle = '#eef0ec'
    g.fillRect(0, y7, w, 10)
    g.fillRect(0, y7 + ROW_H - 10, w, 10)
    text('БЕРОЕ', w / 2, y7 + 68, 62, '#ffffff', undefined, 4.5)
  })
  t.wrapS = t.wrapT = ClampToEdgeWrapping
  return t
}

/** the facade's own narrow cut letters, traced from facade2607.jpg: width and strokes on a 100 tall capital */
const GLYPHS: Record<string, [number, ...number[][]]> = {
  Е: [44, [44, 9, 9, 9, 9, 91, 44, 91], [9, 49, 38, 49]],
  Д: [54, [15, 9, 45, 9, 45, 82], [19, 9, 18, 55, 9, 82], [0, 82, 54, 82], [5, 82, 5, 100], [49, 82, 49, 100]],
  И: [48, [9, 0, 9, 100], [39, 0, 39, 100], [10, 82, 38, 18]],
  Н: [48, [9, 0, 9, 100], [39, 0, 39, 100], [9, 50, 39, 50]],
  Г: [40, [9, 100, 9, 9, 40, 9]],
  Р: [48, [9, 100, 9, 9, 39, 9, 39, 54, 9, 54]],
  А: [52, [8, 100, 21, 9, 31, 9, 44, 100], [13, 70, 39, 70]],
  О: [48, [9, 18, 18, 9, 30, 9, 39, 18, 39, 82, 30, 91, 18, 91, 9, 82, 9, 18, 14, 13]],
  Т: [46, [0, 9, 46, 9], [23, 9, 23, 100]],
  Б: [48, [42, 9, 9, 9, 9, 91, 39, 91, 39, 50, 9, 50]],
}

function slogan(g: CanvasRenderingContext2D, x: number, y: number, width: number, color: string) {
  const letters = [...'ЕДИН ГРАД ЕДИН ОТБОР']
  const advance = (ch: string) => (GLYPHS[ch]?.[0] ?? 20) + 10
  const k = width / (letters.reduce((sum, ch) => sum + advance(ch), 0) - 10)
  g.save()
  g.translate(x - width / 2, y - 50 * k)
  g.scale(k, k)
  g.lineWidth = 17
  g.strokeStyle = color
  for (const ch of letters) {
    const [, ...strokes] = GLYPHS[ch] ?? [0]
    for (const line of strokes) {
      g.beginPath()
      for (let i = 0; i < line.length; i += 2) g.lineTo(line[i], line[i + 1])
      g.stroke()
    }
    g.translate(advance(ch), 0)
  }
  g.restore()
}

/** entrance panel texture: cool dusk white panel with backlit Beroe crest halo and glowing green "ЕДИН ГРАД ЕДИН ОТБОР" */
export function entranceTexture(crest: HTMLImageElement | null) {
  const t = paint(1024, 1280, (g) => {
    const [w, h] = [1024, 1280]
    // dusk-lit composite white panel: cooler/darker edges so the pale blue-white backlit halo pops like facade2607.jpg
    const bg = g.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#8d979f')
    bg.addColorStop(0.55, '#9ba6ae')
    bg.addColorStop(0.75, '#8a959c')
    bg.addColorStop(0.84, '#6f7f80')
    bg.addColorStop(1, '#66757a')
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)

    // broad pale blue-white radial glow behind the crest
    const halo = g.createRadialGradient(w / 2, h * 0.38, 120, w / 2, h * 0.38, 470)
    halo.addColorStop(0, 'rgba(218, 242, 255, 0.95)')
    halo.addColorStop(0.5, 'rgba(175, 220, 255, 0.55)')
    halo.addColorStop(0.82, 'rgba(140, 195, 245, 0.16)')
    halo.addColorStop(1, 'rgba(140, 195, 245, 0)')
    g.fillStyle = halo
    g.fillRect(0, 0, w, h * 0.78)

    if (crest) {
      const box = 800
      const scale = Math.min(box / crest.naturalWidth, box / crest.naturalHeight)
      const [cw, ch] = [crest.naturalWidth * scale, crest.naturalHeight * scale]
      const [cx, cy] = [(w - cw) / 2, h * 0.38 - ch / 2]
      g.save()
      g.shadowColor = '#e2f6ff'
      g.shadowBlur = 54
      for (let i = 0; i < 6; i++) g.drawImage(crest, cx, cy, cw, ch)
      g.restore()
      // the real one is cut in dark metal, without the club's green
      g.filter = 'grayscale(1) brightness(0.45) contrast(1.7)'
      g.drawImage(crest, cx, cy, cw, ch)
      g.filter = 'none'
    }

    // soft green glow wash around the slogan
    const greenGlow = g.createRadialGradient(w / 2, h * 0.87, 24, w / 2, h * 0.87, 450)
    greenGlow.addColorStop(0, 'rgba(54, 255, 134, 0.48)')
    greenGlow.addColorStop(0.55, 'rgba(24, 210, 102, 0.18)')
    greenGlow.addColorStop(1, 'rgba(24, 210, 102, 0)')
    g.fillStyle = greenGlow
    g.fillRect(0, h * 0.72, w, h * 0.28)

    g.save()
    g.shadowColor = '#28ff7c'
    g.shadowBlur = 28
    for (let i = 0; i < 3; i++) slogan(g, w / 2, h * 0.87, w - 70, '#48ff92')
    slogan(g, w / 2, h * 0.87, w - 70, '#d4ffe6')
    g.restore()
  })
  t.wrapS = t.wrapT = ClampToEdgeWrapping
  return t
}

/** soft up/down architectural sconce light wash texture for AdditiveBlending on white facade pilasters */
export function sconceGlowTexture() {
  const t = paint(128, 512, (g) => {
    const [w, h] = [128, 512]
    g.fillStyle = '#000000'
    g.fillRect(0, 0, w, h)
    // smooth upward & downward light cones washing across the pilaster face like facade2607.jpg
    for (const dir of [-1, 1]) {
      const grad = g.createLinearGradient(0, h / 2, 0, h / 2 + dir * (h * 0.49))
      grad.addColorStop(0, 'rgba(255, 248, 224, 1)')
      grad.addColorStop(0.16, 'rgba(255, 228, 172, 0.72)')
      grad.addColorStop(0.45, 'rgba(235, 186, 118, 0.3)')
      grad.addColorStop(0.78, 'rgba(180, 130, 72, 0.08)')
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      g.fillStyle = grad
      g.beginPath()
      g.moveTo(w * 0.24, h / 2)
      g.lineTo(w * 0.76, h / 2)
      g.lineTo(w, h / 2 + dir * (h * 0.49))
      g.lineTo(0, h / 2 + dir * (h * 0.49))
      g.closePath()
      g.fill()
    }
    // bright soft bulb halo at fixture center
    const core = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, 54)
    core.addColorStop(0, 'rgba(255, 255, 245, 1)')
    core.addColorStop(0.4, 'rgba(255, 236, 188, 0.75)')
    core.addColorStop(1, 'rgba(0, 0, 0, 0)')
    g.fillStyle = core
    g.fillRect(0, h / 2 - 58, w, 116)
  })
  t.wrapS = t.wrapT = ClampToEdgeWrapping
  return t
}

export const ATLAS_ROW_COUNT = ATLAS_ROWS

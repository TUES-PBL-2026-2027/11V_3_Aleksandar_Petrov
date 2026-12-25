import { rng } from '../rng'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const GREEN = '#12804a'
const DEEP = '#0b5a34'
const WHITE = '#eef0ea'
const BLACK = '#17191c'

const W = 2048
const H = 2048

const RECTS = {
  club: [0, 0, 1024, 176],
  town: [1024, 0, 1024, 176],
  year: [0, 176, 1024, 176],
  crestBar: [1024, 176, 1024, 176],
  darkBar: [0, 352, 1024, 176],
  annexA: [1024, 352, 1024, 240],
  annexB: [0, 528, 1024, 240],
  slope: [0, 780, 1280, 820],
  boardLeft: [1300, 620, 740, 620],
  hallCrest: [1300, 1260, 720, 740],
}
export type BoardRect = keyof typeof RECTS

export const uvOf = (name: BoardRect): [number, number, number, number] => {
  const [x, y, w, h] = RECTS[name]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

export function boardTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const fill = (name: BoardRect, bg: string) => {
      g.fillStyle = bg
      const [x, y, w, h] = RECTS[name]
      g.fillRect(x, y, w, h)
    }
    const text = (s: string, x: number, y: number, px: number, color: string, room: number) => {
      g.fillStyle = color
      g.font = signFont(900, px)
      fillFit(g, s, x, y, room)
    }
    const badge = (x: number, y: number, size: number, alpha = 1) => {
      if (!crest) return
      g.save()
      g.globalAlpha = alpha
      const w = (size * crest.naturalWidth) / crest.naturalHeight
      g.drawImage(crest, x - w / 2, y - size / 2, w, size)
      g.restore()
    }

    // perimeter boards (green / white / black club panels)
    const bars: [BoardRect, string, string, string][] = [
      ['club', 'БЕРОЕ', GREEN, WHITE],
      ['town', 'СТАРА ЗАГОРА', WHITE, GREEN],
      ['year', 'БЕРОЕ 1916', BLACK, WHITE],
      ['crestBar', 'ЕДИН ГРАД · ЕДИН ОТБОР', GREEN, WHITE],
      ['darkBar', '1916', WHITE, BLACK],
    ]
    for (const [name, s, bg, fg] of bars) {
      const [x, y, w, h] = RECTS[name]
      fill(name, bg)
      g.fillStyle = bg === GREEN ? WHITE : GREEN
      g.fillRect(x, y + h - 14, w, 14)
      text(s, x + w / 2, y + h * 0.49, 108, fg, w - 350)
      badge(x + 88, y + h * 0.48, 128)
      badge(x + w - 88, y + h * 0.48, 128)
    }

    // big annex pitch-side panels
    for (const [name, title, sub, bg, fg] of [
      ['annexA', 'БЕРОЕ СТАРА ЗАГОРА', 'ОСНОВАН 1916', GREEN, WHITE],
      ['annexB', 'САМО БЕРОЕ', 'СТАРА ЗАГОРА · 1916', WHITE, GREEN],
    ] as const) {
      const [x, y, , h] = RECTS[name]
      fill(name, bg)
      g.fillStyle = bg === GREEN ? DEEP : GREEN
      g.fillRect(x, y, 220, h)
      badge(x + 110, y + h / 2, 165)
      text(title, x + 620, y + h * 0.38, 76, fg, 760)
      text(sub, x + 620, y + h * 0.74, 42, bg === GREEN ? '#c9ebd7' : BLACK, 760)
    }

    // NE concrete slope banner (17 x 11 m)
    {
      const [x, y, w, h] = RECTS.slope
      fill('slope', DEEP)
      g.fillStyle = GREEN
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + w * 0.62, y)
      g.lineTo(x + w * 0.46, y + h)
      g.lineTo(x, y + h)
      g.closePath()
      g.fill()
      g.fillStyle = WHITE
      g.fillRect(x, y + h - 130, w, 130)
      g.fillStyle = BLACK
      g.fillRect(x, y, w, 40)
      badge(x + 250, y + h * 0.44, 420)
      text('ПФК БЕРОЕ', x + 840, y + 255, 136, WHITE, 760)
      text('СТАРА ЗАГОРА', x + 840, y + 415, 92, '#d9f2e4', 760)
      text('1916', x + 840, y + 565, 118, WHITE, 520)
      text('ЕДИН ГРАД · ЕДИН ОТБОР · БЕРОЕ 1916', x + w / 2, y + h - 65, 52, GREEN, w - 80)
    }

    // scoreboard left 37% club panel (replacing the yellow ad)
    {
      const [x, y, w, h] = RECTS.boardLeft
      fill('boardLeft', GREEN)
      g.fillStyle = WHITE
      g.fillRect(x, y + h * 0.64, w, h * 0.36)
      g.fillStyle = DEEP
      g.fillRect(x, y, w, 34)
      badge(x + w / 2, y + h * 0.31, 290)
      text('БЕРОЕ', x + w / 2, y + h * 0.75, 108, GREEN, w - 60)
      text('СТАРА ЗАГОРА · 1916', x + w / 2, y + h * 0.91, 46, BLACK, w - 60)
    }

    // old hall end white panel with faded crest (sdb09.jpg)
    {
      const [x, y, w, h] = RECTS.hallCrest
      fill('hallCrest', '#e7ebe6')
      g.strokeStyle = '#c4ccc6'
      g.lineWidth = 10
      g.strokeRect(x + 12, y + 12, w - 24, h - 24)
      text('БЕРОЕ', x + w / 2, y + 112, 92, '#b9c9bf', 560)
      badge(x + w / 2, y + 435, 470, 0.35)
    }
  })
}

/** hand-painted fan text on the bare terrace back wall, traced from br-DSC07915.jpg and br-DSC07974.jpg (no font) */
export function graffitiTexture() {
  // 4096 x 128 (~32:1) matches the ~41 m x 1 m back wall without stretching the traced letters
  const w = 4096
  const h = 128
  const rand = rng(1916)
  return paint(w, h, (g) => {
    g.fillStyle = '#cfcfc5'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 620; i++) {
      g.fillStyle = i % 2 ? 'rgba(85,84,76,0.09)' : 'rgba(245,244,236,0.09)'
      g.fillRect(rand() * w, rand() * h, 16 + rand() * 70, 5 + rand() * 24)
    }
    // middle bays between the 4 concrete scoreboard brackets (t = 0.30, 0.43, 0.57, 0.70): green/white painted blocks
    for (const [x0, x1] of [[1280, 1520], [1810, 2060], [2390, 2630]]) {
      g.fillStyle = '#186a40'
      g.fillRect(x0, 12, x1 - x0, h - 18)
    }

    const stroke = (pts: [number, number][], close = false, lw = 14) => {
      g.beginPath()
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      if (close) g.closePath()
      g.lineWidth = lw
      g.stroke()
    }
    const curve = (draw: () => void, lw = 14) => {
      g.beginPath()
      draw()
      g.lineWidth = lw
      g.stroke()
    }

    g.strokeStyle = '#16663d'
    g.lineCap = 'round'
    g.lineJoin = 'round'

    // left bay (x 100..1120, clear of bracket 1 at ~1228): hand-painted "БЕРОЕ 1916" (br-DSC07915.jpg)
    // Б
    stroke([[120, 26], [198, 26]]); stroke([[120, 26], [120, 106]])
    curve(() => { g.moveTo(120, 62); g.lineTo(186, 62); g.quadraticCurveTo(212, 62, 212, 84); g.quadraticCurveTo(212, 106, 184, 106); g.lineTo(120, 106) })
    // Е (rounded C-like spine with mid bar)
    curve(() => { g.moveTo(318, 28); g.lineTo(266, 28); g.quadraticCurveTo(238, 30, 238, 66); g.quadraticCurveTo(238, 104, 268, 106); g.lineTo(320, 106) })
    stroke([[242, 66], [306, 66]])
    // Р
    stroke([[352, 26], [352, 108]])
    curve(() => { g.moveTo(352, 28); g.lineTo(412, 28); g.quadraticCurveTo(438, 28, 438, 50); g.quadraticCurveTo(438, 72, 410, 72); g.lineTo(352, 72) })
    // О (chunky squircle, slightly rounded bottom)
    curve(() => {
      g.moveTo(494, 28); g.lineTo(528, 28); g.quadraticCurveTo(554, 30, 554, 66)
      g.quadraticCurveTo(552, 106, 511, 106); g.quadraticCurveTo(468, 106, 468, 66); g.quadraticCurveTo(468, 30, 494, 28)
    })
    // Е
    curve(() => { g.moveTo(662, 28); g.lineTo(610, 28); g.quadraticCurveTo(582, 30, 582, 66); g.quadraticCurveTo(582, 104, 612, 106); g.lineTo(664, 106) })
    stroke([[586, 66], [650, 66]])
    // 1916
    const d1 = (x: number) => { stroke([[x, 42], [x + 26, 26], [x + 26, 106]], false, 13); stroke([[x + 4, 106], [x + 50, 106]], false, 13) }
    d1(724)
    curve(() => {
      g.moveTo(874, 62); g.lineTo(828, 62); g.quadraticCurveTo(806, 62, 806, 44)
      g.quadraticCurveTo(806, 28, 830, 28); g.lineTo(862, 28); g.quadraticCurveTo(880, 28, 880, 48)
      g.lineTo(880, 92); g.quadraticCurveTo(878, 106, 850, 106); g.lineTo(814, 106)
    }, 13)
    d1(912)
    curve(() => {
      g.moveTo(1062, 28); g.lineTo(1022, 28); g.quadraticCurveTo(1002, 30, 1002, 48)
      g.lineTo(1002, 92); g.quadraticCurveTo(1002, 106, 1026, 106); g.lineTo(1056, 106)
      g.quadraticCurveTo(1074, 106, 1074, 86); g.quadraticCurveTo(1074, 66, 1052, 66); g.lineTo(1002, 66)
    }, 13)

    // right bay (x 2960..3980, clear of bracket 4 at ~2868): hand-painted "ЗАВИНАГИ" + crest (br-DSC07974.jpg)
    const lw = 11
    curve(() => { g.moveTo(2980, 34); g.quadraticCurveTo(3044, 24, 3044, 50); g.quadraticCurveTo(3044, 66, 2998, 68); g.quadraticCurveTo(3048, 70, 3048, 92); g.quadraticCurveTo(3048, 108, 2978, 104) }, lw)
    stroke([[3074, 106], [3110, 30], [3146, 106]], false, lw); stroke([[3086, 82], [3134, 82]], false, lw)
    stroke([[3174, 30], [3174, 106]], false, lw)
    curve(() => { g.moveTo(3174, 30); g.lineTo(3218, 30); g.quadraticCurveTo(3242, 34, 3242, 48); g.quadraticCurveTo(3242, 64, 3214, 66); g.lineTo(3174, 66); g.lineTo(3222, 66); g.quadraticCurveTo(3248, 70, 3248, 86); g.quadraticCurveTo(3248, 104, 3218, 106); g.lineTo(3174, 106) }, lw)
    stroke([[3276, 30], [3276, 106], [3346, 30], [3346, 106]], false, lw)
    stroke([[3378, 30], [3378, 106]], false, lw); stroke([[3448, 30], [3448, 106]], false, lw); stroke([[3378, 66], [3448, 66]], false, lw)
    stroke([[3476, 106], [3512, 30], [3548, 106]], false, lw); stroke([[3488, 82], [3536, 82]], false, lw)
    stroke([[3576, 106], [3576, 30], [3636, 30]], false, lw)
    stroke([[3660, 30], [3660, 106], [3728, 30], [3728, 106]], false, lw)
    // small hand-painted club shield on far right
    stroke([[3786, 40], [3842, 40], [3842, 78], [3814, 100], [3786, 78]], true, 7)
    stroke([[3802, 54], [3828, 54]], false, 6)
    stroke([[3802, 54], [3802, 82], [3828, 82], [3828, 68], [3802, 68]], false, 6)
  })
}

/** 2.5 m bay of the green front fence: light green mesh above, bold green diamond/zigzag lattice in the lower 0.5 m */
export const greenFenceTexture = () => paint(256, 256, (g) => {
  // light green wire mesh over the whole bay
  g.strokeStyle = 'rgba(72, 134, 96, 0.72)'
  g.lineWidth = 2
  for (let x = 0; x <= 256; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke() }
  for (let y = 0; y <= 256; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke() }
  // horizontal steel bars: top, transition at lower 0.5 m (~y=180), bottom
  g.fillStyle = '#2d7d52'
  g.fillRect(0, 2, 256, 6)
  g.fillRect(0, 178, 256, 7)
  g.fillRect(0, 248, 256, 8)
  // green X-zigzag lattice in the lower 0.5 m (y 180..252)
  g.strokeStyle = '#2f8255'
  g.lineWidth = 7
  g.beginPath()
  for (let x = 0; x < 256; x += 64) {
    g.moveTo(x, 182); g.lineTo(x + 64, 250)
    g.moveTo(x + 64, 182); g.lineTo(x, 250)
  }
  g.stroke()
})

/** rusty-grey vertical bar fence (~2.2 m) in front of the bare standing terrace */
export const rustyFenceTexture = () => paint(256, 256, (g) => {
  g.fillStyle = '#979184'
  for (let x = 4; x < 256; x += 14) g.fillRect(x, 0, 5, 256)
  g.fillStyle = '#857e70'
  for (const y of [4, 78, 168, 244]) g.fillRect(0, y, 256, 8)
})

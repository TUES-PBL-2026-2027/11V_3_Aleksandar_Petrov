import { RepeatWrapping } from 'three'
import { paint } from './canvasTextures'
import { fillFit, panelUv, signFont } from './signFont'

const BLUE = '#1f5fc4'
const DARK = '#1b2f66'
const WHITE = '#edf0f4'

const W = 1024
const H = 1450

/** pixel rectangles of the club panel atlas: low front-fence boards and tall rear-stand boards */
const RECTS = {
  low0: [0, 0, 512, 160],
  low1: [512, 0, 512, 160],
  low2: [0, 160, 512, 160],
  low3: [512, 160, 512, 160],
  low4: [0, 320, 512, 160],
  low5: [512, 320, 512, 160],
  tall0: [0, 490, 512, 260],
  tall1: [512, 490, 512, 260],
  tall2: [0, 758, 512, 260],
  tall3: [512, 758, 512, 260],
  // for boards too short for a word beside the crest
  lowCrest: [0, 1024, 340, 160],
  lowYear: [340, 1024, 340, 160],
  tallCrest: [0, 1188, 340, 260],
  tallYear: [340, 1188, 340, 260],
} as const

export type PanelKey = keyof typeof RECTS
const SHEET = { w: W, h: H, rects: RECTS }
/** the picture of the `i`th board; `board` is its width / height */
export const lowUv = (i: number, board: number) => panelUv(SHEET, ['low0', 'low1', 'low2', 'low3', 'low4', 'low5'], ['lowCrest', 'lowYear'], i, board)
export const tallUv = (i: number, board: number) => panelUv(SHEET, ['tall0', 'tall1', 'tall2', 'tall3'], ['tallCrest', 'tallYear'], i, board)

export function boardTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const fill = (name: PanelKey, bg: string) => {
      const [x, y, w, h] = RECTS[name]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      g.strokeStyle = 'rgba(20,34,68,0.22)'
      g.lineWidth = 4
      g.strokeRect(x + 2, y + 2, w - 4, h - 4)
    }
    const text = (s: string, x: number, y: number, px: number, color: string, room: number) => {
      g.fillStyle = color
      g.font = signFont(800, px, false, 'plain')
      fillFit(g, s, x, y, room)
    }
    const badge = (x: number, y: number, size: number) => {
      if (crest) g.drawImage(crest, x - size / 2, y - size / 2, size, size)
    }

    const lows: [PanelKey, string, string, string, boolean][] = [
      ['low0', 'ДУНАВ', WHITE, DARK, true],
      ['low1', 'РУСЕ', DARK, WHITE, true],
      ['low2', 'ОБЩИНА РУСЕ', WHITE, BLUE, false],
      ['low3', 'ФК ДУНАВ 1949', BLUE, WHITE, false],
      ['low4', '1949', WHITE, DARK, true],
      ['low5', 'ДУНАВ РУСЕ', DARK, WHITE, false],
    ]
    for (const [key, label, bg, fg, showCrest] of lows) {
      const [x, y, w, h] = RECTS[key]
      fill(key, bg)
      text(label, x + w / 2 + (showCrest ? 56 : 0), y + h / 2 + 3, label.length > 8 ? 58 : 78, fg, showCrest ? 270 : 390)
      if (showCrest) badge(x + 108, y + h / 2, 108)
    }

    const talls: [PanelKey, string, string, string, string][] = [
      ['tall0', 'ДУНАВ', 'РУСЕ', WHITE, DARK],
      ['tall1', 'ФК ДУНАВ', '1949', DARK, WHITE],
      ['tall2', 'ОБЩИНА', 'РУСЕ', WHITE, BLUE],
      ['tall3', 'ДУНАВ', '1949', BLUE, WHITE],
    ]
    for (const [key, top, sub, bg, fg] of talls) {
      const [x, y, w, h] = RECTS[key]
      fill(key, bg)
      text(top, x + w / 2 + 66, y + h * 0.37, 72, fg, 226)
      text(sub, x + w / 2 + 66, y + h * 0.72, 56, fg, 226)
      badge(x + 138, y + h / 2, 126)
    }

    for (const [key, size] of [['lowCrest', 116], ['tallCrest', 190]] as const) {
      const [x, y, w, h] = RECTS[key]
      fill(key, WHITE)
      badge(x + w / 2, y + h / 2, size)
    }
    for (const [key, px] of [['lowYear', 64], ['tallYear', 68]] as const) {
      const [x, y, w, h] = RECTS[key]
      fill(key, DARK)
      text('1949', x + w / 2, y + h / 2 + 3, px, WHITE, 200)
    }
  })
}

/** thin vertical steel bars (tinted by vertex color so blue fences and orange gates share one draw call) */
export function barTexture() {
  const t = paint(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.fillStyle = '#ffffff'
    for (let x = 8; x < 256; x += 24) g.fillRect(x, 0, 2.2, 256)
    g.fillRect(0, 126, 256, 3.5)
  })
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  return t
}

/** fine wire mesh (tinted by vertex color for blue curve fences and green throwing cage net) */
export function meshTexture() {
  const t = paint(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.strokeStyle = '#ffffff'
    g.lineWidth = 2.8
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

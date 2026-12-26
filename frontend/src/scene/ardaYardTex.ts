import { ClampToEdgeWrapping, RepeatWrapping } from 'three'
import { rng } from '../rng'
import { paint } from './canvasTextures'
import { noise } from './grass'
import { PITCH_HX, R_IN, TRK_CZ, TRK_N, TRK_S } from './ardaYardKit'
import { fillFit, panelUv, signFont } from './signFont'

const BLUE = '#1c4fa8'
const DARK = '#17318f'
const WHITE = '#f0f3f7'

const W = 1024
const H = 684

const RECTS = {
  p0: [0, 0, 512, 168],
  p1: [512, 0, 512, 168],
  p2: [0, 170, 512, 168],
  p3: [512, 170, 512, 168],
  p4: [0, 340, 512, 172],
  p5: [512, 340, 512, 172],
  // for boards too short for a word beside the crest
  crest: [0, 514, 340, 168],
  year: [340, 514, 340, 168],
} as const

type PanelKey = keyof typeof RECTS
/** the picture of the `i`th board; `board` is its width / height */
export const boardUv = (i: number, board: number) =>
  panelUv<PanelKey>({ w: W, h: H, rects: RECTS }, ['p0', 'p1', 'p2', 'p3', 'p4', 'p5'], ['crest', 'year'], i, board)

/** alternating blue and white club panels: „АРДА“, „ПФК АРДА“, „КЪРДЖАЛИ“, „1924“ and crest */
export function boardTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const items: [PanelKey, string, string, string, boolean][] = [
      ['p0', 'АРДА', DARK, WHITE, true],
      ['p1', 'ПФК АРДА', WHITE, BLUE, true],
      ['p2', 'КЪРДЖАЛИ', BLUE, WHITE, false],
      ['p3', '1924', WHITE, DARK, true],
      ['p4', 'ПФК АРДА 1924', DARK, WHITE, false],
      ['p5', 'АРДА КЪРДЖАЛИ', WHITE, BLUE, false],
    ]
    for (const [key, label, bg, fg, badge] of items) {
      const [x, y, w, h] = RECTS[key]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      g.strokeStyle = 'rgba(18,36,78,0.2)'
      g.lineWidth = 4
      g.strokeRect(x + 2, y + 2, w - 4, h - 4)
      g.fillStyle = fg
      g.font = signFont(700, label.length > 9 ? 62 : 90, false, 'condensed')
      fillFit(g, label, x + w / 2 + (badge ? 56 : 0), y + h / 2 + 3, badge ? 256 : 370)
      if (badge && crest) g.drawImage(crest, x + 62, y + (h - 108) / 2, 108, 108)
    }
    for (const [key, bg] of [['crest', WHITE], ['year', DARK]] as const) {
      const [x, y, w, h] = RECTS[key]
      g.fillStyle = bg
      g.fillRect(x, y, w, h)
      g.fillStyle = WHITE
      g.font = signFont(700, 76, false, 'condensed')
      if (key === 'year') g.fillText('1924', x + w / 2, y + h / 2 + 3)
      else if (crest) g.drawImage(crest, x + (w - 124) / 2, y + (h - 124) / 2, 124, 124)
    }
  })
}

/** concentric ring-mown lawn for the two D-ends inside the track, matching Pitch.tsx turf colours */
export function endLawnTexture() {
  const [tw, th] = [1024, 512]
  const [spanX, spanZ] = [164, 76]
  const cuts = [[0x77, 0xaf, 0x31], [0x61, 0x94, 0x2a]]
  const rand = rng(1924)
  const tex = paint(tw, th, (g) => {
    const px = g.createImageData(tw, th)
    for (let row = 0; row < th; row++) {
      const z = ((row + 0.5) / th - 0.5) * spanZ
      const rowLight = 1.13 - 0.18 * Math.min(1.15, (z / 34) ** 2)
      for (let col = 0; col < tw; col++) {
        const x = ((col + 0.5) / tw - 0.5) * spanX
        const cx = x >= 0 ? TRK_N : TRK_S
        const r = Math.hypot(x - cx, z - TRK_CZ)
        // concentric rings mown ~3.8 m wide round each D-end
        const ring = Math.floor(Math.max(0, R_IN - r) / 3.8) & 1
        const cut = cuts[ring]
        const edgeFade = Math.min(1, Math.max(0, (Math.abs(x) - PITCH_HX + 2) / 4))
        const falloff = 0.09 + 0.04 * edgeFade
        const patches = 0.09 * (noise(x / 13, z / 13) - 0.5) + 0.07 * (noise(x / 4.5 + 31, z / 4.5) - 0.5)
        const light = (rowLight - falloff) * (1 + patches)
        const grain = (rand() - 0.5) * 11
        const i = (row * tw + col) * 4
        px.data[i] = cut[0] * light + grain
        px.data[i + 1] = cut[1] * light + grain
        px.data[i + 2] = cut[2] * light + grain
        px.data[i + 3] = 255
      }
    }
    g.putImageData(px, 0, 0)
  })
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping
  return tex
}

/** fine see-through diamond wire mesh for the front wall fence */
export function wireMeshTexture() {
  const t = paint(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.strokeStyle = '#c5ccd4'
    g.lineWidth = 2.1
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

/** slender vertical bars for the rear rail and outer perimeter fence (tinted by vertex color) */
export function barFenceTexture() {
  const t = paint(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.fillStyle = '#ffffff'
    for (let x = 8; x < 256; x += 26) g.fillRect(x, 0, 2.5, 256)
    g.fillRect(0, 124, 256, 3.5)
  })
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  return t
}

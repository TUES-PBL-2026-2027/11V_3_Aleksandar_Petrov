import { Color } from 'three'
import { type Bag, type V } from './ivayloYardKit'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'
import type { SignFace } from '../stadium/types'

export const BLUE = '#1c4fa8'
export const SKY = '#4aa0e0'
export const WHITE = '#eef0f3'
export const RED = '#c22f35'

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number, crest: HTMLImageElement | null, marks: (HTMLImageElement | null)[]) => void
const SIZE = 2048

const fill = (g: CanvasRenderingContext2D, colour: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = colour
  g.fillRect(x, y, w, h)
}
export function write(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, room: number, colour: string, face: SignFace = 'wide', weight = 800) {
  g.fillStyle = colour
  g.font = signFont(weight, size, false, face)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  fillFit(g, text, x, y, room)
}
export function badge(g: CanvasRenderingContext2D, crest: HTMLImageElement | null, x: number, y: number, size: number) {
  if (!crest) return
  const k = size / Math.max(crest.width, crest.height)
  g.drawImage(crest, x - crest.width * k / 2, y - crest.height * k / 2, crest.width * k, crest.height * k)
}

/** a club board: up to two lines, the crest at the left where asked */
export const board = (text: string, bg: string, fg: string, crest = false, face: SignFace = 'wide', weight = 800): Draw => (g, w, h, image) => {
  fill(g, bg, 0, 0, w, h)
  const lines = text.split('\n')
  const left = crest && w > h * 1.6 ? h * 0.9 : 0
  lines.forEach((line, i) => write(g, line, left + (w - left) / 2, h * (i + 0.5) / lines.length + h * 0.02, h * (lines.length > 1 ? 0.3 : 0.48), w - left - h * 0.25, fg, face, weight))
  if (left) badge(g, image, h * 0.55, h / 2, h * 0.8)
}
export const crestBoard = (bg: string): Draw => (g, w, h, image) => {
  fill(g, bg, 0, 0, w, h)
  badge(g, image, w / 2, h / 2, Math.min(w, h) * 0.86)
}
export const flag: Draw = (g, w, h) => ['#f2f3f5', '#00966e', '#d62612'].forEach((c, i) => fill(g, c, w * i / 3, 0, w / 3 + 1, h))
export const euFlag: Draw = (g, w, h) => {
  fill(g, '#1a3a94', 0, 0, w, h)
  g.fillStyle = '#f5c518'
  const r = Math.min(w, h) * 0.32
  for (let i = 0; i < 12; i++) {
    const [x, y] = [w / 2 + r * Math.cos(i * Math.PI / 6), h / 2 + r * Math.sin(i * Math.PI / 6)]
    g.beginPath()
    for (let k = 0; k < 10; k++) {
      const [a, d] = [-Math.PI / 2 + k * Math.PI / 5, r * (k % 2 ? 0.07 : 0.18)]
      g.lineTo(x + d * Math.cos(a), y + d * Math.sin(a))
    }
    g.fill()
  }
}

/** boards painted onto one sheet, each in its own proportions, so no letter is ever stretched */
export function sheet() {
  const items = new Map<string, { x: number; y: number; w: number; h: number; draw: Draw }>()
  let x = 0
  let y = 0
  let tall = 0
  const uv = (key: string, mw: number, mh: number, draw: Draw, ppm = 56): [number, number, number, number] => {
    const id = `${key}|${mw.toFixed(2)}|${mh.toFixed(2)}`
    let item = items.get(id)
    if (!item) {
      const [w, h] = [Math.round(mw * ppm), Math.round(mh * ppm)]
      if (x + w > SIZE) [x, y, tall] = [0, y + tall + 4, 0]
      items.set(id, item = { x, y, w, h, draw })
      x += w + 4
      tall = Math.max(tall, h)
    }
    return [item.x / SIZE, 1 - (item.y + item.h) / SIZE, (item.x + item.w) / SIZE, 1 - item.y / SIZE]
  }
  const texture = (crest: HTMLImageElement | null, marks: (HTMLImageElement | null)[]) => paint(SIZE, SIZE, (g) => {
    fill(g, `#${new Color(BLUE).getHexString()}`, 0, 0, SIZE, SIZE)
    for (const { x, y, w, h, draw } of items.values()) {
      g.save()
      g.translate(x, y)
      g.beginPath()
      g.rect(0, 0, w, h)
      g.clip()
      draw(g, w, h, crest, marks)
      g.restore()
    }
  })
  /** an upright board from `a` to `b` (bottom corners, left then right as read) */
  const put = (bag: Bag, key: string, a: V, b: V, height: number, draw: Draw, ppm?: number) => {
    const w = Math.hypot(b[0] - a[0], b[2] - a[2])
    bag.quad('panel', a, b, [b[0], b[1] + height, b[2]], [a[0], a[1] + height, a[2]], uv(key, w, height, draw, ppm))
  }
  return { uv, put, texture }
}
export type Sheet = ReturnType<typeof sheet>

/** the club boards in turn */
export const CLUB: [string, Draw][] = [
  ['club', board('ПФК МОНТАНА', WHITE, BLUE, true)],
  ['year', board('МОНТАНА 1921', BLUE, WHITE, true)],
  ['north', board('ГОРДОСТ НА СЕВЕРОЗАПАДА', SKY, WHITE)],
  ['fc', board('ФК МОНТАНА', RED, WHITE, true)],
  ['ground', board('СТАДИОН ОГОСТА', WHITE, BLUE)],
]

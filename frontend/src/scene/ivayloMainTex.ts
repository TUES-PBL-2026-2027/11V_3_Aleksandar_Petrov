import { ClampToEdgeWrapping } from 'three'
import { rng } from '../rng'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

/** pale concrete shell, streaked from front to back along the board joints */
export function shellTexture() {
  return paint(512, 512, (g) => {
    const rand = rng(1958)
    g.fillStyle = '#c6beb2'
    g.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 13) {
      g.fillStyle = `rgba(90,78,62,${rand() * 0.09})`
      g.fillRect(x, 0, 13, 512)
      g.fillStyle = 'rgba(80,70,58,0.14)'
      g.fillRect(x, 0, 1, 512)
    }
    for (let i = 0; i < 46; i++) {
      g.fillStyle = `rgba(96,80,58,${0.03 + rand() * 0.08})`
      g.fillRect(Math.floor(rand() * 39) * 13, rand() * 512, 3 + rand() * 10, 40 + rand() * 180)
    }
  })
}

const W = 1280
const H = 900
type Rect = [x: number, y: number, w: number, h: number]
/** each picture has the proportions of its board */
const RECTS = {
  town: [0, 0, 1240, 180], tent: [0, 190, 680, 88], home: [0, 290, 720, 130], exit: [0, 430, 720, 130],
  entry: [0, 570, 800, 220], ring: [820, 570, 320, 240],
} satisfies Record<string, Rect>
export const UV = Object.fromEntries(Object.entries(RECTS).map(([k, [x, y, w, h]]) =>
  [k, [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]])) as Record<keyof typeof RECTS, number[]>

/** old cyrillic capitals traced from the board: advance, then strokes on a 100 high grid; `t` marks a thin one */
const GLYPHS: Record<string, [number, string[]]> = {
  О: [70, ['M35 5C-2 8 -2 92 35 95', 'M35 5C72 8 72 92 35 95', 't M35 5h1', 't M35 95h1']],
  Б: [62, ['M14 5V95', 't M2 5H56V24', 't M14 48C68 42 70 100 14 95H2']],
  Щ: [96, ['M14 5V92', 'M45 5V92', 'M76 5V92', 't M2 5H26', 't M33 5H57', 't M64 5H88', 't M4 93H90V112']],
  И: [72, ['M14 5V95', 'M58 5V95', 't M58 22L14 80', 't M2 5H26', 't M46 5H70', 't M2 95H26', 't M46 95H70']],
  Н: [72, ['M14 5V95', 'M58 5V95', 't M14 50H58', 't M2 5H26', 't M46 5H70', 't M2 95H26', 't M46 95H70']],
  А: [74, ['t M8 95L37 5', 'M37 5L64 95', 't M20 64H52', 't M0 95H20', 't M50 95H74']],
  В: [64, ['M14 5V95', 't M2 5H30C62 5 60 46 14 48', 't M14 48C70 46 68 100 26 95H2']],
  Е: [60, ['M14 5V95', 't M2 5H52V24', 't M14 50H40M40 38V62', 't M2 95H54V74']],
  Л: [70, ['t M2 95C22 95 18 40 26 5H64', 'M54 5V95', 't M44 95H68']],
  К: [68, ['M14 5V95', 't M14 54L54 5', 'M28 40C48 50 46 95 64 95', 't M2 5H26', 't M2 95H26']],
  Т: [66, ['M33 5V95', 't M4 26V5H62V26', 't M20 95H46']],
  Ъ: [74, ['M28 5V95', 't M2 24V5H28', 't M28 48C80 42 82 100 28 95H16']],
  Р: [62, ['M14 5V108', 't M14 5C68 0 68 62 14 54', 't M2 5H14']],
  ' ': [34, []],
}

function lettering(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, most: number, room: number) {
  const wide = [...text].reduce((w, c) => w + GLYPHS[c][0] + 9, -9)
  const cap = Math.min(most, room * 100 / wide)
  g.save()
  g.translate(cx - wide * cap / 200, cy - cap / 2)
  g.scale(cap / 100, cap / 100)
  g.strokeStyle = '#ffffff'
  g.lineJoin = 'miter'
  for (const c of text) {
    const [advance, strokes] = GLYPHS[c]
    for (const s of strokes) {
      g.lineWidth = s.startsWith('t') ? 6 : 13
      g.stroke(new Path2D(s.replace(/^t /, '')))
    }
    g.translate(advance + 9, 0)
  }
  g.restore()
}

function crestAt(g: CanvasRenderingContext2D, crest: HTMLImageElement | null, cx: number, cy: number, h: number) {
  if (!crest) return
  const w = h * crest.width / crest.height
  g.drawImage(crest, cx - w / 2, cy - h / 2, w, h)
}

export function signTexture(crest: HTMLImageElement | null, tent: HTMLImageElement | null) {
  const t = paint(W, H, (g) => {
    const ground = (k: keyof typeof RECTS, colour: string) => {
      g.fillStyle = colour
      g.fillRect(...RECTS[k])
    }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const write = (text: string, x: number, y: number, px: number, room: number, colour: string) => {
      g.fillStyle = colour
      g.font = signFont(800, px, false, 'plain')
      fillFit(g, text, x, y, room)
    }
    ground('town', '#6c2f8f')
    crestAt(g, crest, 90, 90, 150)
    lettering(g, 'ОБЩИНА ВЕЛИКО ТЪРНОВО', 702, 86, 92, 1030)
    ground('tent', '#6c2f8f')
    // „СТАДИОН ... ИВАЙЛО“ with the sports enterprise's mark, traced (shots/ref/ivaylo/trace-tent.py)
    if (tent) g.drawImage(tent, 10, 190, 660, 88)
    for (const [k, y] of [['home', 290], ['exit', 430]] as const) {
      ground(k, '#eceae6')
      crestAt(g, crest, k === 'home' ? 75 : 360, y + 65, 100)
      if (k === 'home') write('ЗА ДОМАКИНИ', 420, y + 68, 62, 560, '#2b2150')
    }
    ground('entry', '#5b3fa8')
    crestAt(g, crest, 130, 680, 180)
    write('ЕТЪР', 500, 686, 150, 500, '#ffffff')
    ground('ring', '#eceae6')
    g.strokeStyle = '#2f62b5'
    g.lineWidth = 26
    g.beginPath()
    g.ellipse(980, 690, 120, 74, 0, 0, Math.PI * 2)
    g.stroke()
  })
  t.wrapS = t.wrapT = ClampToEdgeWrapping
  return t
}

import { paint } from './canvasTextures'
import { drawLine, lineWidth } from './signFont'

const PX = 64
const W = 1024
const H = 1024
const GREEN = '#0f5a34'
const LIGHT = '#138a3e'
const WHITE = '#eef0ec'
const RED = '#d8232a'

/** every picture and the size in metres of the board it hangs on */
export const PICTURES = {
  yantra: [4, 0.9], club: [4, 0.9], town: [4, 0.9], smiths: [4, 0.9], nick: [4, 0.9], crest: [4, 0.9],
  b2: [1.1, 0.72], b1: [1.1, 0.72], a1: [1.1, 0.72], v1: [1.1, 0.72], v2: [1.1, 0.72],
  mural: [14, 1.9], canopy: [14, 0.55], sign: [10, 1.1], badge: [1.6, 1.6], home: [3.2, 0.45], away: [3.2, 0.45],
} as const
export type Picture = keyof typeof PICTURES
export const BOARDS: Picture[] = ['yantra', 'smiths', 'club', 'crest', 'town', 'nick']

/** where each picture lies on the sheet, in pixels */
const rects = (() => {
  let [x, y, row] = [0, 0, 0]
  return Object.fromEntries((Object.keys(PICTURES) as Picture[]).map((key) => {
    const [w, h] = PICTURES[key].map((m) => Math.round(m * PX))
    if (x + w > W) [x, y, row] = [0, y + row + 4, 0]
    const rect = [x, y, w, h]
    x += w + 4
    row = Math.max(row, h)
    return [key, rect]
  })) as Record<Picture, number[]>
})()

export const uvOf = (key: Picture) => {
  const [x, y, w, h] = rects[key]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}

/** the club's wordmark and its handwritten motto, traced as white shapes from the season card poster */
export function panelTexture(crest: HTMLImageElement | null, word: HTMLImageElement | null, motto: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    /** a line centred at cx with its capitals `cap` tall, smaller if `room` is too short */
    const text = (words: string, cx: number, cy: number, cap: number, color: string, room: number) => {
      const line = { text: words, face: 'plain' as const }
      const size = Math.min(cap, cap * room / lineWidth(g, line, cap))
      drawLine(g, line, cx - lineWidth(g, line, size) / 2, cy + size / 2, size, color)
    }
    const image = (cx: number, cy: number, h: number) => {
      if (crest) g.drawImage(crest, cx - h * crest.width / crest.height / 2, cy - h / 2, h * crest.width / crest.height, h)
    }
    const traced = (mark: HTMLImageElement | null, cx: number, cy: number, width: number, height: number, color: string) => {
      if (!mark) return
      const k = Math.min(width / mark.width, height / mark.height)
      const [w, h] = [Math.round(mark.width * k), Math.round(mark.height * k)]
      const tint = Object.assign(document.createElement('canvas'), { width: w, height: h })
      const t = tint.getContext('2d')!
      t.drawImage(mark, 0, 0, w, h)
      t.globalCompositeOperation = 'source-in'
      t.fillStyle = color
      t.fillRect(0, 0, w, h)
      g.drawImage(tint, cx - w / 2, cy - h / 2)
    }
    const board = (key: Picture, back: string, draw: (w: number, h: number) => void) => {
      const [x, y, w, h] = rects[key]
      g.save()
      g.translate(x, y)
      g.beginPath()
      g.rect(0, 0, w, h)
      g.clip()
      g.fillStyle = back
      g.fillRect(0, 0, w, h)
      draw(w, h)
      g.restore()
    }
    const plain = (key: Picture, words: string, back: string, color: string) => board(key, back, (w, h) => text(words, w / 2, h / 2, h * 0.52, color, w * 0.9))
    const marked = (key: Picture, back: string, color: string) => board(key, back, (w, h) => traced(word, w / 2, h / 2, w * 0.8, h * 0.66, color))
    marked('yantra', GREEN, WHITE)
    marked('club', WHITE, GREEN)
    plain('town', 'ОБЩИНА ГАБРОВО', WHITE, '#6d7278')
    board('smiths', WHITE, (w, h) => traced(motto, w / 2, h / 2, w * 0.9, h * 0.86, GREEN))
    plain('nick', 'КОВАЧИТЕ', WHITE, RED)
    board('crest', WHITE, (w, h) => {
      g.fillStyle = GREEN
      g.fillRect(h * 0.1, 0, h * 1.2, h)
      image(h * 0.7, h / 2, h * 0.86)
      traced(word, (w + h * 1.3) / 2, h / 2, w - h * 1.6, h * 0.66, GREEN)
    })
    for (const [key, sector, block] of [['b1', 'Б', 1], ['b2', 'Б', 2], ['a1', 'А', 1], ['v1', 'В', 1], ['v2', 'В', 2]] as const) {
      board(key, WHITE, (w, h) => {
        text('СЕКТОР', w / 2, h * 0.16, h * 0.16, LIGHT, w * 0.9)
        text(sector, w / 2, h * 0.5, h * 0.34, LIGHT, w * 0.9)
        text(`БЛОК ${block}`, w / 2, h * 0.84, h * 0.16, LIGHT, w * 0.9)
      })
    }
    board('mural', '#e6e8e2', (w, h) => {
      g.fillStyle = LIGHT
      g.beginPath()
      g.moveTo(w * 0.12, h)
      g.bezierCurveTo(w * 0.35, h * 0.3, w * 0.6, h * 0.95, w, h * 0.12)
      g.lineTo(w, h * 0.5)
      g.bezierCurveTo(w * 0.65, h, w * 0.4, h * 0.7, w * 0.25, h)
      g.fill()
      for (let i = 0; i < 260; i++) {
        g.fillStyle = [GREEN, LIGHT, '#59615c', RED][i * 7 % 11 % 4]
        g.beginPath()
        g.arc(w * (0.68 + (i * 0.618 % 1) * 0.31), h * (0.45 + (i * 0.377 % 1) * 0.52), 3, 0, 7)
        g.fill()
      }
      traced(word, w * 0.38, h * 0.3, w * 0.42, h * 0.42, GREEN)
    })
    marked('canopy', '#14452f', WHITE)
    plain('sign', 'ФК ЯНТРА ГАБРОВО', WHITE, GREEN)
    board('badge', '#e9e8e2', (w, h) => image(w / 2, h / 2, h * 0.92))
    plain('home', 'ДОМАКИНИ', WHITE, GREEN)
    plain('away', 'ГОСТИ', WHITE, GREEN)
  })
}

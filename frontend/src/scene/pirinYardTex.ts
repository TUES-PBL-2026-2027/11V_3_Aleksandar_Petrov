import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'
import type { V } from './ivayloYardKit'
import type { Bag } from './ivayloYardKit'

const W = 2048
const H = 1536
const GREEN = '#0f7a43'
const NAVY = '#10262a'
const YELLOW = '#e3b51c'
const WHITE = '#eef0ea'

/** every printed thing and its size in metres; each gets a cell of the same proportions */
const SIZES = {
  house: [16, 2.6], club: [6.3, 1.05], canopy: [9, 0.9], mast: [5, 2], crest: [3.4, 4.5], pane: [1.4, 1.9],
  home: [5.6, 0.4], away: [5.6, 0.4], bg: [1.5, 0.9], eu: [1.5, 0.9],
  low0: [3.95, 1], low1: [3.95, 1], low2: [3.95, 1],
  high0: [3.95, 1.6], high1: [3.95, 1.6], high2: [3.95, 1.6], high3: [3.95, 1.6], high4: [3.95, 1.6], high5: [3.95, 1.6],
} as const
export type Sign = keyof typeof SIZES
const PPM: Partial<Record<Sign, number>> = { house: 120, crest: 100, pane: 100, club: 130 }

/** shelves of cells, left to right */
const CELLS = (() => {
  const cells = {} as Record<Sign, [number, number, number, number]>
  let [x, y, row] = [0, 0, 0]
  for (const key of Object.keys(SIZES) as Sign[]) {
    const [w, h] = SIZES[key].map((m) => Math.round(m * (PPM[key] ?? 90)))
    if (x + w > W) [x, y, row] = [0, y + row + 8, 0]
    cells[key] = [x, y, w, h]
    x += w + 8
    row = Math.max(row, h)
  }
  return cells
})()

export function signAtlas(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const cell = (key: Sign, bg: string | null, draw: (w: number, h: number) => void) => {
      const [x, y, w, h] = CELLS[key]
      g.save()
      g.translate(x, y)
      g.beginPath()
      g.rect(0, 0, w, h)
      g.clip()
      if (bg) {
        g.fillStyle = bg
        g.fillRect(0, 0, w, h)
      }
      draw(w, h)
      g.restore()
    }
    const word = (text: string, x: number, y: number, px: number, color: string, room: number, face: 'wide' | 'plain' = 'wide', weight = 800) => {
      g.font = signFont(weight, px, false, face)
      g.fillStyle = color
      fillFit(g, text, x, y, room)
    }
    const badge = (cx: number, cy: number, h: number) => {
      if (crest) g.drawImage(crest, cx - h * crest.width / crest.height / 2, cy - h / 2, h * crest.width / crest.height, h)
    }
    cell('house', NAVY, (w, h) => {
      word('ПИРИН', w * 0.23, h * 0.53, h * 0.66, YELLOW, w * 0.36)
      badge(w / 2, h / 2, h * 0.9)
      word('ПИРИН', w * 0.77, h * 0.53, h * 0.66, YELLOW, w * 0.36)
    })
    cell('club', null, (w, h) => word('ФК ПИРИН', w / 2, h * 0.54, h * 1.1, GREEN, w * 0.98))
    cell('canopy', WHITE, (w, h) => {
      g.textBaseline = 'alphabetic'
      word('СТАДИОН', w * 0.14, h * 0.78, h * 0.44, GREEN, w * 0.24, 'wide', 600)
      word('„ХРИСТО БОТЕВ“', w * 0.63, h * 0.78, h * 0.72, GREEN, w * 0.7)
      g.textBaseline = 'middle'
    })
    cell('mast', NAVY, (w, h) => {
      word('ПИРИН', w / 2, h * 0.36, h * 0.46, WHITE, w * 0.9)
      word('1922', w / 2, h * 0.76, h * 0.34, YELLOW, w * 0.8)
    })
    cell('crest', null, (w, h) => badge(w / 2, h / 2, h))
    cell('pane', WHITE, (w, h) => badge(w / 2, h / 2, h * 0.9))
    cell('home', '#0f5a3c', (w, h) => word('ДОМАКИНИ', w / 2, h * 0.54, h * 0.8, WHITE, w * 0.9, 'plain'))
    cell('away', '#0f5a3c', (w, h) => word('ГОСТИ', w / 2, h * 0.54, h * 0.8, WHITE, w * 0.9, 'plain'))
    cell('bg', null, (w, h) => ['#e8e8e4', '#1f8a52', '#c8322e'].forEach((c, i) => {
      g.fillStyle = c
      g.fillRect(0, i * h / 3, w, h / 3 + 1)
    }))
    cell('eu', '#1d2f7a', (w, h) => {
      g.fillStyle = '#e8c42a'
      for (let i = 0; i < 12; i++) {
        g.beginPath()
        g.arc(w / 2 + Math.cos(i * Math.PI / 6) * h * 0.3, h / 2 + Math.sin(i * Math.PI / 6) * h * 0.3, h * 0.04, 0, Math.PI * 2)
        g.fill()
      }
    })
    const low: [Sign, string, string, string][] = [['low0', GREEN, WHITE, 'ФК ПИРИН'], ['low1', WHITE, GREEN, 'ОРЛИТЕ'], ['low2', NAVY, WHITE, '1922']]
    for (const [key, bg, fg, text] of low) cell(key, bg, (w, h) => {
      // the real „ФК ПИРИН“ board carries the crest at its right end
      const mark = key === 'low0'
      word(text, mark ? w * 0.42 : w / 2, h * 0.54, h * 0.6, fg, w * (mark ? 0.72 : 0.86), 'plain')
      if (mark) badge(w * 0.89, h / 2, h * 0.9)
    })
    const high: [Sign, string, string, string][] = [['high0', GREEN, WHITE, 'ПИРИН'], ['high1', WHITE, GREEN, 'ФК ПИРИН'], ['high2', NAVY, YELLOW, 'БЛАГОЕВГРАД'], ['high3', WHITE, '#c8202e', '1922'], ['high4', '#14181a', WHITE, 'ОРЛИТЕ']]
    for (const [key, bg, fg, text] of high) cell(key, bg, (w, h) => word(text, w / 2, h * 0.54, h * 0.44, fg, w * 0.88, 'plain'))
    cell('high5', WHITE, (w, h) => badge(w / 2, h / 2, h * 0.92))
  })
}

/** a printed face: bottom left, bottom right, top right, top left as its reader sees it; `part` takes a slice across */
export function sign(bag: Bag, key: Sign, a: V, b: V, c: V, d: V, part: [number, number] = [0, 1]) {
  const [x, y, w, h] = CELLS[key]
  bag.quad('sign', a, b, c, d, [(x + w * part[0]) / W, 1 - (y + h) / H, (x + w * part[1]) / W, 1 - y / H])
}

import { rng } from '../rng'
import { paint } from './canvasTextures'
import { fillFit, panelUv, signFont } from './signFont'

const W = 1024
const H = 1024
const GREEN = '#0f7a43'
const WHITE = '#f2f1ea'
const RECTS = {
  p0: [0, 0, 420, 100], p1: [512, 0, 420, 100], p2: [0, 104, 420, 100], p3: [512, 104, 420, 100], crest: [0, 208, 200, 100],
  spirit: [0, 312, 1000, 100], will: [0, 416, 1000, 100], portrait: [0, 520, 340, 400],
  n1: [350, 520, 60, 100], n2: [414, 520, 60, 100], n3: [478, 520, 60, 100], n4: [542, 520, 60, 100],
  n5: [606, 520, 60, 100], n6: [670, 520, 60, 100], n7: [734, 520, 60, 100], n8: [798, 520, 60, 100],
} as const
type Key = keyof typeof RECTS

export const signUv = (key: Key) => {
  const [x, y, w, h] = RECTS[key]
  return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]
}
/** the picture of the `i`th wall panel; `board` is its width / height */
export const panelAt = (i: number, board: number) => panelUv<Key>({ w: W, h: H, rects: RECTS }, ['p0', 'p1', 'p2', 'p3', 'crest'], ['crest'], i, board)

// Botev's head, traced from the board in p/n7-2
const SHIELD = '180,38 585,78 615,690 262,885 262,938 248,940 245,800 215,740 160,650 140,430 138,230'
const RED = '143,430 196,470 232,560 244,790 215,740 165,650'
const HEAD = '262,190 300,152 340,150 400,175 470,195 498,240 505,330 520,400 522,520 512,575 480,600 462,615 440,590 400,575 350,522 343,480 348,380 335,350 295,325 285,290 258,240'
const EAR = '275,452 300,432 326,442 328,520 295,535 275,500'
const CHEEK = '524,420 550,430 556,520 530,556'
const EYE = '372,356 420,362 446,372 450,400 472,420 440,422 430,448 405,434 394,394'
const LIPS = '362,512 400,522 430,515 436,532 402,542 368,530'

export function signTexture(crest: HTMLImageElement | null) {
  return paint(W, H, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const fill = (key: Key, colour: string) => {
      g.fillStyle = colour
      g.fillRect(...RECTS[key] as unknown as [number, number, number, number])
    }
    const word = (key: Key, text: string, colour: string, size: number) => {
      const [x, y, w, h] = RECTS[key]
      g.fillStyle = colour
      g.font = signFont(800, size, false, 'plain')
      fillFit(g, text, x + w / 2, y + h / 2 + 3, w - 40)
    }
    ;([['p0', 'БОТЕВ ВРАЦА', GREEN, WHITE], ['p1', '1921', WHITE, GREEN], ['p2', 'ВРАЦА', GREEN, WHITE], ['p3', 'ФК БОТЕВ', WHITE, GREEN]] as const).forEach(([key, text, bg, fg]) => {
      fill(key, bg)
      word(key, text, fg, 60)
    })
    fill('crest', WHITE)
    if (crest) g.drawImage(crest, 58, 216, 84, 84)
    for (const [key, text] of [['spirit', 'С БОТЕВСКИ ДУХ'], ['will', 'С БОТЕВСКА ВОЛЯ']] as const) {
      fill(key, '#14633c')
      word(key, text, WHITE, 76)
    }
    for (let n = 1; n <= 8; n++) word(`n${n}` as Key, String(n), WHITE, 84)

    fill('portrait', WHITE)
    const [x, y, w, h] = RECTS.portrait
    g.save()
    g.translate(x + w / 2, y + h / 2)
    g.scale(h / 960, h / 960)
    g.translate(-377, -494)
    for (const [points, colour] of [[SHIELD, '#17603f'], [RED, '#8d3040'], [HEAD, WHITE], [EAR, WHITE], [CHEEK, WHITE], [EYE, '#17603f'], [LIPS, '#17603f']]) {
      g.fillStyle = colour
      g.fill(new Path2D(`M${points.replace(/ /g, 'L')}Z`))
    }
    g.restore()
  })
}

/** rough pale stone blocks, one repeat 3.2 by 1.6 m */
export function stoneTexture() {
  const rand = rng(1921)
  const t = paint(512, 256, (g) => {
    g.fillStyle = '#6f6a5e'
    g.fillRect(0, 0, 512, 256)
    for (let row = 0; row < 4; row++) {
      for (let x = 0; x < 512;) {
        const w = Math.min(512 - x, 46 + rand() * 60)
        const v = 135 + rand() * 60
        g.fillStyle = `rgb(${v},${v - 6},${v - 20})`
        g.fillRect(x + 3, row * 64 + 3, w - 5, 59)
        for (let i = 0; i < 14; i++) {
          g.fillStyle = rand() < 0.5 ? 'rgba(40,36,30,0.18)' : 'rgba(235,228,210,0.18)'
          g.fillRect(x + 4 + rand() * Math.max(1, w - 16), row * 64 + 4 + rand() * 48, 4 + rand() * 9, 3 + rand() * 7)
        }
        x += w
      }
    }
  })
  t.repeat.set(1 / 3.2, 1 / 1.6)
  return t
}

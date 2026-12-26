import { RepeatWrapping } from 'three'
import { rng } from '../rng'
import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

const RED = '#c4202a'
const DARK_RED = '#8f1c20'
const CHARCOAL = '#16181d'

/** pale concrete fascia with crisp red club lettering */
export function fasciaSignTexture() {
  // canvas keeps the fascia's proportions, 51 m by 1.16 m
  return paint(8192, 187, (g) => {
    g.fillStyle = '#ddd9cf'
    g.fillRect(0, 0, 8192, 187)
    // subtle weathered concrete banding along top/bottom lip
    g.fillStyle = 'rgba(0,0,0,0.12)'
    g.fillRect(0, 0, 8192, 9)
    g.fillRect(0, 178, 8192, 9)
    const rand = rng(1929)
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(60,55,48,${rand() * 0.06})`
      g.fillRect(rand() * 8192, 0, 30 + rand() * 180, 187)
    }
    g.fillStyle = DARK_RED
    // the wall's cut letters have a pointed Л, which the face does not
    g.font = signFont(400, 172, false, 'block')
    const cap = g.measureText('П').actualBoundingBoxAscent
    const letters = Array.from('ФК·ЛОКОМОТИВ СОФИЯ·АД')
    const widths = letters.map((letter) => (letter === 'Л' ? cap * 0.86 : g.measureText(letter).width))
    const gap = (2900 - widths.reduce((a, b) => a + b)) / (letters.length - 1)
    const y = 99 + cap / 2
    let x = 4096 - 1450
    letters.forEach((letter, i) => {
      if (letter === 'Л') {
        g.beginPath()
        for (const [px, py] of [[0, 0], [0.3, 1], [0.58, 1], [0.86, 0], [0.61, 0], [0.43, 0.66], [0.25, 0]]) g.lineTo(x + px * cap, y - py * cap)
        g.fill()
      } else g.fillText(letter, x, y)
      x += widths[i] + gap
    })
  })
}

/** opaque black side panel for the west exterior flanking the 6 tall glazed bays */
export function hallPanelTexture(crest: HTMLImageElement | null) {
  return paint(512, 512, (g) => {
    g.fillStyle = '#111318'
    g.fillRect(0, 0, 512, 512)
    // subtle red accent frame
    g.strokeStyle = RED
    g.lineWidth = 10
    g.strokeRect(20, 20, 472, 472)
    g.strokeStyle = 'rgba(255,255,255,0.25)'
    g.lineWidth = 3
    g.strokeRect(36, 36, 440, 440)

    if (crest) {
      const box = 210
      const scale = Math.min(box / crest.naturalWidth, box / crest.naturalHeight)
      const [w, h] = [crest.naturalWidth * scale, crest.naturalHeight * scale]
      g.drawImage(crest, 256 - w / 2, 130 - h / 2 + 24, w, h)
    }

    g.fillStyle = '#f2f0eb'
    g.font = signFont(400, 40, false, 'block')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('ЛОКОМОТИВ', 256, 340)
    g.fillStyle = RED
    g.font = signFont(400, 34, false, 'block')
    g.fillText('СОФИЯ', 256, 386)
    g.fillStyle = '#d4d0c8'
    g.font = signFont(400, 30, false, 'block')
    g.fillText('1929', 256, 434)
  })
}

/** side banner art for the arched players' tunnel hood */
export function tunnelHoodTexture(crest: HTMLImageElement | null) {
  return paint(1120, 256, (g) => {
    g.fillStyle = CHARCOAL
    g.fillRect(0, 0, 1120, 256)
    g.fillStyle = DARK_RED
    g.fillRect(0, 0, 1120, 34)
    g.fillRect(0, 222, 1120, 34)
    if (crest) {
      const box = 150
      const scale = Math.min(box / crest.naturalWidth, box / crest.naturalHeight)
      const [w, h] = [crest.naturalWidth * scale, crest.naturalHeight * scale]
      g.drawImage(crest, 150 - w / 2, 128 - h / 2, w, h)
    }
    g.fillStyle = '#f0eee9'
    g.font = signFont(900, 112, false, 'slab')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('1929', 650, 100)
    g.font = signFont(700, 54, false, 'slab')
    fillFit(g, 'ФК ЛОКОМОТИВ', 650, 182, 780)
  })
}

/** repeating red/black/white club banner along the low perimeter wall of the open curves */
export function perimeterBannerTexture(crest: HTMLImageElement | null) {
  const t = paint(1690, 128, (g) => {
    g.fillStyle = '#15171c'
    g.fillRect(0, 0, 1690, 128)
    // red accent bars
    g.fillStyle = DARK_RED
    g.fillRect(0, 0, 1690, 14)
    g.fillRect(0, 114, 1690, 14)
    g.fillRect(0, 14, 18, 100)
    g.fillRect(836, 14, 18, 100)
    for (const cx of [431, 1276]) {
      if (crest) {
        const s = 80
        const scale = Math.min(s / crest.naturalWidth, s / crest.naturalHeight)
        const [w, h] = [crest.naturalWidth * scale, crest.naturalHeight * scale]
        g.drawImage(crest, cx - 320 - w / 2, 64 - h / 2, w, h)
      }
      g.fillStyle = '#f0eee9'
      g.font = signFont(400, 46, false, 'block')
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fillFit(g, 'ЛОКОМОТИВ СОФИЯ  1929', cx + 50, 66, 620)
    }
  })
  t.wrapS = RepeatWrapping
  return t
}

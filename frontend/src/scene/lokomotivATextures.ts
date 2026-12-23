import { RepeatWrapping } from 'three'
import { rng } from '../rng'
import { paint } from './canvasTextures'

const RED = '#c4202a'
const DARK_RED = '#8f1c20'
const CHARCOAL = '#16181d'

/** pale concrete fascia with crisp red club lettering */
export function fasciaSignTexture() {
  return paint(2048, 128, (g) => {
    g.fillStyle = '#ddd9cf'
    g.fillRect(0, 0, 2048, 128)
    // subtle weathered concrete banding along top/bottom lip
    g.fillStyle = 'rgba(0,0,0,0.12)'
    g.fillRect(0, 0, 2048, 10)
    g.fillRect(0, 118, 2048, 10)
    const rand = rng(1929)
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(60,55,48,${rand() * 0.06})`
      g.fillRect(rand() * 2048, 0, 8 + rand() * 40, 128)
    }
    g.fillStyle = DARK_RED
    g.font = '800 58px Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('ФК • ЛОКОМОТИВ СОФИЯ • АД', 1024, 67)
    // thin shadow outline for readability at night
    g.lineWidth = 2
    g.strokeStyle = 'rgba(20,16,16,0.28)'
    g.strokeText('ФК • ЛОКОМОТИВ СОФИЯ • АД', 1024, 67)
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
    g.font = '800 40px Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('ЛОКОМОТИВ', 256, 340)
    g.fillStyle = RED
    g.font = '800 34px Arial, sans-serif'
    g.fillText('СОФИЯ', 256, 386)
    g.fillStyle = '#d4d0c8'
    g.font = '700 30px Arial, sans-serif'
    g.fillText('1929', 256, 434)
  })
}

/** side banner art for the arched players' tunnel hood */
export function tunnelHoodTexture(crest: HTMLImageElement | null) {
  return paint(512, 256, (g) => {
    g.fillStyle = CHARCOAL
    g.fillRect(0, 0, 512, 256)
    g.fillStyle = DARK_RED
    g.fillRect(0, 0, 512, 34)
    g.fillRect(0, 222, 512, 34)
    if (crest) {
      const box = 110
      const scale = Math.min(box / crest.naturalWidth, box / crest.naturalHeight)
      const [w, h] = [crest.naturalWidth * scale, crest.naturalHeight * scale]
      g.drawImage(crest, 72 - w / 2, 128 - h / 2, w, h)
    }
    g.fillStyle = '#f0eee9'
    g.font = '800 54px Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('1929', 300, 102)
    g.fillStyle = RED
    g.font = '800 34px Arial, sans-serif'
    g.fillText('ЛОКОМОТИВ СОФИЯ', 300, 160)
  })
}

/** repeating red/black/white club banner along the low perimeter wall of the open curves */
export function perimeterBannerTexture(crest: HTMLImageElement | null) {
  const t = paint(1024, 128, (g) => {
    g.fillStyle = '#15171c'
    g.fillRect(0, 0, 1024, 128)
    // red accent bars
    g.fillStyle = DARK_RED
    g.fillRect(0, 0, 1024, 14)
    g.fillRect(0, 114, 1024, 14)
    g.fillRect(0, 14, 18, 100)
    g.fillRect(503, 14, 18, 100)
    for (const cx of [256, 768]) {
      if (crest) {
        const s = 68
        const scale = Math.min(s / crest.naturalWidth, s / crest.naturalHeight)
        const [w, h] = [crest.naturalWidth * scale, crest.naturalHeight * scale]
        g.drawImage(crest, cx - 180 - w / 2, 64 - h / 2, w, h)
      }
      g.fillStyle = '#f0eee9'
      g.font = '800 34px Arial, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('ЛОКОМОТИВ СОФИЯ  1929', cx + 28, 66)
    }
  })
  t.wrapS = RepeatWrapping
  return t
}

/** weathered grey asphalt/concrete track texture with seams and subtle damp patches */
export function trackTexture() {
  const rand = rng(192905)
  const t = paint(512, 512, (g) => {
    g.fillStyle = '#686b6e'
    g.fillRect(0, 0, 512, 512)
    // subtle mottled patches
    for (let i = 0; i < 65; i++) {
      const [x, y, r] = [rand() * 512, rand() * 512, 24 + rand() * 80]
      const dark = rand() < 0.65
      const grad = g.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, dark ? `rgba(38,40,42,${0.08 + rand() * 0.14})` : `rgba(148,150,144,${0.07 + rand() * 0.1})`)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = grad
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    // faint weathered lane seams
    g.strokeStyle = 'rgba(40,42,44,0.22)'
    g.lineWidth = 2
    for (let k = 0; k < 4; k++) {
      const y = (k + 0.5) * 128
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(512, y)
      g.stroke()
    }
    // fine aggregate grain
    const img = g.getImageData(0, 0, 512, 512)
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rand() - 0.5) * 18
      img.data[i] += n
      img.data[i + 1] += n
      img.data[i + 2] += n
    }
    g.putImageData(img, 0, 0)
  })
  t.repeat.set(1 / 14, 1 / 14)
  return t
}

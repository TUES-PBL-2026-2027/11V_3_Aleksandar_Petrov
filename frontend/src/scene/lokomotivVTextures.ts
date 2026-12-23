import { ClampToEdgeWrapping, RepeatWrapping } from 'three'
import { rng } from '../rng'
import { paint } from './canvasTextures'

/** barred steel-grid clerestory glass-block window between the concrete bays (wiki-2007-2.jpg) */
export function clerestoryTexture() {
  const t = paint(512, 160, (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#1f262c'
    g.fillRect(0, 0, w, h)
    const rand = rng(1985)
    // four framed pane groups separated by thicker dark mullions
    const groups = 4
    const gw = w / groups
    for (let grp = 0; grp < groups; grp++) {
      const gx = grp * gw + 6
      const innerW = gw - 12
      const innerH = h - 18
      const cols = 6
      const rows = 5
      const cw = innerW / cols
      const ch = innerH / rows
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const glow = 0.52 + rand() * 0.28
          const rr = Math.round(145 * glow + 28)
          const gg = Math.round(154 * glow + 28)
          const bb = Math.round(162 * glow + 26)
          g.fillStyle = `rgb(${rr},${gg},${bb})`
          g.fillRect(gx + c * cw + 1.5, 9 + r * ch + 1.5, cw - 3, ch - 3)
          g.fillStyle = 'rgba(255,255,255,0.2)'
          g.fillRect(gx + c * cw + 2, 9 + r * ch + 2, cw - 4, 2)
        }
      }
      // thin steel security grid bars
      g.strokeStyle = '#181c20'
      g.lineWidth = 2.5
      g.strokeRect(gx, 9, innerW, innerH)
    }
    g.fillStyle = '#181b1f'
    g.fillRect(0, 0, w, 9)
    g.fillRect(0, h - 9, w, 9)
  })
  t.wrapS = RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  t.repeat.set(1 / 6.2, 1)
  return t
}

/** continuous dark tinted glass strip with angled mullions for the central press/VIP box (btv-04.jpg) */
export function pressBoxGlassTexture() {
  const t = paint(512, 128, (g) => {
    const { width: w, height: h } = g.canvas
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#121820')
    grad.addColorStop(0.45, '#1e2833')
    grad.addColorStop(1, '#0e1318')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    // subtle cool reflection streaks
    g.fillStyle = 'rgba(180,200,220,0.08)'
    for (let x = 24; x < w; x += 64) {
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x + 26, 0)
      g.lineTo(x + 6, h)
      g.lineTo(x - 16, h)
      g.closePath()
      g.fill()
    }
    // vertical dark mullions
    g.fillStyle = '#17191c'
    g.fillRect(0, 0, w, 6)
    g.fillRect(0, h - 6, w, 6)
    for (let x = 0; x <= w; x += 42.66) {
      g.fillRect(x - 2.5, 0, 5, h)
    }
  })
  t.wrapS = RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  return t
}

/** muted dark-red corrugated cladding for the central commentary/VIP box (btv-04.jpg) */
export function redCladdingTexture() {
  const t = paint(128, 128, (g) => {
    const rand = rng(1929)
    for (let x = 0; x < 128; x += 8) {
      const shade = 0.88 + rand() * 0.2
      g.fillStyle = `rgb(${Math.round(122 * shade)},${Math.round(33 * shade)},${Math.round(36 * shade)})`
      g.fillRect(x, 0, 6, 128)
      g.fillStyle = 'rgba(0,0,0,0.22)'
      g.fillRect(x + 6, 0, 2, 128)
    }
    // gentle rain weathering from the top edge
    const streak = g.createLinearGradient(0, 0, 0, 128)
    streak.addColorStop(0, 'rgba(0,0,0,0.26)')
    streak.addColorStop(0.25, 'rgba(0,0,0,0.04)')
    streak.addColorStop(1, 'rgba(0,0,0,0.2)')
    g.fillStyle = streak
    g.fillRect(0, 0, 128, 128)
  })
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(1 / 1.4, 1 / 1.4)
  return t
}

/** annex upper-storey ribbon window strip with white/grey frames (stadiony-entrance.jpg) */
export function annexWindowTexture() {
  const t = paint(512, 160, (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#1b222a'
    g.fillRect(0, 0, w, h)
    const rand = rng(2015)
    const bays = 4
    const bw = w / bays
    for (let i = 0; i < bays; i++) {
      const x = i * bw + 8
      const pw = bw - 16
      const grad = g.createLinearGradient(0, 10, 0, h - 10)
      const lit = rand() > 0.65
      grad.addColorStop(0, lit ? '#494e52' : '#26303c')
      grad.addColorStop(1, lit ? '#2b2d30' : '#131920')
      g.fillStyle = grad
      g.fillRect(x, 10, pw, h - 20)
      // white-grey PVC mullions like stadiony-entrance.jpg
      g.fillStyle = '#bfc2bc'
      g.fillRect(x, 8, pw, 5)
      g.fillRect(x, h - 13, pw, 5)
      g.fillRect(x, 8, 5, h - 16)
      g.fillRect(x + pw - 5, 8, 5, h - 16)
      g.fillRect(x + pw * 0.5 - 2.5, 8, 5, h - 16)
      g.fillRect(x, h * 0.5 - 2, pw, 4)
    }
  })
  t.wrapS = RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  return t
}

/** crisp concrete block/entrance signage plate in Bulgarian (stadiony-entrance.jpg / brucki-2010-entrance.jpg) */
export function entranceSignTexture(text: string) {
  const t = paint(512, 96, (g) => {
    g.fillStyle = '#b4aea2'
    g.fillRect(0, 0, 512, 96)
    g.strokeStyle = 'rgba(40,38,34,0.35)'
    g.lineWidth = 4
    g.strokeRect(2, 2, 508, 92)
    g.fillStyle = '#181a1d'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '800 44px Arial, sans-serif'
    g.fillText(text, 256, 51)
  })
  t.wrapS = t.wrapT = ClampToEdgeWrapping
  return t
}

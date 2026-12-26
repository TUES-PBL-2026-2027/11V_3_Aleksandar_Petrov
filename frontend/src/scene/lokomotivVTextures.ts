import { ClampToEdgeWrapping, RepeatWrapping } from 'three'
import { rng } from '../rng'
import { paint } from './canvasTextures'
import { signFont } from './signFont'

/** one bay of the far wall: a white lattice window in four parts, cream wall round it (wiki-2007-2.jpg) */
export function clerestoryTexture() {
  const t = paint(540, 160, (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#e6d596'
    g.fillRect(0, 0, w, h)
    const [x0, y0, ww, wh] = [90, 14, 360, 132]
    g.fillStyle = '#2a2c2c'
    g.fillRect(x0 - 4, y0 - 4, ww + 8, wh + 8)
    const rand = rng(1985)
    const [cols, rows] = [20, 7]
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = Math.round(175 + rand() * 60)
        g.fillStyle = `rgb(${lit},${lit + 6},${lit + 4})`
        g.fillRect(x0 + (c * ww) / cols + 2, y0 + (r * wh) / rows + 2, ww / cols - 4, wh / rows - 4)
      }
    }
    g.fillStyle = '#2a2c2c'
    for (let i = 1; i < 4; i++) g.fillRect(x0 + (i * ww) / 4 - 4, y0, 8, wh)
  })
  t.wrapS = RepeatWrapping
  t.wrapT = ClampToEdgeWrapping
  t.repeat.set(1 / 9, 1)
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
    // black cut letters with a big dot between the block and the gate
    g.font = signFont(700, 52, false, 'round')
    const [block, gate] = text.split(' • ')
    const [left, right] = [g.measureText(block).width, g.measureText(gate).width]
    const x = 256 - (left + right + 60) / 2
    g.fillText(block, x + left / 2, 51)
    g.fillText(gate, x + left + 60 + right / 2, 51)
    g.beginPath()
    g.arc(x + left + 30, 49, 17, 0, Math.PI * 2)
    g.fill()
  })
  t.wrapS = t.wrapT = ClampToEdgeWrapping
  return t
}

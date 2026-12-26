import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

/** „ПЛОВДИВ“ traced from the gold letters over the entrance, 550 wide with capitals 58 tall */
const V = (x: number) => `M${x} 0H${x + 46}C${x + 60} 0 ${x + 66} 6 ${x + 66} 15C${x + 66} 22 ${x + 62} 26 ${x + 56} 28C${x + 65} 30 ${x + 70} 35 ${x + 70} 42C${x + 70} 52 ${x + 62} 58 ${x + 48} 58H${x}L${x + 3} 46V12Z`
  + `M${x + 23} 11H${x + 39}C${x + 48} 11 ${x + 48} 23 ${x + 39} 23H${x + 23}ZM${x + 23} 34H${x + 41}C${x + 51} 34 ${x + 51} 47 ${x + 41} 47H${x + 23}Z`
const PLOVDIV = 'M0 0H65L62 12V46L65 58H43L45 46V12H20V46L22 58H0L3 46V12Z'
  + 'M104 0H123L142 58H120L111 20L101 58H86L91 46Z'
  + 'M185 -1C205 -1 218 12 218 29S205 59 185 59S152 46 152 29S165 -1 185 -1ZM185 11C176 11 173 19 173 29S176 47 185 47S196 39 196 29S194 11 185 11Z'
  + V(232)
  + 'M340 0H362L385 47L388 68H374L371 58H329L326 68H312L314 47C326 36 334 18 340 0ZM349 14L338 47H362Z'
  + 'M405 0H427L425 12V34L441 0H463L460 12V46L463 58H441L443 46V23L427 58H405L408 46V12Z'
  + V(480)

/** the two banners in metres: the name white on black, the year black on white */
export const BANNER = { name: 6, year: 2.4, high: 0.95 }
export function bannerTexture() {
  const px = 128 / BANNER.high
  const split = Math.round(BANNER.name * px)
  return paint(split + Math.round(BANNER.year * px), 128, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    // letters 0.55 m high; the long name is squeezed to its panel
    g.font = signFont(700, Math.round(0.55 * px / 0.72), false, 'plain')
    for (const [text, x, w, back, ink] of [['ЛОКОМОТИВ ПЛОВДИВ', 0, split, '#101215', '#eef0ef'], ['1926', split, g.canvas.width - split, '#e9ebea', '#101215']] as const) {
      g.fillStyle = back
      g.fillRect(x, 0, w, 128)
      g.fillStyle = ink
      fillFit(g, text, x + w / 2, 68, w - 30)
    }
  })
}

/** the crest is a black Л in a ring on white: its black part, inside the ring or all of it, in another colour */
function tinted(logo: HTMLImageElement, size: number, colour: string, crop = 0) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const g = cv.getContext('2d')!
  const cut = logo.naturalWidth * crop
  g.drawImage(logo, cut, cut, logo.naturalWidth - 2 * cut, logo.naturalHeight - 2 * cut, 0, 0, size, size)
  const ink = g.getImageData(0, 0, size, size)
  for (let i = 0; i < ink.data.length; i += 4) ink.data[i + 3] *= 1 - ink.data[i] / 255
  g.putImageData(ink, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = colour
  g.fillRect(0, 0, size, size)
  return cv
}

/** the round white emblem on the back of Бесика */
export function emblemTexture(logo: HTMLImageElement) {
  return paint(512, 512, (g) => g.drawImage(tinted(logo, 512, '#eef0ef'), 0, 0))
}

/** the shield over the entrance of Спортклуб: black and red, a gold Л, the town on a white banner */
export function shieldTexture(logo: HTMLImageElement) {
  const [w, h, gold] = [440, 512, '#c9a54a']
  return paint(w, h, (g) => {
    const shield = () => {
      g.beginPath()
      g.moveTo(50, 70)
      g.lineTo(w - 50, 70)
      g.lineTo(w - 50, 360)
      g.quadraticCurveTo(w - 80, 440, w / 2, 506)
      g.quadraticCurveTo(80, 440, 50, 360)
      g.closePath()
    }
    g.save()
    shield()
    g.clip()
    g.fillStyle = '#16171a'
    g.fillRect(0, 0, w / 2, h)
    g.fillStyle = '#c4121f'
    g.fillRect(w / 2, 0, w / 2, h)
    g.restore()
    shield()
    g.strokeStyle = gold
    g.lineWidth = 12
    g.stroke()
    g.drawImage(tinted(logo, 290, gold, 0.17), w / 2 - 145, 160)
    g.beginPath()
    for (const [x, y] of [[40, 40], [w - 40, 40], [w - 6, 100], [w - 40, 150], [40, 150], [6, 100]]) g.lineTo(x, y)
    g.closePath()
    g.fillStyle = '#efefea'
    g.fill()
    g.stroke()
    g.fillStyle = '#a8842c'
    g.translate(w / 2 - 165, 77)
    g.scale(0.6, 0.6)
    g.fill(new Path2D(PLOVDIV), 'evenodd')
  })
}

/** light grey paving with scattered dark tiles and thin red lines, one repeat per 8 m */
const PAVING = 8
export function pavingTexture() {
  const t = paint(512, 512, (g) => {
    g.fillStyle = '#8e9193'
    g.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 8; x++) {
        const pick = (x * 37 + y * 53 + x * y * 11) % 17
        if (pick > 6) continue
        g.fillStyle = pick < 3 ? '#777b7e' : '#989b9c'
        g.fillRect(x * 64 + (y % 2) * 32, y * 32, 64, 32)
      }
    }
    g.strokeStyle = 'rgba(0,0,0,0.12)'
    for (let i = 0; i <= 512; i += 32) {
      g.strokeRect(0, i, 512, 0)
      g.strokeRect(i, 0, 0, 512)
    }
    g.fillStyle = '#7d5654'
    g.fillRect(0, 250, 512, 10)
    g.fillRect(250, 0, 10, 250)
  })
  t.repeat.set(1 / PAVING, 1 / PAVING)
  return t
}

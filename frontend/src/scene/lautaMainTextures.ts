import { paint } from './canvasTextures'
import { fillFit, signFont } from './signFont'

/** the crest in black and white on a white disc */
export function crestDisc(logo: HTMLImageElement) {
  return paint(256, 256, (g) => {
    g.fillStyle = '#eceeee'
    g.beginPath()
    g.arc(128, 128, 126, 0, Math.PI * 2)
    g.fill()
    const scale = Math.min(196 / logo.naturalHeight, 196 / logo.naturalWidth)
    const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
    g.filter = 'grayscale(1) contrast(1.4)'
    g.drawImage(logo, 128 - w / 2, 128 - h / 2, w, h)
  })
}

export function tunnelSign() {
  return paint(1024, 130, (g) => {
    g.fillStyle = '#16171a'
    g.fillRect(0, 0, 1024, 130)
    g.fillStyle = '#f2f3f3'
    g.font = signFont(700, 70, false, 'plain')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fillFit(g, 'ЛОКОМОТИВ 1926', 512, 68, 980)
  })
}

import { END_HALF, motiStand, oldStand } from '../demo/huvepharmaArena'
import { rng } from '../rng'
import { stadium } from '../store'
import { paint } from './canvasTextures'
import { AREA, SURROUND } from './grass'
import { fillFit, signFont } from './signFont'

const { a, b } = stadium.shape
const BOARD_GREEN = '#0e4a2f'

/** the floor inside the stadium: its outer edge, how far it takes to fade into the dark grass, and texels per metre */
export const FLOOR = { x0: -92, x1: 100, z0: -76, z1: 74, fade: 14, px: 10 }
/** the curved walk out of the E corner, shared with its kerbs and glass */
export const E_WALK: [number, number][] = [[59.6, 43], [61.4, 48], [62, 54], [64.5, 60], [70, 65], [78, 68.5], [88, 70]]
export const E_WALK_WIDTH = 2.6

/** the whole ground plan in metres, x to the right and z down, like the satellite picture */
export function floorTexture() {
  const { x0, x1, z0, z1, fade, px } = FLOOR
  const [w, h] = [(x1 - x0) * px, (z1 - z0) * px]
  const t = paint(w, h, (g) => {
    g.setTransform(px, 0, 0, px, -x0 * px, -z0 * px)
    const fill = (colour: string, ax: number, az: number, bx: number, bz: number) => {
      g.fillStyle = colour
      g.fillRect(ax, az, bx - ax, bz - az)
    }
    const line = (colour: string, width: number, points: [number, number][]) => {
      g.strokeStyle = colour
      g.lineWidth = width
      g.lineJoin = 'round'
      g.beginPath()
      points.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)))
      g.stroke()
    }
    fill(SURROUND, x0, z0, x1, z1)

    // W corner: the car park, empty
    g.fillStyle = '#33363b'
    g.beginPath()
    for (const [x, z] of [[x0, z0], [-58, z0], [-58, -44], [-63.5, -40], [x0, -40]]) g.lineTo(x, z)
    g.fill()
    for (const column of [-89, -78.5, -68]) for (let z = -72; z <= -45; z += 2.7) {
      // no bays round the mast's foot
      if (column === -78.5 && z > -59 && z < -51) continue
      line('rgba(220,224,228,0.3)', 0.12, [[column, z], [column + 5, z]])
    }

    // dark artificial mat along A and B, with its white kerb line
    const half = { x: AREA.x / 2, z: AREA.z / 2 }
    // printed darker than the measured #1f5a3a, which the floodlights lift to a bright emerald
    const mat = '#1c4430'
    const [frontA, frontB] = [b + oldStand.d0, a + motiStand.d0]
    fill(mat, -frontB, -frontA, 57.5, -half.z)
    fill(mat, -frontB, -half.z, -half.x, END_HALF)
    line('#d9dcd6', 0.16, [[57.5, -half.z - 0.1], [-half.x - 0.1, -half.z - 0.1], [-half.x - 0.1, END_HALF]])

    // G side: a pale concrete strip for the whole length
    fill('#a59c8a', 57.5, -frontA, a, b)
    for (let z = -40; z < b; z += 4) line('rgba(60,55,45,0.35)', 0.06, [[57.5, z], [a, z]])

    const paving = '#8c8d87'
    // from outside: the main stand's curved walls close the corner itself
    line(paving, 2.4, [[84, -43], [76, -42], [70.5, -46.5]])
    line('#b9bab4', E_WALK_WIDTH + 0.3, E_WALK)
    line('#9d9e98', E_WALK_WIDTH - 0.3, E_WALK)
    // S corner: the apron at the foot of the steps
    line(paving, 2.4, [[-60.3, 39], [-60.3, 43]])
    line(paving, 2.4, [[-60.3, 49], [-60.3, 55], [-66, 60], [-74, 62]])
    // behind G: paving along the foot of the stand and under the gates
    fill('#6f716d', 77.5, -38, 85, 40)
    for (const z of [-33, 0]) fill(paving, 94.5, z - 3, 99.5, z + 3)
    // expansion joints behind G and a drain along the foot of the concrete strip
    for (let z = -38; z <= 40; z += 4) line('rgba(28,28,26,0.55)', 0.12, [[77.5, z], [85, z]])
    line('rgba(28,28,26,0.55)', 0.12, [[81.25, -38], [81.25, 40]])
    line('rgba(20,20,20,0.7)', 0.3, [[57.9, -frontA], [57.9, b]])
    g.setTransform(1, 0, 0, 1, 0, 0)

    // fine grain only, and the edge thinning out into the plain grass
    const rand = rng(1945)
    const image = g.getImageData(0, 0, w, h)
    const data = image.data
    const band = fade * px
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const n = (rand() - 0.5) * 9
      data[i] += n
      data[i + 1] += n
      data[i + 2] += n
      const dx = Math.max(0, band - Math.min(x, w - 1 - x))
      const dy = Math.max(0, band - Math.min(y, h - 1 - y))
      const k = Math.min(1, Math.hypot(dx, dy) / band)
      data[i + 3] = 255 * (1 - k * k * (3 - 2 * k))
    }
    g.putImageData(image, 0, 0)
  })
  return t
}

const crest = (g: CanvasRenderingContext2D, logo: HTMLImageElement | null, x: number, y: number, size: number) => {
  if (!logo) return
  const scale = Math.min(size / logo.naturalHeight, size / logo.naturalWidth)
  const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
  g.drawImage(logo, x - w / 2, y - h / 2, w, h)
}

/** the grey of the raised letters on G's gate */
const STEEL = '#a9adb0'

const word = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, room: number, color = '#f4f6f4', face: 'block' | 'plain' = 'block') => {
  g.fillStyle = color
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = signFont(face === 'block' ? 400 : 700, size, false, face)
  fillFit(g, text, x, y, room)
}

/** one repeat of the wall banners */
export const BANNER = { length: 6, height: 1 }
export function bannerTexture(logo: HTMLImageElement | null) {
  return paint(768, 128, (g) => {
    g.fillStyle = BOARD_GREEN
    g.fillRect(0, 0, 768, 128)
    crest(g, logo, 80, 64, 100)
    word(g, 'ЛУДОГОРЕЦ', 440, 68, 82, 560)
    g.fillStyle = 'rgba(255,255,255,0.35)'
    g.fillRect(0, 0, 3, 128)
  })
}

/** every other sign on one sheet: the corner board, and the lettering of G's gates */
const SHEET = 1024
const PARTS = { board: [0, 0, 1024, 480], beam: [0, 480, 1024, 140], sector: [0, 620, 384, 128] }
const uv = ([x, y, w, h]: number[]): [number, number, number, number] => [x / SHEET, 1 - (y + h) / SHEET, (x + w) / SHEET, 1 - y / SHEET]
export const SIGN_UV = { board: uv(PARTS.board), beam: uv(PARTS.beam), sector: uv(PARTS.sector) }

export function signTexture(logo: HTMLImageElement | null) {
  return paint(SHEET, SHEET, (g) => {
    g.fillStyle = BOARD_GREEN
    g.fillRect(0, 0, 1024, 480)
    g.strokeStyle = '#2c7a53'
    g.lineWidth = 12
    g.strokeRect(20, 20, 984, 440)
    crest(g, logo, 512, 180, 270)
    word(g, 'ЛУДОГОРЕЦ', 512, 392, 128, 900)
    g.fillStyle = '#17191c'
    g.fillRect(0, 480, 1024, 268)
    word(g, 'LUDOGORETS ARENA', 512, 553, 96, 960, STEEL)
    g.strokeStyle = '#d7dad8'
    g.lineWidth = 5
    g.strokeRect(10, 630, 364, 108)
    word(g, 'Г', 48, 688, 96, 60, STEEL)
    word(g, 'СЕКТОР', 192, 662, 44, 190, STEEL, 'plain')
    word(g, 'SECTOR', 192, 712, 44, 190, STEEL, 'plain')
    word(g, 'G', 334, 688, 96, 70, STEEL)
  })
}

/** the three flags of the E corner side by side: Bulgaria, the EU and the club */
export function flagTexture(logo: HTMLImageElement | null) {
  return paint(768, 512, (g) => {
    for (const [i, colour] of ['#f4f4f2', '#00966e', '#d62612'].entries()) {
      g.fillStyle = colour
      g.fillRect(0, (i * 512) / 3, 256, 512 / 3 + 1)
    }
    g.fillStyle = '#0b3a9e'
    g.fillRect(256, 0, 256, 512)
    g.fillStyle = '#ffcc00'
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2
      g.beginPath()
      g.arc(384 + 80 * Math.sin(a), 256 - 80 * Math.cos(a), 12, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = '#0f6b3c'
    g.fillRect(512, 0, 256, 512)
    crest(g, logo, 640, 220, 200)
  })
}

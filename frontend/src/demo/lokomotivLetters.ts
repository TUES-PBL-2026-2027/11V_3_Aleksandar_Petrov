type Seg = [x0: number, y0: number, x1: number, y1: number]
interface Glyph { segs?: Seg[]; ring?: [cx: number, cy: number, rx: number, ry: number] }

// strokes in a unit box, y up: x grows to the right as seen from the pitch, y towards the back rows
const GLYPHS: Record<string, Glyph> = {
  Л: { segs: [[0.05, 0, 0.45, 1], [0.45, 1, 1, 1], [1, 1, 1, 0]] },
  О: { ring: [0.5, 0.5, 0.5, 0.5] },
  К: { segs: [[0, 0, 0, 1], [0.05, 0.5, 1, 1], [0.3, 0.62, 1, 0]] },
  М: { segs: [[0, 0, 0, 1], [0, 1, 0.5, 0.4], [0.5, 0.4, 1, 1], [1, 1, 1, 0]] },
  Т: { segs: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]] },
  И: { segs: [[0, 0, 0, 1], [1, 0, 1, 1], [1, 1, 0, 0]] },
  В: { segs: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0.7, 1, 0.95, 0.78], [0.95, 0.78, 0.7, 0.52], [0.7, 0.52, 0, 0.52], [0.7, 0.52, 1, 0.28], [1, 0.28, 0.7, 0], [0.7, 0, 0, 0]] },
  1: { segs: [[0.55, 0, 0.55, 1], [0.55, 1, 0.05, 0.78]] },
  9: { segs: [[0.2, 1, 0.8, 1], [0.8, 1, 1, 0.85], [1, 0.85, 1, 0.18], [1, 0.18, 0.75, 0], [0.75, 0, 0.1, 0], [0.2, 1, 0, 0.85], [0, 0.85, 0, 0.62], [0, 0.62, 0.2, 0.5], [0.2, 0.5, 1, 0.5]] },
  2: { segs: [[0, 0.8, 0.3, 1], [0.3, 1, 0.75, 1], [0.75, 1, 1, 0.8], [1, 0.8, 0.9, 0.55], [0.9, 0.55, 0, 0], [0, 0, 1, 0]] },
}

/** a run of text on a block: blocks are measured from their start edge (left as seen from the pitch) and from the front row line */
export interface Lettering {
  text: string
  /** metres from the block start to the first glyph's left edge, and between glyph left edges */
  origin: number
  pitch: number
  width: number
  height: number
  /** metres behind the front row line to the glyph bottom */
  bottom: number
  stroke: number
}

const near = (px: number, py: number, [x0, y0, x1, y1]: Seg) => {
  const [dx, dy] = [x1 - x0, y1 - y0]
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - x0 - t * dx, py - y0 - t * dy)
}

/** whether a point (metres from the glyph's left and bottom) lies on the glyph's strokes */
function onGlyph(ch: string, x: number, y: number, w: number, h: number, stroke: number) {
  const glyph = GLYPHS[ch]
  const [ix, iy] = [stroke / 2 / w, stroke / 2 / h]
  if (glyph.ring) {
    const [cx, cy, rx, ry] = glyph.ring
    const [a, b] = [rx * w, ry * h]
    const [dx, dy] = [x - cx * w, y - cy * h]
    const outer = (dx / a) ** 2 + (dy / b) ** 2 <= 1
    const inner = a > stroke && b > stroke && (dx / (a - stroke)) ** 2 + (dy / (b - stroke)) ** 2 < 1
    if (outer && !inner) return true
  }
  // strokes sit half a stroke inside the box so the glyph keeps its size
  const [px, py] = [(x / w - ix) / (1 - 2 * ix), (y / h - iy) / (1 - 2 * iy)]
  const [sw, sh] = [w - stroke, h - stroke]
  return !!glyph.segs?.some(([x0, y0, x1, y1]) => near(px * sw, py * sh, [x0 * sw, y0 * sh, x1 * sw, y1 * sh]) <= stroke / 2)
}

/** whether the seat at u metres along the block and d metres behind the front row line is part of the text */
export function inLettering(l: Lettering | undefined, u: number, d: number) {
  if (!l) return false
  const y = d - l.bottom
  if (y < 0 || y > l.height) return false
  const i = Math.floor((u - l.origin) / l.pitch + 1e-9)
  const x = u - l.origin - i * l.pitch
  return i >= 0 && i < l.text.length && x >= 0 && x <= l.width && onGlyph(l.text[i], x, y, l.width, l.height, l.stroke)
}

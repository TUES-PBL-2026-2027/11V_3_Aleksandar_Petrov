import { ShapeUtils, Vector2, Vector3 } from 'three'
import { TIERS } from '../demo/lazur'
import { tierProfile } from './extrude'
import type { TierProfile } from '../stadium/types'
import { paint } from './canvasTextures'
import { Pile } from './minyorStandsKit'
import { fillFit, signFont, trimUv } from './signFont'

export { Pile }
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const GROUND = -0.62
export const CREAM = '#ece4d0'
export const WHITE = '#f2f0ea'
export const STEEL = '#b9c0c4'
export const BLUE = '#1b4f9c'
export const LIGHT = '#6fb0dc'
/** radius that the spec's `d` of the long stands is counted from: the north front row lies at z = -48 */
const RING = 48 - TIERS.main.d0

/** z of a point `d` metres behind the front line of a long stand: side -1 is Северна, 1 Южна */
export const zAt = (side: number, d: number) => side * (RING + d)

/** the stepped side outline of a stand down to the ground, as (d, y) */
export const sideOutline = (tier: TierProfile): [number, number][] => {
  const p = tierProfile({ ...tier, openBack: true, fascia: tier.h0 }).slice(1, -1)
  return [[p[0][0], GROUND], ...p, [p[p.length - 1][0], GROUND]]
}

/** a solid slab from x0 to x1 with the given outline of (z, y) points */
export function prism(pile: Pile, outline: [z: number, y: number][], x0: number, x1: number, colour?: string) {
  const pts = outline.map(([z, y]) => new Vector2(z, y))
  for (const tri of ShapeUtils.triangulateShape(pts, [])) {
    for (const x of [x0, x1]) pile.tri(tri.map((i) => v(x, outline[i][1], outline[i][0])), undefined, colour)
  }
  outline.forEach(([z, y], i) => {
    const [z2, y2] = outline[(i + 1) % outline.length]
    pile.quad(v(x0, y, z), v(x1, y, z), v(x1, y2, z2), v(x0, y2, z2), colour)
  })
}

/** an upright or flat box by its two corners */
export const block = (pile: Pile, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, colour?: string) =>
  prism(pile, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], x0, x1, colour)

// the club's own panels and signs: one atlas, a row each
const ROW = 128
export const CELLS = 6
export const SIGN = 6
export const MARK = 7

export function atlasTexture(crest: HTMLImageElement | null) {
  return paint(1024, ROW * 8, (g) => {
    const text = (s: string, x: number, y: number, size: number, colour: string, room: number) => {
      g.fillStyle = colour
      g.font = signFont(800, size)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fillFit(g, s, x, y, room)
    }
    const badge = (x: number, y: number, h: number) => {
      if (crest) g.drawImage(crest, x - h * crest.naturalWidth / crest.naturalHeight / 2, y - h / 2, h * crest.naturalWidth / crest.naturalHeight, h)
    }
    // the two signs hang on boards longer than a row, so they are drawn that much narrower
    const narrower = (stretch: number, draw: () => void) => {
      g.save()
      g.scale(1 / stretch, 1)
      draw()
      g.restore()
    }
    const panels = [['ЧЕРНОМОРЕЦ', BLUE, '#fff'], ['БУРГАС', LIGHT, BLUE], ['', BLUE, '#fff'], ['1919', '#f2f0ea', BLUE], ['ЛАЗУР', BLUE, '#fff'], ['ЧЕРНОМОРЕЦ', LIGHT, BLUE]]
    panels.forEach(([word, back, ink], i) => {
      g.fillStyle = back
      g.fillRect(0, i * ROW, 1024, ROW)
      if (word) text(word, 512, i * ROW + 68, 92, ink, 690)
      else badge(512, i * ROW + 64, 116)
    })
    g.fillStyle = '#e9e7e0'
    g.fillRect(0, SIGN * ROW, 1024, ROW)
    narrower(1.54, () => {
      text('ЧЕРНОМОРЕЦ · БУРГАС', 860, SIGN * ROW + 68, 78, '#1d2733', 1240)
      badge(120, SIGN * ROW + 64, 100)
    })
    g.fillStyle = '#f2f0ea'
    g.fillRect(0, MARK * ROW, 1024, ROW)
    narrower(1.14, () => {
      text('ЧЕРНОМОРЕЦ', 660, MARK * ROW + 68, 104, BLUE, 900)
      badge(100, MARK * ROW + 64, 112)
    })
  })
}

/** a picture from atlas row `row`, from its bottom left `a` to its bottom right `b` as the viewer sees them */
export function card(pile: Pile, a: Vector3, b: Vector3, h: number, row: number) {
  const [u0, v0, u1, v1] = trimUv([0, 1 - (row + 1) / 8, 1, 1 - row / 8], 1024 / ROW, a.distanceTo(b) / h)
  pile.quad(a, b, v(b.x, b.y + h, b.z), v(a.x, a.y + h, a.z), undefined, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])
}

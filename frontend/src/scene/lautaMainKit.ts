import { BoxGeometry, type BufferGeometry, Vector2 } from 'three'
import { MAIN_PARAPET, mainStand } from '../demo/lauta'
import { emptyParts, type Parts, rise } from './lautaParts'
import { kit, type Kit, type Point } from './standKit'

// the shared numbers count `back` from the parapet, the kit of this slot from its first seat row
const SHIFT = mainStand.d0 - MAIN_PARAPET
/** the first seat row, behind the parapet */
export const FIRST = SHIFT
/** the floor of a row, counted like the other stands' rows from the ground */
export const rowY = (row: number) => mainStand.h0 + (row - 2) * rise

const shift = ([along, y, back]: Point): Point => [along, y, back - SHIFT]

/** the main stand's frame with `back` in metres behind the parapet */
export function mainKit(): Kit {
  const k = kit('N')
  return {
    ...k,
    at: (along, y, back) => k.at(along, y, back - SHIFT),
    box: (along, y, back, w, h, d) => k.box(along, y, back - SHIFT, w, h, d),
    beam: (a, b, width, height) => k.beam(shift(a), shift(b), width, height),
    quad: (corners, uv) => k.quad(corners.map(shift), uv),
    prism: (outline, along, thick) => k.prism(outline.map(([back, y]) => [back - SHIFT, y]), along, thick),
    card: (at, w, h, side, u) => k.card(shift(at), w, h, side, u),
  }
}

const NAMES = ['concrete', 'step', 'dark', 'black', 'door', 'crest', 'sign'] as const
export type Bag = Record<(typeof NAMES)[number], BufferGeometry[]>

/** the main stand's own materials, plus the lists it shares with the other stands */
export function mainBag(k: Kit) {
  const bag = Object.fromEntries(NAMES.map((name) => [name, []])) as unknown as Bag
  const parts = emptyParts()
  return {
    bag,
    parts,
    /** a box centred at (along, y, back), `w` along the stand, `h` high, `d` deep */
    box(name: keyof Bag, along: number, y: number, back: number, w: number, h: number, d: number) {
      bag[name].push(new BoxGeometry().applyMatrix4(k.box(along, y, back, w, h, d)))
    },
    /** the same box into a shared list */
    shared(name: keyof Parts['box'], along: number, y: number, back: number, w: number, h: number, d: number) {
      parts.box[name].push(k.box(along, y, back, w, h, d))
    },
  }
}
export type MainBag = ReturnType<typeof mainBag>

/** an upright or leaning sheet between two ends along the stand and two (y, back) lines, its texture in metres */
export function sheet(k: Kit, from: number, to: number, [y0, back0]: [number, number], [y1, back1]: [number, number]) {
  return k.quad(
    [[from, y0, back0], [to, y0, back0], [to, y1, back1], [from, y1, back1]],
    [new Vector2(from, y0), new Vector2(to, y0), new Vector2(to, y1), new Vector2(from, y1)],
  )
}

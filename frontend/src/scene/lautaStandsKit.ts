import { END_ENTRANCES, END_HALF, LONG_ENTRANCES, LONG_HALF } from '../demo/lauta'
import type { SlotId } from '../stadium/types'
import { axes } from './lautaParts'

export interface Stand { slot: SlotId; half: number; roof: number; columns: number[]; lamps: number[]; entrances: number[] }
/** evenly from end to end */
const row = (count: number, edge: number) => Array.from({ length: count }, (_, i) => -edge + 0.9 + i * (2 * edge - 1.8) / (count - 1))
/** the short stands' 19 lamps bunch up in places: their places along the night drone photo, in pixels */
const SEEN = [95, 232, 375, 497, 610, 770, 888, 1040, 1155, 1298, 1452, 1590, 1718, 1850, 1998, 2120, 2268, 2392, 2515]
const grouped = (edge: number) => SEEN.map((x) => (2 * (x - SEEN[0]) / (SEEN[SEEN.length - 1] - SEEN[0]) - 1) * (edge - 0.9))
const short = { half: END_HALF, roof: 37.9, columns: axes(12), lamps: grouped(37.9), entrances: END_ENTRANCES }
/** Бесика, Южна and Спортклуб: one building in two lengths */
export const STANDS: Stand[] = [
  { slot: 'E', ...short },
  { slot: 'W', ...short },
  { slot: 'S', half: LONG_HALF, roof: 58.2, columns: axes(18), lamps: row(45, 58.2), entrances: LONG_ENTRANCES },
]
/** Спортклуб is split round its open entrance: three bays between these two columns */
export const PORCH = 10.26

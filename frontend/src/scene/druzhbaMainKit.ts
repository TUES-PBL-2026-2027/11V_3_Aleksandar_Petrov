import { CLUBHOUSE, SHAPE, TIERS } from '../demo/druzhba'
import { pathPoint, rowDepth, rowHeight, slotAt, tierBack, tierFront } from '../stadium/geometry'
import { block, prism, v } from './dunavMainKit'
import { Pile } from './minyorStandsKit'

export { block, prism, v }
export const WEST = TIERS.covered
export const westZ = (d: number) => pathPoint(SHAPE, 'N', slotAt(SHAPE, 'N', 0), d).z
export const WEST_EDGE = {
  front: westZ(tierFront(WEST)),
  back: westZ(tierBack(WEST)),
  lastTread: westZ(rowDepth(WEST, WEST.rows - 1)),
  top: rowHeight(WEST, WEST.rows - 1),
}
export const SIDE_STAIRS = [
  [CLUBHOUSE.x[0] - 1.5, CLUBHOUSE.x[0]],
  [CLUBHOUSE.x[1], CLUBHOUSE.x[1] + 1.7],
]

export const C = {
  cream: '#ded8c4', white: '#ece8da', plinth: '#c4bca7', concrete: '#b5ad99',
  felt: '#323638', flashing: '#626660', soffit: '#c9cbc4',
  steel: '#acb6b3', shadow: '#151e1c', black: '#151917', green: '#204f3a',
  paintGreen: '#296441', yellow: '#cbb235', glass: '#516469', door: '#6b7265',
}

export const mainPiles = () => ({
  wall: new Pile(), plaster: new Pile(), solid: new Pile(), roof: new Pile(), soffit: new Pile(), glass: new Pile(),
  score: new Pile(), crest: new Pile(), rearSign: new Pile(),
})
export type MainPiles = ReturnType<typeof mainPiles>

export function westCard(pile: Pile, x: number, y: number, z: number, w: number, h: number, facing = 1) {
  const half = w / 2 * facing
  pile.quad(v(x - half, y - h / 2, z), v(x + half, y - h / 2, z),
    v(x + half, y + h / 2, z), v(x - half, y + h / 2, z), undefined,
    [[0, 0], [1, 0], [1, 1], [0, 1]])
}

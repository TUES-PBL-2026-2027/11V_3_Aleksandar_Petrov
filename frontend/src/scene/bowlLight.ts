import { stadium } from '../store'
import { pathPoint, tierBack } from '../stadium/geometry'

const { shape, roof, blocks } = stadium
const outerRow = blocks.reduce((outer, { profile }) => Math.max(outer, tierBack(profile)), 0)
const depth = Math.min(roof.outer, outerRow) * 0.22
const rakeShift = Math.min(0.7, (roof.outer - roof.inner) / roof.hInner * 0.4)

const northWest = pathPoint(shape, 'N', 0.25, depth)
const northEast = pathPoint(shape, 'N', 0.73, depth)
const southEast = pathPoint(shape, 'S', 0.33, depth)
const southWest = pathPoint(shape, 'S', 0.78, depth)
const east = pathPoint(shape, 'E', 0.37, depth)
const west = pathPoint(shape, 'W', 0.46, depth)
const northEastCorner = pathPoint(shape, 'NE', 0.6, depth)
const southWestCorner = pathPoint(shape, 'SW', 0.34, depth)

function pool(x: number, z: number, cx: number, cz: number, halfX: number, halfZ: number) {
  const u = (x - cx) / halfX
  const v = (z - cz) / halfZ
  const edge = Math.max(0, 1 - u * u - v * v)
  return edge * edge
}

export function bowlLight(x: number, y: number, z: number): number {
  const uphill = Math.max(y, 0) * rakeShift
  const bias = Math.max(-1, Math.min(1, (0.32 * x - z) / (shape.b + shape.r0 + depth)))
  const spill =
    0.39 * pool(x, z + uphill, northWest.x, northWest.z, 34, 30) +
    0.27 * pool(x, z + uphill, northEast.x, northEast.z, 29, 26) +
    0.43 * pool(x, z - uphill, southEast.x, southEast.z, 29, 30) +
    0.20 * pool(x, z - uphill, southWest.x, southWest.z, 24, 25) +
    0.40 * pool(x - uphill, z, east.x, east.z, 31, 29) +
    0.31 * pool(x + uphill, z, west.x, west.z, 30, 25)
  const shadow =
    0.23 * pool(x - 0.7 * uphill, z + 0.7 * uphill, northEastCorner.x, northEastCorner.z, 20, 17) +
    0.24 * pool(x + 0.7 * uphill, z - 0.7 * uphill, southWestCorner.x, southWestCorner.z, 23, 18)
  return Math.max(0.62, Math.min(1.28, 0.87 + 0.17 * bias + spill - shadow))
}

// bake small differences in plastic colour once per chair
export function seatLight(x: number, y: number, z: number) {
  const tint = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
  return bowlLight(x, y, z) * (0.95 + 0.1 * (tint - Math.floor(tint)))
}

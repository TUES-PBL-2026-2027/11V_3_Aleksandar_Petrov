import { Matrix4 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { stadium } from '../store'
import { band, boxMatrix } from './band'
import { CORE_D } from './hristoBotevShared'
import { deckUnderside } from './layout'

const { shape } = stadium

export function buildCentralSkybox() {
  const halfW = shape.a - 0.4
  const dFront = 20.3
  const dGlass = 20.55
  const dBack = CORE_D
  const zFront = -(shape.b + shape.r0 + dFront)
  const zGlass = -(shape.b + shape.r0 + dGlass)
  const zBack = -(shape.b + shape.r0 + dBack)
  const yRoof = deckUnderside(dFront) + 0.12

  const plaster: Matrix4[] = []
  const darkMetal: Matrix4[] = []

  // spandrels and frieze bands on the pitch-facing facade
  const wallBand = (y0: number, y1: number, d0 = dFront, d1 = dBack) => {
    const z0 = -(shape.b + shape.r0 + d0)
    const z1 = -(shape.b + shape.r0 + d1)
    plaster.push(boxMatrix(0, (y0 + y1) / 2, (z0 + z1) / 2, 0, halfW * 2, y1 - y0, Math.abs(z1 - z0)))
  }
  wallBand(11.4, 12.6) // lower plinth behind VIP parapet
  wallBand(15.4, 16.3) // mid-floor slab band
  wallBand(19.1, yRoof) // upper frieze carrying the gold motto
  // recessed solid backing behind both window bands
  wallBand(12.6, 15.4, dGlass + 0.15, dBack)
  wallBand(16.3, 19.1, dGlass + 0.15, dBack)

  // vertical structural concrete piers dividing the skybox glazing into bays
  const pierCount = 10
  for (let i = 0; i <= pierCount; i++) {
    const x = -halfW + (2 * halfW * i) / pierCount
    const w = i === 0 || i === pierCount ? 0.9 : 0.72
    plaster.push(boxMatrix(x, (12.6 + 19.1) / 2, (zFront + zGlass - 0.15) / 2, 0, w, 19.1 - 12.6, dGlass - dFront + 0.15))
  }

  // window bands (level 1: 12.6..15.4, level 2: 16.3..19.1)
  const windowBand = (y0: number, y1: number) =>
    band([
      { paths: [[[-halfW, zGlass], [halfW, zGlass]]], y: y0 },
      { paths: [[[-halfW, zGlass], [halfW, zGlass]]], y: y1 },
    ])
  const glass = mergeGeometries([windowBand(12.6, 15.4), windowBand(16.3, 19.1)])

  // vertical dark window mullions & horizontal transoms
  const mullionCount = Math.round((halfW * 2) / 2.2)
  for (let i = 0; i <= mullionCount; i++) {
    const x = -halfW + (2 * halfW * i) / mullionCount
    darkMetal.push(boxMatrix(x, (12.6 + 15.4) / 2, zGlass + 0.03, 0, 0.08, 2.8, 0.08))
    darkMetal.push(boxMatrix(x, (16.3 + 19.1) / 2, zGlass + 0.03, 0, 0.08, 2.8, 0.08))
  }
  // upper level glass balcony railing + dark handrail
  const railZ = zFront - 0.08
  const railing = band([
    { paths: [[[-halfW, railZ], [halfW, railZ]]], y: 16.3 },
    { paths: [[[-halfW, railZ], [halfW, railZ]]], y: 17.35 },
  ])
  darkMetal.push(boxMatrix(0, 17.36, railZ, 0, halfW * 2, 0.06, 0.06))
  for (let i = 0; i <= mullionCount; i++) {
    const x = -halfW + (2 * halfW * i) / mullionCount
    darkMetal.push(boxMatrix(x, 16.82, railZ, 0, 0.04, 1.05, 0.04))
  }

  // side end walls closing the skybox block at x = ±halfW
  for (const side of [-1, 1]) {
    plaster.push(boxMatrix(side * halfW, (11.4 + yRoof) / 2, (zFront + zBack) / 2, 0, 0.45, yRoof - 11.4, dBack - dFront))
  }

  return { plaster, darkMetal, glass, railing, mottoZ: zFront + 0.06 }
}

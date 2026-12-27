import { aleksandarShalamanov, SLAVIA_ARC, SLAVIA_MAIN, SLAVIA_REAR } from '../demo/aleksandarShalamanov'
import { pathPoint, slotAt, tierBack, tierTop } from '../stadium/geometry'
import { band, segPaths, type Path, type Seg } from './band'
import { slaviaParkY } from './slaviaBowlStand'
import { type SlaviaMainParts } from './slaviaMainStructure'

const { shape, ring, tiers } = aleksandarShalamanov
const slot = 'N'
const origin = pathPoint(shape, slot, 0.5, 0).z
const [left, right] = SLAVIA_MAIN.buildingX
const [openingLeft, openingRight] = SLAVIA_MAIN.lowerTunnel
const main = ring.N![0].profile!
const [terrace, upper] = tiers
const mainBack = tierBack(main)
const landing = tierTop(main)
const upperFront = upper.d0
const sideWall = 0.18
const apronFloor = 0.035
const { walkRise, walkWidth, bankRun } = SLAVIA_REAR

function shoulders(parts: SlaviaMainParts) {
  const { add, span, prism } = parts
  const d0 = upperFront - 0.035
  span('concrete', (left + right) / 2, right - left, 0, landing, mainBack, d0)
  span('concrete', (left + right) / 2, right - left, 0, upper.h0 - upper.fascia + 0.025, d0, tierBack(upper) + 1.65)

  const s = (x: number) => slotAt(shape, slot, x)
  const east: Seg = { slot: 'NE', s0: 0, s1: SLAVIA_ARC.seated }
  const west: Seg = { slot: 'NW', s0: 1 - SLAVIA_ARC.seated, s1: 1 }
  const straights: Seg[] = [{ slot, s0: 0, s1: s(left) }, { slot, s0: s(right), s1: 1 }]
  const arcY = tierTop(terrace) + walkRise
  const change = arcY - landing
  for (const [i, edge] of straights.entries()) {
    const arc = i === 0 ? west : east
    const shoulderX = i === 0 ? left - 0.012 : right - sideWall + 0.012
    const back = (extra: number) => segPaths(shape, [edge], mainBack + extra).map((path) => path.map(([x, z]) => {
      const shore = i === 0 ? left : right
      const progress = (x - shore) / ((i === 0 ? -shape.a : shape.a) - shore)
      return [x, z - progress * (tierBack(terrace) - mainBack), progress * change] as [number, number, number]
    }))
    const arcBack = (extra: number) => segPaths(shape, [arc], tierBack(terrace) + extra)
    const rise = [{ path: back, top: landing }, { path: arcBack, top: arcY }]
    for (const { path, top } of rise) {
      add('concrete', band([{ paths: path(0), y: top - main.fascia - 0.02 }, { paths: path(0), y: top }]))
      add('paving', band([{ paths: path(0), y: top }, { paths: path(walkWidth), y: top }]))
      const toe = path(walkWidth + bankRun).map((p) => p.map(([x, z]): Path[number] => [x, z, slaviaParkY(x, z)]))
      add('grass', band([{ paths: path(walkWidth), y: top - 0.04 }, { paths: toe, y: 0 }]))
    }
    // a retaining end where the low bank meets the taller side of the building
    const end = mainBack + walkWidth + bankRun
    prism('concrete', [[mainBack, 0], [end, 0], [mainBack + walkWidth, landing], [mainBack, landing]], shoulderX, sideWall)
  }
}

function tunnel(parts: SlaviaMainParts) {
  const { span, prism, beam, box } = parts
  const x = (openingLeft + openingRight) / 2
  const width = openingRight - openingLeft
  const exit = origin - SLAVIA_MAIN.tunnelExit
  const coverFront = exit + 3.25
  const coverRear = mainBack - 8.7
  const coverY = 2.36
  const stairFront = coverRear + 0.44
  const stairDepth = mainBack - stairFront
  const steps = Math.ceil((landing - apronFloor) / 0.19)
  const tread = stairDepth / steps
  const rise = (landing - apronFloor) / steps
  const stairWidth = width - 2 * sideWall
  const slopeAt = main.d0 + (coverY - main.h0 - 0.81) / (landing - main.h0) * (mainBack - main.d0)

  span('apron', x, width, -0.03, apronFloor, exit, 0)
  span('concrete', x, width, -0.05, apronFloor, 0, stairFront)
  for (let i = 0; i < steps; i++) {
    const d = stairFront + tread * i
    const y = apronFloor + rise * (i + 1)
    span('concrete', x, stairWidth, -0.03, y, d, d + tread)
  }

  for (const xWall of [openingLeft, openingRight - sideWall]) {
    prism('facade', [
      [coverFront, 0], [mainBack, 0], [mainBack, landing + 0.81],
      [slopeAt, coverY], [coverFront, coverY],
    ], xWall, sideWall)
    const railX = xWall + sideWall / 2
    beam('steel', [railX, landing + 0.83, mainBack], [railX, coverY + 0.02, slopeAt], sideWall + 0.01, 0.06)
    beam('steel', [railX, coverY + 0.02, slopeAt], [railX, coverY + 0.02, coverFront], sideWall + 0.01, 0.06)
  }

  for (let i = 0; i <= 6; i++) {
    const d = coverFront + (coverRear - coverFront) * i / 6
    box('mullion', x, coverY, d, width, 0.065, 0.058)
  }
  for (const xRail of [openingLeft + sideWall / 2, x, openingRight - sideWall / 2]) {
    beam('mullion', [xRail, coverY, coverFront], [xRail, coverY, coverRear], 0.062)
  }
  const y = coverY + 0.028
  return band([coverFront, coverRear].map((d) => ({
    y, paths: [[[openingLeft, origin - d], [openingRight, origin - d]]],
  })))
}

export function buildSlaviaGround(parts: SlaviaMainParts) {
  shoulders(parts)
  return tunnel(parts)
}


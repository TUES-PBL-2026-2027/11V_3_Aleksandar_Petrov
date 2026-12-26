import type { ComponentProps } from 'react'
import { EndWalls } from './EndWalls'
import { PoleMasts } from './PoleMasts'
import { SpartakFar } from './SpartakFar'
import { SpartakMain } from './SpartakMain'
import { Surroundings } from './Surroundings'

const MASTS = [
  { x: 73.1, z: -38.1, foot: 1.4 }, { x: 62.8, z: 51.4, foot: 1.4 }, { x: -68.5, z: 45.5, foot: 1.4 }, { x: -65, z: -43.5, foot: 1.4 },
]
const HEAD = { cols: 6, rows: 4, dx: 0.88, dy: 1, tilt: 0.42 }

const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-92, -62, 92, 62], color: '#3c5236', y: -0.6 }

export function Spartak() {
  return <>
    <Surroundings reach={32} glow="#4b5566" site={SITE} />
    <EndWalls />
    <SpartakMain />
    <SpartakFar />
    <PoleMasts masts={MASTS} height={33} head={HEAD} />
  </>
}

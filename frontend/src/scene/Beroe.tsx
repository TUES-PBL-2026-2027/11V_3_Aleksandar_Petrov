import type { ComponentProps } from 'react'
import { MASTS } from '../demo/beroe'
import { BeroeMain } from './BeroeMain'
import { BeroeYard } from './BeroeYard'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-100, -76, 100, 76], color: '#4c6138', y: -0.6 }

export function Beroe() {
  return <>
    <Surroundings reach={42} glow="#4c5552" site={SITE} />
    <FloodRig positions={RIG} />
    <BeroeMain />
    <BeroeYard />
  </>
}

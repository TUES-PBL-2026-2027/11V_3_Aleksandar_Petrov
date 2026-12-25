import type { ComponentProps } from 'react'
import { MASTS } from '../demo/pirin'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'
import { PirinMain } from './PirinMain'
import { PirinYard } from './PirinYard'

const RIG = MASTS.feet.map(([x, z], i) => [x, MASTS.lamps[i], z] as const)

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-118, -56, 110, 60], color: '#4a5432' }

export function Pirin() {
  return <>
    <Surroundings reach={48} glow="#46544c" site={SITE} />
    <FloodRig positions={RIG} />
    <PirinMain />
    <PirinYard />
  </>
}

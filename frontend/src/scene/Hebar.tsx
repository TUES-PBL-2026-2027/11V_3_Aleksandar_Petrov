import type { ComponentProps } from 'react'
import { MASTS } from '../demo/hebar'
import { FloodRig } from './Floodlights'
import { HebarMain } from './HebarMain'
import { HebarYard } from './HebarYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-120, -85, 113, 75], color: '#6b6045' }

export function Hebar() {
  return <>
    <Surroundings reach={48} glow="#46544c" site={SITE} />
    <FloodRig positions={RIG} />
    <HebarMain />
    <HebarYard />
  </>
}

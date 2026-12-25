import type { ComponentProps } from 'react'
import { MASTS } from '../demo/yantra'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'
import { YantraMain } from './YantraMain'
import { YantraYard } from './YantraYard'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-130, -128, 130, 122], color: '#515640' }

export function Yantra() {
  return <>
    <Surroundings reach={48} glow="#46544c" site={SITE} />
    <FloodRig positions={RIG} />
    <YantraMain />
    <YantraYard />
  </>
}

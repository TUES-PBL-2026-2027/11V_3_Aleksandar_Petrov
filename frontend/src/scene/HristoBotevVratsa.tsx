import type { ComponentProps } from 'react'
import { MASTS } from '../demo/hristoBotevVratsa'
import { FloodRig } from './Floodlights'
import { HristoBotevVratsaMain } from './HristoBotevVratsaMain'
import { HristoBotevVratsaYard } from './HristoBotevVratsaYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-140, -115, 140, 115], color: '#4d5c38' }

export function HristoBotevVratsa() {
  return <>
    <Surroundings reach={48} glow="#4c4f56" site={SITE} />
    <FloodRig positions={RIG} />
    <HristoBotevVratsaMain />
    <HristoBotevVratsaYard />
  </>
}

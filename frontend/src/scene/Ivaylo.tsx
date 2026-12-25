import type { ComponentProps } from 'react'
import { MASTS } from '../demo/ivaylo'
import { FloodRig } from './Floodlights'
import { IvayloMain } from './IvayloMain'
import { IvayloYard } from './IvayloYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-136, -100, 126, 92], color: '#56565a' }

export function Ivaylo() {
  return <>
    <Surroundings reach={48} glow="#4c4f56" site={SITE} />
    <FloodRig positions={RIG} />
    <IvayloMain />
    <IvayloYard />
  </>
}

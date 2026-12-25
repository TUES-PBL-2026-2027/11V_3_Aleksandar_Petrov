import type { ComponentProps } from 'react'
import { FloodRig } from './Floodlights'
import { BonchukMain } from './BonchukMain'
import { BonchukYard } from './BonchukYard'
import { Surroundings } from './Surroundings'

// the ground has no floodlights in real life: these light the pitch like a hired rig, with no masts to see
const RIG = [[66, 31, -46], [-66, 31, 46], [66, 31, 46], [-66, 31, -46]] as const

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-128, -92, 125, 84], color: '#776a46' }

export function Bonchuk() {
  return <>
    <Surroundings reach={48} glow="#4f4c44" site={SITE} />
    <FloodRig positions={RIG} />
    <BonchukMain />
    <BonchukYard />
  </>
}

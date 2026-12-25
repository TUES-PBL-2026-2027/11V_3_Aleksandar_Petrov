import type { ComponentProps } from 'react'
import { MASTS } from '../demo/ogosta'
import { FloodRig } from './Floodlights'
import { OgostaMain } from './OgostaMain'
import { OgostaYard } from './OgostaYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-122, -131, 122, 78], color: '#4f6238' }

export function Ogosta() {
  return <>
    <Surroundings reach={48} glow="#4c4f56" site={SITE} />
    <FloodRig positions={RIG} />
    <OgostaMain />
    <OgostaYard />
  </>
}

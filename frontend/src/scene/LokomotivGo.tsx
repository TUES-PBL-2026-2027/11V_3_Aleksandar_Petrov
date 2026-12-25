import type { ComponentProps } from 'react'
import { MASTS } from '../demo/lokomotivGo'
import { FloodRig } from './Floodlights'
import { LokomotivGoMain } from './LokomotivGoMain'
import { LokomotivGoYard } from './LokomotivGoYard'
import { Surroundings } from './Surroundings'

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-118, -84, 116, 82], color: '#4a5434' }

export function LokomotivGo() {
  return <>
    <Surroundings reach={48} glow="#46544c" site={SITE} />
    <FloodRig positions={MASTS} />
    <LokomotivGoMain />
    <LokomotivGoYard />
  </>
}

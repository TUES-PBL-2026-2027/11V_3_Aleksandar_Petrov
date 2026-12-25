import type { ComponentProps } from 'react'
import { MASTS } from '../demo/lovech'
import { FloodRig } from './Floodlights'
import { LovechMain } from './LovechMain'
import { LovechYard } from './LovechYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

/** the flat ground of the yard: its colour carries on outside it */
const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-88, -88, 88, 92], color: '#4f6337' }

export function Lovech() {
  return <>
    <Surroundings reach={48} glow="#5a4a44" site={SITE} />
    <FloodRig positions={RIG} />
    <LovechMain />
    <LovechYard />
  </>
}

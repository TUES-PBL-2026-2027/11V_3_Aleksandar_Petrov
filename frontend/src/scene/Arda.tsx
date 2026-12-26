import type { ComponentProps } from 'react'
import { MASTS } from '../demo/arda'
import { ArdaMain } from './ArdaMain'
import { ArdaYard } from './ArdaYard'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-100, -72, 100, 72], color: '#4f6435', y: -0.6 }

export function Arda() {
  return <>
    <Surroundings reach={42} glow="#4c5552" site={SITE} />
    <FloodRig positions={RIG} />
    <ArdaMain />
    <ArdaYard />
  </>
}

import type { ComponentProps } from 'react'
import { MASTS } from '../demo/druzhba'
import { DruzhbaMain } from './DruzhbaMain'
import { DruzhbaYard } from './DruzhbaYard'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-98, -64, 98, 64], color: '#4f6435', y: -0.6 }

export function Druzhba() {
  return <>
    <Surroundings reach={42} glow="#4c5552" site={SITE} />
    <FloodRig positions={RIG} />
    <DruzhbaMain />
    <DruzhbaYard />
  </>
}

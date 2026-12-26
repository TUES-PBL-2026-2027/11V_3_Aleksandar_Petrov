import type { ComponentProps } from 'react'
import { MASTS } from '../demo/dunav'
import { DunavMain } from './DunavMain'
import { DunavYard } from './DunavYard'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-100, -72, 100, 72], color: '#526b37', y: -0.6 }

export function Dunav() {
  return <>
    <Surroundings reach={42} glow="#4c5552" site={SITE} />
    <FloodRig positions={RIG} />
    <DunavMain />
    <DunavYard />
  </>
}

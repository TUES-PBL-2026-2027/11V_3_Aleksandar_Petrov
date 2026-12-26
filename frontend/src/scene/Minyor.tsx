import type { ComponentProps } from 'react'
import { FloodRig } from './Floodlights'
import { MinyorClub } from './MinyorClub'
import { MinyorStands } from './MinyorStands'
import { Surroundings } from './Surroundings'

// the ground has no floodlights in real life: these light the pitch like a hired rig, with no masts to see
const RIG = [[66, 31, -44], [-66, 31, 44], [66, 31, 44], [-66, 31, -44]] as const

const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-106, -72, 106, 72], color: '#475c31', y: -0.6 }

export function Minyor() {
  return <>
    <Surroundings reach={36} glow="#4d4f3c" site={SITE} />
    <FloodRig positions={RIG} />
    <MinyorStands />
    <MinyorClub />
  </>
}

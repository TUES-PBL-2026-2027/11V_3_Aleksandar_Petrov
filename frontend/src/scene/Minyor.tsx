import { FloodRig } from './Floodlights'
import { MinyorClub } from './MinyorClub'
import { MinyorStands } from './MinyorStands'
import { Surroundings } from './Surroundings'

// the ground has no floodlights in real life: these light the pitch like a hired rig, with no masts to see
const RIG = [[66, 31, -44], [-66, 31, 44], [66, 31, 44], [-66, 31, -44]] as const

export function Minyor() {
  return <>
    <Surroundings reach={36} glow="#4d4f3c" />
    <FloodRig positions={RIG} />
    <MinyorStands />
    <MinyorClub />
  </>
}

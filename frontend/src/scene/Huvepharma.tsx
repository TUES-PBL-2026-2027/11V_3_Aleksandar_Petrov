import { EndWalls } from './EndWalls'
import { HuvepharmaGrounds } from './HuvepharmaGrounds'
import { HuvepharmaMain } from './HuvepharmaMain'
import { HuvepharmaStands } from './HuvepharmaStands'
import { MASTS, MAST_HEIGHT } from './huvepharmaShared'
import { Surroundings } from './Surroundings'
import { FloodRig } from './Floodlights'

export function Huvepharma() {
  return <>
    <Surroundings reach={40} glow="#0d7a45" />
    <EndWalls />
    <HuvepharmaStands />
    <HuvepharmaMain />
    <HuvepharmaGrounds />
    <FloodRig positions={[0, 2, 1, 3].map((i) => [MASTS[i].x, MAST_HEIGHT, MASTS[i].z])} />
  </>
}

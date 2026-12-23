import { EndWalls } from './EndWalls'
import { FloodRig } from './Floodlights'
import { LautaGrounds } from './LautaGrounds'
import { LautaMain } from './LautaMain'
import { LautaStands } from './LautaStands'
import { Surroundings } from './Surroundings'

// the lamps stand on all four roof edges; one light stands in for each end of the two long rows
const RIG = [[46, 20.5, -39.8], [-46, 20.5, 38.6], [46, 20.5, 38.6], [-46, 20.5, -39.8]] as const

export function Lauta() {
  return <>
    <Surroundings reach={40} glow="#5a6068" />
    <EndWalls />
    <LautaStands />
    <LautaMain />
    <LautaGrounds />
    <FloodRig positions={RIG} />
  </>
}

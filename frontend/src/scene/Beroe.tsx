import { MASTS } from '../demo/beroe'
import { BeroeMain } from './BeroeMain'
import { BeroeYard } from './BeroeYard'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Beroe() {
  return <>
    <Surroundings reach={42} glow="#4c5552" />
    <FloodRig positions={RIG} />
    <BeroeMain />
    <BeroeYard />
  </>
}

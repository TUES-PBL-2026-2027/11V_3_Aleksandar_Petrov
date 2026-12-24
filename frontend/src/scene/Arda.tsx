import { MASTS } from '../demo/arda'
import { ArdaMain } from './ArdaMain'
import { ArdaYard } from './ArdaYard'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Arda() {
  return <>
    <Surroundings reach={42} glow="#4c5552" />
    <FloodRig positions={RIG} />
    <ArdaMain />
    <ArdaYard />
  </>
}

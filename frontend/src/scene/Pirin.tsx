import { MASTS } from '../demo/pirin'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'
import { PirinMain } from './PirinMain'
import { PirinYard } from './PirinYard'

const RIG = MASTS.feet.map(([x, z], i) => [x, MASTS.lamps[i], z] as const)

export function Pirin() {
  return <>
    <Surroundings reach={48} glow="#46544c" />
    <FloodRig positions={RIG} />
    <PirinMain />
    <PirinYard />
  </>
}

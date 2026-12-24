import { MASTS } from '../demo/yantra'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'
import { YantraMain } from './YantraMain'
import { YantraYard } from './YantraYard'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Yantra() {
  return <>
    <Surroundings reach={48} glow="#46544c" />
    <FloodRig positions={RIG} />
    <YantraMain />
    <YantraYard />
  </>
}

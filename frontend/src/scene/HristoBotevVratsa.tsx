import { MASTS } from '../demo/hristoBotevVratsa'
import { FloodRig } from './Floodlights'
import { HristoBotevVratsaMain } from './HristoBotevVratsaMain'
import { HristoBotevVratsaYard } from './HristoBotevVratsaYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function HristoBotevVratsa() {
  return <>
    <Surroundings reach={48} glow="#4c4f56" />
    <FloodRig positions={RIG} />
    <HristoBotevVratsaMain />
    <HristoBotevVratsaYard />
  </>
}

import { MASTS } from '../demo/hebar'
import { FloodRig } from './Floodlights'
import { HebarMain } from './HebarMain'
import { HebarYard } from './HebarYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Hebar() {
  return <>
    <Surroundings reach={48} glow="#46544c" />
    <FloodRig positions={RIG} />
    <HebarMain />
    <HebarYard />
  </>
}

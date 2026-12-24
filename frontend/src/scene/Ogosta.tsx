import { MASTS } from '../demo/ogosta'
import { FloodRig } from './Floodlights'
import { OgostaMain } from './OgostaMain'
import { OgostaYard } from './OgostaYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Ogosta() {
  return <>
    <Surroundings reach={48} glow="#4c4f56" />
    <FloodRig positions={RIG} />
    <OgostaMain />
    <OgostaYard />
  </>
}

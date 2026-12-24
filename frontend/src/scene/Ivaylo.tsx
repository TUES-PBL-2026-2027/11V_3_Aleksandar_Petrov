import { MASTS } from '../demo/ivaylo'
import { FloodRig } from './Floodlights'
import { IvayloMain } from './IvayloMain'
import { IvayloYard } from './IvayloYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Ivaylo() {
  return <>
    <Surroundings reach={48} glow="#4c4f56" />
    <FloodRig positions={RIG} />
    <IvayloMain />
    <IvayloYard />
  </>
}

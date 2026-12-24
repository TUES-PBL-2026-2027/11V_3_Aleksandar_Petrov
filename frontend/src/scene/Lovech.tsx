import { MASTS } from '../demo/lovech'
import { FloodRig } from './Floodlights'
import { LovechMain } from './LovechMain'
import { LovechYard } from './LovechYard'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Lovech() {
  return <>
    <Surroundings reach={48} glow="#5a4a44" />
    <FloodRig positions={RIG} />
    <LovechMain />
    <LovechYard />
  </>
}

import { MASTS } from '../demo/dunav'
import { DunavMain } from './DunavMain'
import { DunavYard } from './DunavYard'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Dunav() {
  return <>
    <Surroundings reach={42} glow="#4c5552" />
    <FloodRig positions={RIG} />
    <DunavMain />
    <DunavYard />
  </>
}

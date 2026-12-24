import { MASTS } from '../demo/druzhba'
import { DruzhbaMain } from './DruzhbaMain'
import { DruzhbaYard } from './DruzhbaYard'
import { FloodRig } from './Floodlights'
import { Surroundings } from './Surroundings'

const RIG = MASTS.feet.map(([x, z]) => [x, MASTS.lamps, z] as const)

export function Druzhba() {
  return <>
    <Surroundings reach={42} glow="#4c5552" />
    <FloodRig positions={RIG} />
    <DruzhbaMain />
    <DruzhbaYard />
  </>
}

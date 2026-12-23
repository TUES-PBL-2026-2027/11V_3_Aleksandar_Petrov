import { MAST_TOP } from '../demo/lazur'
import { FloodRig } from './Floodlights'
import { LazurRoofs } from './LazurRoofs'
import { LazurYard } from './LazurYard'
import { Surroundings } from './Surroundings'

// the lamps of four of the ten masts light the pitch, two on each roof
const RIG = [[-32, -1], [32, 1], [32, -1], [-32, 1]].map(([x, side]) => [x, MAST_TOP.y, side * MAST_TOP.z] as const)

export function Lazur() {
  return <>
    <Surroundings reach={30} glow="#4c5552" />
    <FloodRig positions={RIG} />
    <LazurRoofs />
    <LazurYard />
  </>
}

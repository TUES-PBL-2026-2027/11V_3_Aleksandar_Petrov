import { FloodRig } from './Floodlights'
import { BonchukMain } from './BonchukMain'
import { BonchukYard } from './BonchukYard'
import { Surroundings } from './Surroundings'

// the ground has no floodlights in real life: these light the pitch like a hired rig, with no masts to see
const RIG = [[66, 31, -46], [-66, 31, 46], [66, 31, 46], [-66, 31, -46]] as const

export function Bonchuk() {
  return <>
    <Surroundings reach={48} glow="#4f4c44" />
    <FloodRig positions={RIG} />
    <BonchukMain />
    <BonchukYard />
  </>
}

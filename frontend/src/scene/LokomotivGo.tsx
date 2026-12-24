import { MASTS } from '../demo/lokomotivGo'
import { FloodRig } from './Floodlights'
import { LokomotivGoMain } from './LokomotivGoMain'
import { LokomotivGoYard } from './LokomotivGoYard'
import { Surroundings } from './Surroundings'

export function LokomotivGo() {
  return <>
    <Surroundings reach={48} glow="#46544c" />
    <FloodRig positions={MASTS} />
    <LokomotivGoMain />
    <LokomotivGoYard />
  </>
}

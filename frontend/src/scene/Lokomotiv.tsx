import { MAST_HEIGHT, MASTS } from '../demo/lokomotivSofia'
import { LokomotivA } from './LokomotivA'
import { LokomotivV } from './LokomotivV'
import { PoleMasts } from './PoleMasts'
import { Surroundings } from './Surroundings'

const POLES = MASTS.map((m) => ({ ...m, foot: 0.8 }))
// 22 lamps per mast
const HEAD = { cols: 6, rows: 4, dx: 0.8, dy: 0.85, tilt: 0.42 }

export function Lokomotiv() {
  return <>
    <Surroundings reach={30} glow="#4b5566" />
    <PoleMasts masts={POLES} height={MAST_HEIGHT} head={HEAD} />
    <LokomotivA />
    <LokomotivV />
  </>
}

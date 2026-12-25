import { MAST_HEIGHT, MASTS } from '../demo/bistritsa'
import { BistritsaFar } from './BistritsaFar'
import { BistritsaMain } from './BistritsaMain'
import { BistritsaOuter } from './BistritsaOuter'
import { PoleMasts } from './PoleMasts'
import { Surroundings } from './Surroundings'

// the masts stand by the front walls, so their footings stay narrow
const POLES = MASTS.map(([x, z]) => ({ x, z, foot: 0, block: 0.9 }))
// 6+6+6 lamps and two under the second and fifth columns
const HEAD = { cols: 6, rows: 4, dx: 0.62, dy: 0.62, tilt: 0.3, bottom: [1, 4] }

// the shared parts give the masts, stairs, pitch and goals; dugouts, tunnel, walls, roof and screen are the two parts below
export function Bistritsa() {
  return <>
    <Surroundings reach={14} glow="#4d5a52" />
    <PoleMasts masts={POLES} height={MAST_HEIGHT} head={HEAD} />
    <BistritsaMain />
    <BistritsaFar />
    <BistritsaOuter />
  </>
}

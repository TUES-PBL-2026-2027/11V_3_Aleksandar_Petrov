import { useMemo } from 'react'
import { buildHouse } from './lovechMainHouse'
import { buildMainStand } from './lovechMainStand'
import { colouredPieces } from './lovechYardKit'
import { LovechParts } from './LovechParts'

/** the main stand: its front, stairs, way out, shelters, galleries and the building behind */
export function LovechMain() {
  const pieces = useMemo(() => colouredPieces((bag) => { buildMainStand(bag); buildHouse(bag) }), [])
  return <LovechParts pieces={pieces} />
}

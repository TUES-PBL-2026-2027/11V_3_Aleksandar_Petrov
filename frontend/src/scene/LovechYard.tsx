import { useMemo } from 'react'
import type { Matrix4 } from 'three'
import { LampBank } from './Floodlights'
import { buildGround, buildMasts } from './lovechYardOuter'
import { colouredPieces } from './lovechYardKit'
import { buildRoof } from './lovechYardRoof'
import { buildStands } from './lovechYardStands'
import { LovechParts } from './LovechParts'

/** the roof, the three roofed stands, the little open ones, the masts and the ground */
export function LovechYard() {
  const { pieces, lamps } = useMemo(() => {
    let lamps: Matrix4[] = []
    const pieces = colouredPieces((bag) => {
      buildStands(bag)
      buildRoof(bag)
      buildGround(bag)
      lamps = buildMasts(bag)
    })
    return { pieces, lamps }
  }, [])
  return <>
    <LovechParts pieces={pieces} />
    <LampBank matrices={lamps} mast />
  </>
}

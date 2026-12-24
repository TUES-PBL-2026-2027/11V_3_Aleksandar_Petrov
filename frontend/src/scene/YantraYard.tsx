import { useMemo } from 'react'
import { LampBank } from './Floodlights'
import { yardBag } from './ivayloYardKit'
import { YantraParts } from './YantraParts'
import { buildHill } from './yantraYardHill'
import { buildOuter } from './yantraYardOuter'
import { buildBenches } from './yantraYardStands'
import { buildTrack } from './yantraYardTrack'

function build() {
  const bag = yardBag()
  buildTrack(bag)
  buildBenches(bag)
  buildHill(bag)
  return { bag, lamps: buildOuter(bag) }
}

/** the track, the old benches, the hill, the masts and the ground round the stadium */
export function YantraYard() {
  const { bag, lamps } = useMemo(build, [])
  return <>
    <YantraParts bag={bag} />
    <LampBank matrices={lamps} mast />
  </>
}

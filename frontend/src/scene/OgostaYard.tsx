import { useMemo } from 'react'
import type { Matrix4 } from 'three'
import { LampBank } from './Floodlights'
import { OgostaParts } from './OgostaParts'
import { assemble } from './ogostaYardKit'
import { buildMasts, buildOuter } from './ogostaYardOuter'
import { buildBend, buildFar, buildSteel } from './ogostaYardStands'
import { buildTrack } from './ogostaYardTrack'

/** the track, the stand opposite, both bends, cabins, masts, the wall and the ground */
export function OgostaYard() {
  const { lamps, ...parts } = useMemo(() => {
    let lamps: Matrix4[] = []
    const built = assemble((bag, boards) => {
      buildTrack(bag, boards)
      buildFar(bag, boards)
      buildBend(bag, boards)
      buildSteel(bag)
      buildOuter(bag, boards)
      lamps = buildMasts(bag)
    })
    return { ...built, lamps }
  }, [])
  return <>
    <OgostaParts {...parts} />
    <LampBank matrices={lamps} mast />
  </>
}

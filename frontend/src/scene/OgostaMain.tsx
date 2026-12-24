import { useMemo } from 'react'
import { buildStand } from './ogostaMainStand'
import { buildHall } from './ogostaMainHall'
import { OgostaParts } from './OgostaParts'
import { assemble } from './ogostaYardKit'

/** the main stand with its box and the players' way out, and the sports hall behind */
export function OgostaMain() {
  const parts = useMemo(() => assemble((bag, boards) => {
    buildStand(bag, boards)
    buildHall(bag)
  }), [])
  return <OgostaParts {...parts} />
}

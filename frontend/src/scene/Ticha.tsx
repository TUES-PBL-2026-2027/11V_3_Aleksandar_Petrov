import type { ComponentProps } from 'react'
import { EndWalls } from './EndWalls'
import { Surroundings } from './Surroundings'
import { TichaFar } from './TichaFar'
import { TichaHall } from './TichaHall'
import { TichaMain } from './TichaMain'
import { TichaMasts } from './TichaMasts'

const SITE: ComponentProps<typeof Surroundings>['site'] = { rect: [-80, -54, 80, 54], color: '#46683a', y: -0.6 }

export function Ticha() {
  return <>
    <Surroundings reach={30} glow="#4d5a52" site={SITE} />
    <EndWalls />
    <TichaMain />
    <TichaFar />
    <TichaHall />
    <TichaMasts />
  </>
}

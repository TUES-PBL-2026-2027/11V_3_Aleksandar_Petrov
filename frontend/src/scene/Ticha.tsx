import { EndWalls } from './EndWalls'
import { Surroundings } from './Surroundings'
import { TichaFar } from './TichaFar'
import { TichaHall } from './TichaHall'
import { TichaMain } from './TichaMain'
import { TichaMasts } from './TichaMasts'

export function Ticha() {
  return <>
    <Surroundings reach={30} glow="#4d5a52" />
    <EndWalls />
    <TichaMain />
    <TichaFar />
    <TichaHall />
    <TichaMasts />
  </>
}

import { SlaviaBowl } from './SlaviaBowl'
import { SlaviaMain } from './SlaviaMain'
import { Surroundings } from './Surroundings'

export function Slavia() {
  return <>
    <Surroundings reach={32} glow="#4b5566" />
    <SlaviaBowl />
    <SlaviaMain />
  </>
}

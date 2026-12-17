import { useMemo } from 'react'
import { groundTexture } from './gerenaGround'
import { GROUND, RING } from './gerenaSite'
import { stadium } from '../store'
import { Surroundings } from './Surroundings'

export function Parkland() {
  const pavement = useMemo(() => ({ map: groundTexture(), size: GROUND.size }), [])
  return <Surroundings reach={RING.road[1] - stadium.shape.r0} pavement={pavement} />
}

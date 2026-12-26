import { useMemo } from 'react'
import { groundTexture } from './gerenaGround'
import { GROUND, RING } from './gerenaSite'
import { stadium } from '../store'
import { Surroundings } from './Surroundings'
import { preloadPicture, useCrest } from './useCrest'

const SLOGAN = '/assets/textures/georgi-asparuhov-slogan.webp'
preloadPicture(SLOGAN)

export function Parkland() {
  const slogan = useCrest(SLOGAN)
  const pavement = useMemo(() => ({ map: groundTexture(slogan), size: GROUND.size }), [slogan])
  return <Surroundings reach={RING.road[1] - stadium.shape.r0} pavement={pavement} />
}

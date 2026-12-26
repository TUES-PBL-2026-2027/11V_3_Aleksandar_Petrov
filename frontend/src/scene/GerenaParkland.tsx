import { useTexture } from '@react-three/drei'
import { useMemo } from 'react'
import { groundTexture } from './gerenaGround'
import { GROUND, RING } from './gerenaSite'
import { stadium } from '../store'
import { Surroundings } from './Surroundings'

export function Parkland() {
  const slogan = useTexture('/assets/textures/georgi-asparuhov-slogan.webp')
  const pavement = useMemo(() => ({ map: groundTexture(slogan.image as HTMLImageElement), size: GROUND.size }), [slogan])
  return <Surroundings reach={RING.road[1] - stadium.shape.r0} pavement={pavement} />
}

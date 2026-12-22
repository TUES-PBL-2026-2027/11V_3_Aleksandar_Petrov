import { useMemo } from 'react'
import { COLORS } from '../colors'
import type { SlotId, TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { noRaycast } from './band'
import { useConcrete } from './concrete'
import { endCaps } from './extrude'
import { HuvepharmaGrounds } from './HuvepharmaGrounds'
import { HuvepharmaMain } from './HuvepharmaMain'
import { HuvepharmaStands } from './HuvepharmaStands'
import { MASTS, MAST_HEIGHT } from './huvepharmaShared'
import { Surroundings } from './Surroundings'

/** the stands do not touch, so each run of blocks gets a closing wall at both ends */
function EndWalls() {
  const concrete = useConcrete()
  const geometry = useMemo(() => {
    const runs = new Map<string, { tier: TierProfile; slot: SlotId; s: number[] }>()
    for (const { profile: tier, slot, s0, s1 } of stadium.blocks) {
      const key = `${slot}|${tier.d0}|${tier.rows}`
      const run = runs.get(key) ?? { tier, slot, s: [] }
      // an edge shared by two blocks is inside the stand
      for (const s of [s0, s1]) run.s = run.s.some((x) => Math.abs(x - s) < 1e-6) ? run.s.filter((x) => Math.abs(x - s) >= 1e-6) : [...run.s, s]
      runs.set(key, run)
    }
    return endCaps(stadium.shape, [...runs.values()].flatMap(({ tier, slot, s }) => s.map((s) => ({ tier, slot, s }))))
  }, [])
  return <mesh geometry={geometry} raycast={noRaycast} castShadow receiveShadow>
    <meshLambertMaterial {...concrete.maps} color={concrete.color} side={2} />
  </mesh>
}

export function Huvepharma() {
  return <>
    <Surroundings reach={40} glow="#0d7a45" />
    <EndWalls />
    <HuvepharmaStands />
    <HuvepharmaMain />
    <HuvepharmaGrounds />
    {MASTS.map(({ x, z }, i) => <spotLight key={i} position={[x, MAST_HEIGHT, z]} color={COLORS.flood}
      intensity={i === 0 ? 2.8 : 1.85} decay={0} angle={0.95} penumbra={0.65}
      castShadow={i === 0} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.035}
      shadow-camera-near={15} shadow-camera-far={240} />)}
  </>
}

import { useMemo } from 'react'
import type { SlotId, TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { noRaycast } from './band'
import { useConcrete } from './concrete'
import { endCaps } from './extrude'

/** the stands do not touch, so each run of blocks gets a closing wall at both ends */
export function EndWalls() {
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
    <meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors side={2} />
  </mesh>
}

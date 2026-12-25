import { useEffect, useMemo } from 'react'
import { rng } from '../rng'
import { useStore } from '../store'
import { scoreScreen } from './canvasTextures'
import { look } from './layout'
import { useCrest } from './useCrest'

// one clock reading per match, between 00:00 and 90:00; it does not tick
const idleSeed = (Math.random() * 2 ** 32) | 0
export const matchSeconds = (seed: number) => Math.floor(rng(seed)() * 5401)
const clock = (seed: number) => {
  const seconds = matchSeconds(seed)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function useMatchClock() {
  const seed = useStore((s) => s.match?.seed ?? idleSeed)
  return { seed, seconds: matchSeconds(seed) }
}

/** the picture of a video screen of `width` by `height` metres */
export function useScoreScreen(width: number, height: number) {
  const screen = useMemo(() => scoreScreen(look.screen, width, height), [width, height])
  const crest = useCrest()
  const { seed } = useMatchClock()
  useEffect(() => screen.draw(crest, clock(seed)), [screen, crest, seed])
  return screen.tex
}

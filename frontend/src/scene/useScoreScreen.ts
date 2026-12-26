import { useEffect, useMemo } from 'react'
import { match } from '../match'
import { scoreScreen } from './canvasTextures'
import { look } from './layout'
import { preloadPicture, useCrest } from './useCrest'

preloadPicture(match.opponent.logo)

/** a lit screen is brighter than anything round it, so its whites glow a little */
export const SCREEN_GAIN: [number, number, number] = [1.45, 1.45, 1.45]

/** the picture of a video screen of `width` by `height` metres */
export function useScoreScreen(width: number, height: number) {
  const screen = useMemo(() => scoreScreen(look.screen, width, height), [width, height])
  const home = useCrest()
  const away = useCrest(match.opponent.logo)
  useEffect(() => screen.draw(home, away, match), [screen, home, away])
  return screen.tex
}

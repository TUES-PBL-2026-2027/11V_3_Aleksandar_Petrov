import { useEffect, useMemo } from 'react'
import { yardBag } from './ivayloYardKit'
import { useCrest } from './useCrest'
import { buildHouse } from './yantraMainHouse'
import { buildStand } from './yantraMainStand'
import { panelTexture } from './yantraMainTex'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildStand(bag)
  buildHouse(bag)
  return bag
}

/** the stand's front boards, walkway and sides, the house and the teams' canopy */
export function YantraMain() {
  const bag = useMemo(build, [])
  const crest = useCrest()
  const word = useCrest('/assets/textures/yantra-word.webp')
  const motto = useCrest('/assets/textures/yantra-motto.webp')
  const panel = useMemo(() => panelTexture(crest, word, motto), [crest, word, motto])
  useEffect(() => () => panel.dispose(), [panel])
  return <YantraParts bag={bag} panel={panel} />
}

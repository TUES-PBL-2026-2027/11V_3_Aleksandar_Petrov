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
  const panel = useMemo(() => panelTexture(crest), [crest])
  useEffect(() => () => panel.dispose(), [panel])
  return <YantraParts bag={bag} panel={panel} />
}

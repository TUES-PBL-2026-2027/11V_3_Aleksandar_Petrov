import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { meshTexture } from './canvasTextures'
import { yardBag } from './ivayloYardKit'
import { buildHouse } from './lokomotivGoMainHouse'
import { buildRoof } from './lokomotivGoMainRoof'
import { buildStand } from './lokomotivGoMainStand'
import { panelTexture } from './lokomotivGoMainTex'
import { Solid } from './LautaMainSolid'
import { useCrest } from './useCrest'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildStand(bag)
  buildRoof(bag)
  buildHouse(bag)
  return bag
}

/** the roofed stand with its balcony, the street house behind it, the court and the team shelters */
export function LokomotivGoMain() {
  const bag = useMemo(build, [])
  const crest = useCrest()
  const panel = useMemo(() => panelTexture(crest), [crest])
  useEffect(() => () => panel.dispose(), [panel])
  const mesh = useMemo(() => meshTexture([0.25, 0.25]), [])
  useEffect(() => () => mesh.dispose(), [mesh])
  return <>
    <YantraParts bag={bag} panel={panel} />
    <Solid pieces={bag.pieces.plaster}>
      <meshStandardMaterial color="#bd3533" emissive="#bd3533" emissiveIntensity={0.42} roughness={0.9} side={DoubleSide} />
    </Solid>
    <Solid pieces={bag.pieces.mesh}>
      <meshStandardMaterial map={mesh} color="#e6e8e4" emissive="#55585a" transparent alphaTest={0.15} roughness={0.7} side={DoubleSide} />
    </Solid>
    <Solid pieces={bag.pieces.clear}>
      <meshStandardMaterial color="#cfe2e6" transparent opacity={0.18} roughness={0.2} depthWrite={false} side={DoubleSide} />
    </Solid>
  </>
}

import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { buildHouse } from './bonchukMainHouse'
import { buildStand } from './bonchukMainStand'
import { buildStreet } from './bonchukMainStreet'
import { panelTexture } from './bonchukMainTex'
import { meshTexture } from './canvasTextures'
import { yardBag } from './ivayloYardKit'
import { Solid } from './LautaMainSolid'
import { useCrest } from './useCrest'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildStand(bag)
  buildHouse(bag)
  buildStreet(bag)
  return bag
}

/** the old wall and fence, the shelters and tunnel, the white building with its flat roofs and the street side */
export function BonchukMain() {
  const bag = useMemo(build, [])
  const crest = useCrest()
  const panel = useMemo(() => panelTexture(crest), [crest])
  useEffect(() => () => panel.dispose(), [panel])
  const mesh = useMemo(() => meshTexture([0.12, 0.3]), [])
  useEffect(() => () => mesh.dispose(), [mesh])
  return <>
    <YantraParts bag={bag} />
    <Solid pieces={bag.pieces.panel}>
      <meshStandardMaterial map={panel} emissive="#ffffff" emissiveMap={panel} emissiveIntensity={0.4} roughness={0.85} side={DoubleSide} alphaTest={0.5} />
    </Solid>
    <Solid pieces={bag.pieces.mesh}>
      <meshStandardMaterial map={mesh} color="#9aa3a6" emissive="#4a5053" transparent alphaTest={0.15} roughness={0.7} side={DoubleSide} />
    </Solid>
    <Solid pieces={bag.pieces.clear}>
      <meshStandardMaterial color="#cfe2e6" transparent opacity={0.16} roughness={0.2} depthWrite={false} side={DoubleSide} />
    </Solid>
  </>
}

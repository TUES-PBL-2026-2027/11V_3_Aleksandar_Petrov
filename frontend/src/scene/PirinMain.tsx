import { useEffect, useMemo } from 'react'
import { DoubleSide, PlaneGeometry } from 'three'
import { noRaycast } from './band'
import { meshTexture } from './canvasTextures'
import { yardBag } from './ivayloYardKit'
import { buildBack } from './pirinMainBack'
import { buildStand, FENCE_Z, NET } from './pirinMainStand'
import { panelTexture } from './pirinMainTex'
import { useCrest } from './useCrest'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildStand(bag)
  buildBack(bag)
  return bag
}

/** the dark net behind the fence's bars */
function Net() {
  const net = useMemo(() => meshTexture(), [])
  const sheets = useMemo(() => NET.map(([x0, x1]) => {
    const g = new PlaneGeometry(x1 - x0, 1).translate((x0 + x1) / 2, 0.85, FENCE_Z - 0.04)
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i))
    return g
  }), [])
  useEffect(() => () => { net.dispose(); for (const g of sheets) g.dispose() }, [net, sheets])
  return sheets.map((g, i) => <mesh key={i} geometry={g} raycast={noRaycast}>
    <meshBasicMaterial color="#141817" map={net} transparent depthWrite={false} side={DoubleSide} />
  </mesh>)
}

/** the lettered stand: its front, the teams' shelter, the walk, the closed back and ends, the media cabin and flags */
export function PirinMain() {
  const bag = useMemo(build, [])
  const crest = useCrest()
  const panel = useMemo(() => panelTexture(crest), [crest])
  useEffect(() => () => panel.dispose(), [panel])
  return <>
    <YantraParts bag={bag} panel={panel} />
    <Net />
  </>
}

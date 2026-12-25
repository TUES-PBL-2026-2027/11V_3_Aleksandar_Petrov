import { useMemo } from 'react'
import { useCladding } from './architecture'
import { ribTexture } from './canvasTextures'
import { buildGrounds } from './lautaGroundsBuild'
import { Solid } from './LautaMainSolid'
import { crestDisc } from './lautaMainTextures'
import { useCrest } from './useCrest'

export function LautaGrounds() {
  const g = useMemo(buildGrounds, [])
  const rib = useMemo(ribTexture, [])
  const clad = useCladding('paving')
  const crest = useCrest()
  const emblem = useMemo(() => crest && crestDisc(crest), [crest])
  return <>
    <Solid pieces={g.paving} shadows="receive"><meshStandardMaterial color="#a8a498" roughness={0.93} {...clad({ world: true, bay: [40, 40], wear: 0.35, scan: 0.4 })} /></Solid>
    <Solid pieces={g.gravel} shadows="receive"><meshStandardMaterial color="#6f6a5f" roughness={0.95} {...clad({ world: true, bay: [40, 40] })} /></Solid>
    <Solid pieces={g.white} shadows><meshStandardMaterial color="#e3e5e6" roughness={0.6} /></Solid>
    <Solid pieces={g.black} shadows><meshStandardMaterial color="#17191c" roughness={0.6} /></Solid>
    <Solid pieces={g.steel}><meshStandardMaterial color="#6d747c" roughness={0.6} metalness={0.2} /></Solid>
    <Solid pieces={g.fence} shadows><meshStandardMaterial color="#b4bac0" map={rib} roughness={0.65} side={2} /></Solid>
    {emblem && <Solid pieces={g.emblem}><meshStandardMaterial map={emblem} transparent alphaTest={0.5} roughness={0.7} side={2} /></Solid>}
  </>
}

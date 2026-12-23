import { useMemo } from 'react'
import { useCladding } from './architecture'
import { buildBack } from './lautaMainBack'
import { buildBoxes } from './lautaMainBoxes'
import { buildFront } from './lautaMainFront'
import { mainBag, mainKit } from './lautaMainKit'
import { buildShared } from './lautaMainRoof'
import { Solid } from './LautaMainSolid'
import { crestDisc, tunnelSign } from './lautaMainTextures'
import { LautaPartsMesh } from './LautaPartsMesh'
import { useCrest } from './useCrest'

function build() {
  const k = mainKit()
  const main = mainBag(k)
  buildFront(k, main)
  buildBoxes(k, main)
  buildBack(k, main)
  buildShared(k, main)
  return main
}

/** Централна трибуна: parapet, tunnel, boxes, roof and the back, round its seats */
export function LautaMain() {
  const { bag, parts } = useMemo(build, [])
  const clad = useCladding('paving')
  const sign = useMemo(tunnelSign, [])
  const crest = useCrest()
  const emblem = useMemo(() => crest && crestDisc(crest), [crest])
  return <>
    <LautaPartsMesh parts={parts} />
    <Solid pieces={bag.concrete} shadows><meshStandardMaterial color="#979994" roughness={0.92} side={2} {...clad({ world: true, bay: [13.68, 9], wear: 0.45, scan: 0.5 })} /></Solid>
    <Solid pieces={bag.step} shadows><meshStandardMaterial color="#969a9b" roughness={0.93} side={2} {...clad({ world: true, bay: [40, 40], wear: 0.3, scan: 0.5 })} /></Solid>
    <Solid pieces={bag.dark}><meshStandardMaterial color="#141820" roughness={0.9} side={2} /></Solid>
    <Solid pieces={bag.black}><meshStandardMaterial color="#17181c" roughness={0.7} side={2} /></Solid>
    <Solid pieces={bag.door}><meshStandardMaterial color="#4a3324" roughness={0.8} /></Solid>
    <Solid pieces={bag.sign}><meshBasicMaterial map={sign} color="#c9c9c9" side={2} /></Solid>
    {emblem && <Solid pieces={bag.crest}><meshStandardMaterial map={emblem} emissive="#ffffff" emissiveMap={emblem} emissiveIntensity={0.25} alphaTest={0.5} roughness={0.7} side={2} /></Solid>}
  </>
}

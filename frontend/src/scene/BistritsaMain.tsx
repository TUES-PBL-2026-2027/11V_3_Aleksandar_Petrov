import { useEffect, useMemo } from 'react'
import { DoubleSide, RepeatWrapping } from 'three'
import { FLAT, mainBag } from './bistritsaMainKit'
import { buildPitchSide } from './bistritsaMainPitch'
import { buildRoof } from './bistritsaMainRoof'
import { buildStandDetails } from './bistritsaMainStand'
import { dugoutWrapTexture, mainBoardTexture, roofUnderTexture, sageRoofTexture } from './bistritsaMainTex'
import { meshTexture } from './canvasTextures'
import { GROUND_GRAIN, useGrain } from './grain'
import { Solid } from './LautaMainSolid'
import { useCrest } from './useCrest'

function build() {
  const bag = mainBag()
  buildRoof(bag)
  buildStandDetails(bag)
  buildPitchSide(bag)
  return bag.pieces
}

/** Сектор А and its surroundings: roof, frames, rear cabin, walls, VIP/pit rails, fence, dugouts & corner house */
export function BistritsaMain() {
  const grain = useGrain()
  const pieces = useMemo(build, [])
  const crest = useCrest()

  const tex = useMemo(() => {
    const fence = meshTexture([0.1, 0.14])
    fence.wrapS = fence.wrapT = RepeatWrapping
    fence.repeat.set(540, 12)
    return {
      roofTop: sageRoofTexture(),
      roofUnder: roofUnderTexture(),
      board: mainBoardTexture(crest),
      shelterTop: dugoutWrapTexture(crest, 'team'),
      boothTop: dugoutWrapTexture(crest, 'booth'),
      fence,
    }
  }, [crest])

  useEffect(() => () => {
    Object.values(tex).forEach((t) => t.dispose())
  }, [tex])

  return <>
    {FLAT.map(([name, color, glow, rough = 0.85]) => (
      <Solid key={name} pieces={pieces[name]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={rough} {...grain(GROUND_GRAIN[name] ?? 'plaster')} side={DoubleSide} />
      </Solid>
    ))}
    <Solid pieces={pieces.roofTop}>
      <meshStandardMaterial map={tex.roofTop} emissive="#9cb896" emissiveMap={tex.roofTop} emissiveIntensity={0.2} roughness={0.72} metalness={0.12} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.roofUnder}>
      <meshStandardMaterial map={tex.roofUnder} emissive="#cfd6cc" emissiveMap={tex.roofUnder} emissiveIntensity={0.34} roughness={0.86} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.board}>
      <meshStandardMaterial map={tex.board} emissive="#b81e2c" emissiveMap={tex.board} emissiveIntensity={0.26} roughness={0.78} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.shelterTop}>
      <meshStandardMaterial map={tex.shelterTop} emissive="#96202a" emissiveMap={tex.shelterTop} emissiveIntensity={0.34} roughness={0.75} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.boothTop}>
      <meshStandardMaterial map={tex.boothTop} emissive="#96202a" emissiveMap={tex.boothTop} emissiveIntensity={0.34} roughness={0.75} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.glass}>
      <meshStandardMaterial color="#18242e" transparent opacity={0.2} depthWrite={false} roughness={0.2} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.greenGlass}>
      <meshStandardMaterial color="#235c3e" transparent opacity={0.24} depthWrite={false} roughness={0.25} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.fence}>
      <meshStandardMaterial map={tex.fence} color="#1f3e2d" emissive="#1c3a29" emissiveIntensity={0.14} transparent alphaTest={0.05} opacity={0.75} depthWrite={false} roughness={0.8} side={DoubleSide} />
    </Solid>
  </>
}

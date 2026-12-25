import { useEffect, useMemo } from 'react'
import { type BufferGeometry, DoubleSide } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { noRaycast } from './band'
import { buildCurveStand } from './bistritsaFarCurve'
import { buildEneSide, ENE_SCREEN } from './bistritsaFarEne'
import { FLAT_MATS, MESH_MATS, farBag } from './bistritsaFarKit'
import { buildNnwEnd } from './bistritsaFarNnw'
import { buildMastHeads, buildSseEnd } from './bistritsaFarSse'
import {
  boothFrontTexture,
  clubBannerTexture,
  crestPanelTexture,
  hallPitchTexture,
  hallStripeTexture,
} from './bistritsaFarTex'
import { meshTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { GROUND_GRAIN, useGrain } from './grain'
import { Solid } from './LautaMainSolid'
import { useCrest } from './useCrest'
import { useScoreScreen } from './useScoreScreen'

const VIDEO_GAIN = 1.12

function mergeOrNull(list: BufferGeometry[]) {
  if (!list.length) return null
  return mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)))
}

function build() {
  const bag = farBag()
  const crestPanels: BufferGeometry[] = []
  const boothCards: BufferGeometry[] = []
  const screenCards: BufferGeometry[] = []
  const hallPitchCards: BufferGeometry[] = []
  const hallStripeCards: BufferGeometry[] = []

  buildCurveStand(bag)
  buildNnwEnd(bag, crestPanels)
  buildEneSide(bag, boothCards, screenCards)
  buildSseEnd(bag, hallPitchCards, hallStripeCards)
  buildMastHeads(bag)

  return {
    pieces: bag.pieces,
    banners: mergeOrNull(bag.banners),
    crestPanels: mergeOrNull(crestPanels),
    boothCards: mergeOrNull(boothCards),
    screenCards: mergeOrNull(screenCards),
    hallPitchCards: mergeOrNull(hallPitchCards),
    hallStripeCards: mergeOrNull(hallStripeCards),
  }
}

/** everything except Сектор А: curved stand, nnw structure, ene side + booth + video screen, sse hall + tunnel, mast heads */
export function BistritsaFar() {
  const grain = useGrain()
  const g = useMemo(build, [])
  const crest = useCrest()
  const scoreMap = useScoreScreen(...ENE_SCREEN)
  const concrete = useConcrete()

  const meshMap = useMemo(() => meshTexture([0.22, 0.22]), [])
  const bannerMap = useMemo(() => clubBannerTexture(crest), [crest])
  const crestMap = useMemo(() => crestPanelTexture(crest), [crest])
  const boothMap = useMemo(() => boothFrontTexture(crest), [crest])
  const hallPitchMap = useMemo(() => hallPitchTexture(crest), [crest])
  const hallStripeMap = useMemo(() => hallStripeTexture(), [])

  useEffect(() => () => {
    meshMap.dispose()
    hallStripeMap.dispose()
    g.banners?.dispose()
    g.crestPanels?.dispose()
    g.boothCards?.dispose()
    g.screenCards?.dispose()
    g.hallPitchCards?.dispose()
    g.hallStripeCards?.dispose()
  }, [meshMap, hallStripeMap, g])

  useEffect(() => () => { bannerMap.dispose() }, [bannerMap])
  useEffect(() => () => { crestMap.dispose() }, [crestMap])
  useEffect(() => () => { boothMap.dispose() }, [boothMap])
  useEffect(() => () => { hallPitchMap.dispose() }, [hallPitchMap])

  return <>
    {FLAT_MATS.map(([name, color, glow, rough = 0.85]) => g.pieces[name].length > 0 && (
      <Solid key={name} pieces={g.pieces[name]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={rough} {...grain(GROUND_GRAIN[name] ?? 'plaster')} side={DoubleSide} />
      </Solid>
    ))}
    {g.pieces.concrete.length > 0 && (
      <Solid pieces={g.pieces.concrete}>
        <meshLambertMaterial {...concrete.maps} color="#d4d2cc" side={DoubleSide} />
      </Solid>
    )}
    {g.pieces.tunnelArch.length > 0 && (
      <Solid pieces={g.pieces.tunnelArch}>
        <meshStandardMaterial color="#2ea868" emissive="#207a4c" emissiveIntensity={0.55} roughness={0.4} transparent opacity={0.78} side={DoubleSide} />
      </Solid>
    )}
    {g.pieces.beacon.length > 0 && (
      <Solid pieces={g.pieces.beacon}>
        <meshBasicMaterial color={[2.2, 0.25, 0.15]} fog={false} />
      </Solid>
    )}
    {MESH_MATS.map(([name, color, glow]) => g.pieces[name].length > 0 && (
      <Solid key={name} pieces={g.pieces[name]}>
        <meshStandardMaterial map={meshMap} color={color} emissive={color} emissiveIntensity={glow} transparent opacity={0.32} depthWrite={false} roughness={0.78} side={DoubleSide} />
      </Solid>
    ))}
    {g.banners && (
      <mesh geometry={g.banners} raycast={noRaycast}>
        <meshStandardMaterial map={bannerMap} emissive="#ffffff" emissiveMap={bannerMap} emissiveIntensity={0.14} roughness={0.82} side={DoubleSide} />
      </mesh>
    )}
    {g.crestPanels && (
      <mesh geometry={g.crestPanels} raycast={noRaycast}>
        <meshStandardMaterial map={crestMap} emissive="#ffffff" emissiveMap={crestMap} emissiveIntensity={0.18} roughness={0.82} side={DoubleSide} />
      </mesh>
    )}
    {g.boothCards && (
      <mesh geometry={g.boothCards} raycast={noRaycast}>
        <meshStandardMaterial map={boothMap} emissive="#ffffff" emissiveMap={boothMap} emissiveIntensity={0.18} roughness={0.78} side={DoubleSide} />
      </mesh>
    )}
    {g.hallPitchCards && (
      <mesh geometry={g.hallPitchCards} raycast={noRaycast}>
        <meshStandardMaterial map={hallPitchMap} emissive="#ffffff" emissiveMap={hallPitchMap} emissiveIntensity={0.15} roughness={0.82} side={DoubleSide} />
      </mesh>
    )}
    {g.hallStripeCards && (
      <mesh geometry={g.hallStripeCards} raycast={noRaycast}>
        <meshStandardMaterial map={hallStripeMap} emissive="#ffffff" emissiveMap={hallStripeMap} emissiveIntensity={0.12} roughness={0.86} side={DoubleSide} />
      </mesh>
    )}
    {g.screenCards && (
      <mesh geometry={g.screenCards} raycast={noRaycast}>
        <meshBasicMaterial map={scoreMap} color={[VIDEO_GAIN, VIDEO_GAIN, VIDEO_GAIN]} fog={false} side={DoubleSide} />
      </mesh>
    )}
  </>
}

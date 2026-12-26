import { useEffect, useMemo } from 'react'
import { BoxGeometry, DoubleSide, Matrix4, Object3D, PlaneGeometry } from 'three'
import { stadium } from '../store'
import { useGrain } from './grain'
import { MIRROR } from './evening'
import { noRaycast } from './band'
import { buildRampAndCabin } from './ardaMainCabin'
import { buildFacadeAndPark } from './ardaMainFacade'
import { C, type MainPiles, Pile } from './ardaMainKit'
import { buildRoof } from './ardaMainRoof'
import { buildSides } from './ardaMainSides'
import { buildStand } from './ardaMainStand'
import {
  canopySignTex,
  facadeCrestPanelTex,
  facadeVideoTex,
  pfcArdaFasciaTex,
  roofLettersTex,
  seatCrestTex,
  tunnelRoofTex,
} from './ardaMainTex'
import { Members } from './Members'
import { useCrest } from './useCrest'

type PileName = keyof MainPiles

const CREST_QUAD = new PlaneGeometry(0.36, 0.36)
/** padded dark blue cover standing behind each VIP seat, so the seat itself still shows its state */
const VIP_COVER = new BoxGeometry(0.5, 1.14, 0.12).translate(0, -0.33, -0.07)

function build() {
  const names: PileName[] = [
    'wall', 'solid', 'facadeYellow', 'asphalt', 'glass', 'warm',
    'roofFascia', 'tunnelSign', 'canopySign', 'roofLetters', 'videoWall', 'crestPanels',
  ]
  const piles = Object.fromEntries(names.map((n) => [n, new Pile()])) as unknown as MainPiles
  buildRoof(piles)
  buildStand(piles)
  buildSides(piles)
  buildRampAndCabin(piles)
  buildFacadeAndPark(piles)

  // one padded cover with the crest on its headrest per VIP seat
  const vipCrests: Matrix4[] = []
  const o = new Object3D()
  for (const block of stadium.blocks) {
    if (!block.id.startsWith('VIP-')) continue
    for (const s of block.seats) {
      o.position.set(s.x, s.y + 0.96, s.z - 0.24)
      o.rotation.set(0, s.rotY, 0)
      o.updateMatrix()
      vipCrests.push(o.matrix.clone())
    }
  }
  const geom = Object.fromEntries(names.map((n) => [n, piles[n].build()])) as Record<PileName, ReturnType<Pile['build']>>
  return { ...geom, vipCrests }
}

/** part 1 of „Арена Арда“: ribbed main roof, tunnel, VIP boxes & lodge, side stairs & landings, ramp, commentators' cabin, yellow facade & car park */
export function ArdaMain() {
  const grain = useGrain()
  const g = useMemo(build, [])
  const crest = useCrest()

  const [fasciaTex, tunnelTex, canopyTex, lettersTex] = useMemo(
    () => [pfcArdaFasciaTex(), tunnelRoofTex(), canopySignTex(), roofLettersTex()],
    [],
  )
  const [videoTex, panelTex, vipTex] = useMemo(
    () => [facadeVideoTex(crest), facadeCrestPanelTex(crest), seatCrestTex(crest)],
    [crest],
  )

  useEffect(() => () => {
    fasciaTex.dispose()
    tunnelTex.dispose()
    canopyTex.dispose()
    lettersTex.map.dispose()
    lettersTex.emissiveMap.dispose()
  }, [fasciaTex, tunnelTex, canopyTex, lettersTex])

  useEffect(() => () => {
    videoTex.map.dispose()
    videoTex.emissiveMap.dispose()
    panelTex.dispose()
    vipTex.dispose()
  }, [videoTex, panelTex, vipTex])

  return <group>
    <mesh geometry={g.wall} raycast={noRaycast} receiveShadow>
      <meshStandardMaterial vertexColors emissive="#33343a" roughness={0.85} {...grain('plaster')} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.solid} raycast={noRaycast}>
      <meshStandardMaterial vertexColors emissive="#2a2e35" roughness={0.85} {...grain('plaster')} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.facadeYellow} raycast={noRaycast}>
      <meshStandardMaterial vertexColors emissive="#d2b612" roughness={0.85} {...grain('plaster')} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.asphalt} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial vertexColors emissive="#1c2026" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
    </mesh>
    <mesh geometry={g.glass} raycast={noRaycast}>
      <meshStandardMaterial color="#0e1722" emissive="#060c14" roughness={0.22} metalness={0.14} transparent opacity={0.64} {...MIRROR} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.warm} raycast={noRaycast}>
      <meshBasicMaterial vertexColors side={DoubleSide} />
    </mesh>
    <mesh geometry={g.roofFascia} raycast={noRaycast}>
      <meshStandardMaterial map={fasciaTex} roughness={0.72} metalness={0.25} emissive="#ffffff" emissiveMap={fasciaTex} emissiveIntensity={0.26} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.tunnelSign} raycast={noRaycast}>
      <meshLambertMaterial map={tunnelTex} emissive="#ffffff" emissiveMap={tunnelTex} emissiveIntensity={0.08} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.canopySign} raycast={noRaycast}>
      <meshLambertMaterial map={canopyTex} emissive="#ffffff" emissiveMap={canopyTex} emissiveIntensity={0.42} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.roofLetters} raycast={noRaycast}>
      <meshLambertMaterial map={lettersTex.map} emissive="#ffffff" emissiveMap={lettersTex.emissiveMap} emissiveIntensity={0.85} transparent alphaTest={0.2} />
    </mesh>
    <mesh geometry={g.videoWall} raycast={noRaycast}>
      <meshLambertMaterial map={videoTex.map} emissive="#ffffff" emissiveMap={videoTex.emissiveMap} emissiveIntensity={1.05} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.crestPanels} raycast={noRaycast}>
      <meshLambertMaterial map={panelTex} emissive="#ffffff" emissiveMap={panelTex} emissiveIntensity={0.22} side={DoubleSide} />
    </mesh>
    <Members matrices={g.vipCrests} geometry={VIP_COVER}>
      <meshStandardMaterial color={C.navy} roughness={0.72} metalness={0.25} emissive="#0c1a4c" />
    </Members>
    <Members matrices={g.vipCrests} geometry={CREST_QUAD}>
      <meshLambertMaterial map={vipTex} transparent alphaTest={0.25} emissive="#ffffff" emissiveMap={vipTex} emissiveIntensity={0.18} />
    </Members>
  </group>
}

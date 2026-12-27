import { useEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { DoubleSide, SRGBColorSpace } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SLAVIA_MAST_HEIGHT, SLAVIA_MASTS } from '../demo/aleksandarShalamanov'
import { preloadTextures } from './assets'
import { noRaycast } from './band'
import { meshTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { useGrain } from './grain'
import { BENCH_SIDE } from './layout'
import { Members } from './Members'
import { PoleMasts, type PoleHead, type PoleMast } from './PoleMasts'
import { buildCurveBenches } from './slaviaBowlBenches'
import { matrixBag } from './slaviaBowlKit'
import { createClockTextures, createDigitMatrixTextures, createTeamStripTextures } from './slaviaBowlScoreboard'
import { buildOpenStandAndPitchside } from './slaviaBowlStand'
import { buildEndPassagesAndTower } from './slaviaBowlTower'
import { match } from '../match'

// 24 floodlights per mast arranged in a wide 6x4 rectangular bank (euro-11)
const MAST_HEAD: PoleHead = { cols: 6, rows: 4, dx: 0.68, dy: 0.62, tilt: 0.42 }
const MASTS: PoleMast[] = SLAVIA_MASTS.map(([x, z]) => ({ x, z, foot: 0 }))
const GATE_ART_LEFT = '/assets/textures/slavia-gate-left.webp'
const GATE_ART_RIGHT = '/assets/textures/slavia-gate-right.webp'
preloadTextures(GATE_ART_LEFT)
preloadTextures(GATE_ART_RIGHT)

function build() {
  const bag = matrixBag()
  const tower = buildEndPassagesAndTower(bag)
  const stand = buildOpenStandAndPitchside(bag)
  buildCurveBenches(bag)
  const wings = mergeGeometries(tower.wingGeoms)
  for (const g of tower.wingGeoms) g.dispose()
  return { bag, tower, wings, stand }
}

/** open bowl embankment, curved bench plates, axial passages, retro scoreboard tower and four 24-light masts */
export function SlaviaBowl() {
  const { bag, tower, wings, stand } = useMemo(build, [])
  const concrete = useConcrete()
  const grain = useGrain()
  const mesh = useMemo(meshTexture, [])
  const [artLeft, artRight] = useTexture([GATE_ART_LEFT, GATE_ART_RIGHT], (list) => {
    for (const t of list) {
      t.colorSpace = SRGBColorSpace
      t.anisotropy = 8
    }
  })

  const clockTex = useMemo(() => createClockTextures(match.seconds), [])
  const stripTex = useMemo(createTeamStripTextures, [])
  const homeTex = useMemo(() => createDigitMatrixTextures(match.score[0]), [])
  const awayTex = useMemo(() => createDigitMatrixTextures(match.score[1]), [])

  useEffect(() => () => {
    clockTex.map.dispose()
    clockTex.emissiveMap.dispose()
  }, [clockTex])

  useEffect(() => () => {
    homeTex.map.dispose()
    homeTex.emissiveMap.dispose()
  }, [homeTex])

  useEffect(() => () => {
    awayTex.map.dispose()
    awayTex.emissiveMap.dispose()
  }, [awayTex])

  useEffect(() => () => {
    stripTex.map.dispose()
    stripTex.emissiveMap.dispose()
    tower.clockGeo.dispose()
    tower.stripGeo.dispose()
    tower.homeScoreGeo.dispose()
    tower.awayScoreGeo.dispose()
    tower.artLeftGeo.dispose()
    tower.artRightGeo.dispose()
    wings?.dispose()
    stand.concreteGeo?.dispose()
    stand.whiteWallGeo?.dispose()
    stand.embankment.dispose()
    stand.fence.mesh.dispose()
  }, [stripTex, tower, wings, stand])

  return (
    <group>
      <PoleMasts masts={MASTS} height={SLAVIA_MAST_HEIGHT} head={MAST_HEAD} />

      {wings && (
        <mesh geometry={wings} raycast={noRaycast} castShadow receiveShadow>
          <meshStandardMaterial color="#dad7d0" roughness={0.9} {...grain('plaster')} side={DoubleSide} />
        </mesh>
      )}
      {stand.concreteGeo && (
        <mesh geometry={stand.concreteGeo} raycast={noRaycast} receiveShadow>
          <meshLambertMaterial {...concrete.maps} color="#8c8a85" side={DoubleSide} />
        </mesh>
      )}
      {stand.whiteWallGeo && (
        <mesh geometry={stand.whiteWallGeo} raycast={noRaycast} receiveShadow>
          <meshStandardMaterial color="#e6e1d2" emissive="#e6e1d2" emissiveIntensity={0.22} roughness={0.9} {...grain('plaster')} side={DoubleSide} />
        </mesh>
      )}
      <mesh geometry={stand.fence.mesh} raycast={noRaycast}>
        <meshStandardMaterial map={mesh} color="#4f8a62" emissive="#1d3a28" transparent opacity={0.6} depthWrite={false} side={DoubleSide} />
      </mesh>
      <Members matrices={stand.fence.green}>
        <meshStandardMaterial color="#35684a" emissive="#35684a" emissiveIntensity={0.25} roughness={0.7} />
      </Members>
      <Members matrices={stand.fence.panels}>
        <meshStandardMaterial color="#17191b" roughness={0.8} />
      </Members>
      <Members matrices={stand.nosings}>
        <meshStandardMaterial color="#c9a63f" emissive="#c9a63f" emissiveIntensity={0.3} roughness={0.8} />
      </Members>
      <mesh geometry={stand.embankment} raycast={noRaycast} receiveShadow>
        <meshStandardMaterial color="#4f6435" emissive="#ffffff" emissiveIntensity={0.14} roughness={0.92} {...grain('wild', true)} side={DoubleSide} />
      </mesh>
      <mesh geometry={tower.clockGeo} raycast={noRaycast}>
        <meshStandardMaterial map={clockTex.map} emissive="#ffffff" emissiveMap={clockTex.emissiveMap} emissiveIntensity={0.42} roughness={0.82} />
      </mesh>
      <mesh geometry={tower.stripGeo} raycast={noRaycast}>
        <meshStandardMaterial map={stripTex.map} emissive="#ffffff" emissiveMap={stripTex.emissiveMap} emissiveIntensity={0.35} roughness={0.86} />
      </mesh>
      <mesh geometry={tower.homeScoreGeo} raycast={noRaycast}>
        <meshStandardMaterial map={homeTex.map} emissive="#ffffff" emissiveMap={homeTex.emissiveMap} emissiveIntensity={1.35} roughness={0.74} />
      </mesh>
      <mesh geometry={tower.awayScoreGeo} raycast={noRaycast}>
        <meshStandardMaterial map={awayTex.map} emissive="#ffffff" emissiveMap={awayTex.emissiveMap} emissiveIntensity={1.35} roughness={0.74} />
      </mesh>
      <mesh geometry={tower.artLeftGeo} raycast={noRaycast}>
        <meshStandardMaterial map={artLeft} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} roughness={0.95} />
      </mesh>
      <mesh geometry={tower.artRightGeo} raycast={noRaycast}>
        <meshStandardMaterial map={artRight} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} roughness={0.95} />
      </mesh>
      <Members matrices={tower.drive} receiveShadow>
        <meshStandardMaterial color="#464543" roughness={0.95} />
      </Members>

      {bag.white.length > 0 && (
        <Members matrices={bag.white} castShadow receiveShadow>
          <meshStandardMaterial color="#e8e6e0" roughness={0.86} {...grain('plaster')} />
        </Members>
      )}
      {bag.concrete.length > 0 && (
        <Members matrices={bag.concrete} receiveShadow>
          <meshLambertMaterial {...concrete.maps} color="#96948f" />
        </Members>
      )}
      {bag.darkSteel.length > 0 && (
        <Members matrices={bag.darkSteel}>
          <meshStandardMaterial color="#25272a" roughness={0.62} metalness={0.35} />
        </Members>
      )}
      {bag.rust.length > 0 && (
        <Members matrices={bag.rust}>
          <meshStandardMaterial color="#4f3528" roughness={0.85} metalness={0.2} />
        </Members>
      )}
      {bag.plate.length > 0 && (
        <Members matrices={bag.plate}>
          <meshStandardMaterial color="#b9b7b2" roughness={0.9} />
        </Members>
      )}

      {BENCH_SIDE && stand.dugoutSkirts.length > 0 && (
        <group position={[BENCH_SIDE.p.x, 0, BENCH_SIDE.p.z]} rotation-y={BENCH_SIDE.rot}>
          <Members matrices={stand.dugoutSkirts}>
            <meshStandardMaterial color={stand.dugoutTrimColor} roughness={0.72} />
          </Members>
        </group>
      )}
    </group>
  )
}

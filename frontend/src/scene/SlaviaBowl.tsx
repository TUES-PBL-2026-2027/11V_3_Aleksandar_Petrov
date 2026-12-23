import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SLAVIA_MAST_HEIGHT, SLAVIA_MASTS } from '../demo/aleksandarShalamanov'
import { noRaycast } from './band'
import { useConcrete } from './concrete'
import { BENCH_SIDE } from './layout'
import { Members } from './Members'
import { PoleMasts, type PoleHead, type PoleMast } from './PoleMasts'
import { buildCurveBenches } from './slaviaBowlBenches'
import { matrixBag } from './slaviaBowlKit'
import { createClockTextures, createDigitMatrixTextures, createTeamStripTextures, scoreFromSeed } from './slaviaBowlScoreboard'
import { buildOpenStandAndPitchside } from './slaviaBowlStand'
import { buildEndPassagesAndTower } from './slaviaBowlTower'
import { useMatchClock } from './useScoreScreen'

// 24 floodlights per mast arranged in a wide 6x4 rectangular bank (euro-11)
const MAST_HEAD: PoleHead = { cols: 6, rows: 4, dx: 0.68, dy: 0.62, tilt: 0.42 }
const MASTS: PoleMast[] = SLAVIA_MASTS.map(([x, z]) => ({ x, z, foot: 0 }))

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
  const { seed, seconds } = useMatchClock()
  const [homeGoals, awayGoals] = scoreFromSeed(seed)

  const clockTex = useMemo(() => createClockTextures(seconds), [seconds])
  const stripTex = useMemo(createTeamStripTextures, [])
  const homeTex = useMemo(() => createDigitMatrixTextures(homeGoals), [homeGoals])
  const awayTex = useMemo(() => createDigitMatrixTextures(awayGoals), [awayGoals])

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
    wings?.dispose()
    stand.concreteGeo?.dispose()
    stand.whiteWallGeo?.dispose()
    stand.embankment.dispose()
  }, [stripTex, tower, wings, stand])

  return (
    <group>
      <PoleMasts masts={MASTS} height={SLAVIA_MAST_HEIGHT} head={MAST_HEAD} />

      {wings && (
        <mesh geometry={wings} raycast={noRaycast} castShadow receiveShadow>
          <meshStandardMaterial color="#dad7d0" roughness={0.9} side={DoubleSide} />
        </mesh>
      )}
      {stand.concreteGeo && (
        <mesh geometry={stand.concreteGeo} raycast={noRaycast} receiveShadow>
          <meshLambertMaterial {...concrete.maps} color="#8c8a85" side={DoubleSide} />
        </mesh>
      )}
      {stand.whiteWallGeo && (
        <mesh geometry={stand.whiteWallGeo} raycast={noRaycast} receiveShadow>
          <meshStandardMaterial {...concrete.maps} color="#ece9e2" roughness={0.9} side={DoubleSide} />
        </mesh>
      )}
      <mesh geometry={stand.embankment} raycast={noRaycast} receiveShadow>
        <meshStandardMaterial color="#46503d" emissive="#46503d" emissiveIntensity={0.15} roughness={0.92} side={DoubleSide} />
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

      {bag.white.length > 0 && (
        <Members matrices={bag.white} castShadow receiveShadow>
          <meshStandardMaterial color="#e8e6e0" roughness={0.86} />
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
          <meshStandardMaterial color="#85817b" roughness={0.88} metalness={0.18} />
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

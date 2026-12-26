import { useEffect, useMemo } from 'react'
import { CylinderGeometry, DoubleSide } from 'three'
import { useGrain } from './grain'
import { MIRROR } from './evening'
import { noRaycast } from './band'
import { deckTopTexture, meshTexture, ribTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { type MainPiles, Pile } from './dunavMainKit'
import { buildMastsAndBoard } from './dunavMainMasts'
import { buildAxisOpenings } from './dunavMainOpenings'
import { buildRoofAndWest } from './dunavMainRoof'
import { bannerTexture, scoreboardTextures } from './dunavMainTex'
import { buildEastTunnel } from './dunavMainTunnel'
import { LampBank } from './Floodlights'
import { Members } from './Members'
import { useCrest } from './useCrest'
import { match } from '../match'

type PileName = keyof MainPiles

// round tapering galvanised pole, one unit high from its foot
const POLE = new CylinderGeometry(0.28, 0.56, 1, 16).translate(0, 0.5, 0)

function build() {
  const names: PileName[] = ['wall', 'solid', 'sheetTop', 'sheetUnder', 'glass', 'warm', 'cage', 'banner', 'board']
  const piles: MainPiles = {
    wall: new Pile(), solid: new Pile(), sheetTop: new Pile(), sheetUnder: new Pile(),
    glass: new Pile(), warm: new Pile(), cage: new Pile(), banner: new Pile(), board: new Pile(),
  }
  buildRoofAndWest(piles)
  buildEastTunnel(piles)
  buildAxisOpenings(piles)
  const masts = buildMastsAndBoard(piles)
  const geom = Object.fromEntries(names.map((n) => [n, piles[n].build()])) as Record<PileName, ReturnType<Pile['build']>>
  return { ...geom, ...masts }
}

/** part 1 of „Дунав“: west roof & press building, S-1 front wall & side stairs, east tunnel & building, scoreboard, 4 masts, axis openings */
export function DunavMain() {
  const grain = useGrain()
  const g = useMemo(build, [])
  const concrete = useConcrete()
  const [topSheet, underSheet, wireMesh, bannerTex] = useMemo(
    () => [deckTopTexture(), ribTexture(), meshTexture(), bannerTexture()],
    [],
  )
  const crest = useCrest()
  const boardTex = useMemo(() => scoreboardTextures(crest, match), [crest])

  useEffect(() => () => {
    topSheet.dispose()
    underSheet.dispose()
    wireMesh.dispose()
    bannerTex.dispose()
  }, [topSheet, underSheet, wireMesh, bannerTex])

  useEffect(() => () => {
    boardTex.map.dispose()
    boardTex.emissiveMap.dispose()
  }, [boardTex])

  return <group>
    <mesh geometry={g.wall} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors emissive="#34312c" side={DoubleSide} />
    </mesh>
    <mesh geometry={g.solid} raycast={noRaycast}>
      <meshStandardMaterial vertexColors emissive="#1c1f24" roughness={0.85} {...grain('plaster')} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.sheetTop} raycast={noRaycast}>
      <meshStandardMaterial map={topSheet} roughness={0.72} metalness={0.25} color="#dfe4e8" emissive="#22252a" side={DoubleSide} />
    </mesh>
    <mesh geometry={g.sheetUnder} raycast={noRaycast}>
      <meshStandardMaterial map={underSheet} roughness={0.72} metalness={0.25} color="#343b45" emissive="#101318" side={DoubleSide} />
    </mesh>
    <mesh geometry={g.glass} raycast={noRaycast}>
      <meshStandardMaterial color="#121c28" emissive="#070c14" roughness={0.22} metalness={0.25} transparent opacity={0.72} {...MIRROR} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.warm} raycast={noRaycast}>
      <meshBasicMaterial vertexColors side={DoubleSide} />
    </mesh>
    <mesh geometry={g.cage} raycast={noRaycast}>
      <meshLambertMaterial color="#5884be" emissive="#18325c" alphaMap={wireMesh} alphaTest={0.25} transparent side={DoubleSide} />
    </mesh>
    <mesh geometry={g.banner} raycast={noRaycast}>
      <meshLambertMaterial map={bannerTex} emissive="#ffffff" emissiveMap={bannerTex} emissiveIntensity={0.22} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.board} raycast={noRaycast}>
      <meshLambertMaterial map={boardTex.map} emissive="#ffffff" emissiveMap={boardTex.emissiveMap} emissiveIntensity={1.25} side={DoubleSide} />
    </mesh>
    <Members matrices={g.poles} geometry={POLE} castShadow>
      <meshStandardMaterial color="#b2b9bf" emissive="#22272e" roughness={0.58} metalness={0.28} />
    </Members>
    <Members matrices={g.mastSteel}>
      <meshStandardMaterial color="#919aa2" emissive="#1b2026" roughness={0.68} />
    </Members>
    <Members matrices={g.housings}>
      <meshStandardMaterial color="#58606a" roughness={0.7} />
    </Members>
    <LampBank matrices={g.lamps} mast />
  </group>
}

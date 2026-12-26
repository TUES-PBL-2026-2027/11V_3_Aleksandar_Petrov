import { useEffect, useMemo } from 'react'
import { BackSide, DoubleSide, FrontSide } from 'three'
import { meshTexture, ribTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { GROUND_GRAIN, useGrain } from './grain'
import { Solid } from './LautaMainSolid'
import { buildBuilding } from './spartakMainBuilding'
import { GRASS, mainBag, type Name } from './spartakMainKit'
import { buildOutside, WALL_LENGTH } from './spartakMainOutside'
import { buildRoof } from './spartakMainRoof'
import { buildSokol } from './spartakMainSokol'
import { spartakMaps } from './spartakMainTextures'
import { buildTowers } from './spartakMainTowers'
import { buildVip } from './spartakMainVip'
import { preloadPicture, useCrest } from './useCrest'

preloadPicture('/assets/logos/spartak-tunnel.webp')

// flat colours; the glow stands in for the bounce light of a night match
const FLAT: [Name, string, number][] = [
  ['stucco', '#d4d6d2', 0.16], ['frame', '#e8ecf2', 0.2], ['pale', '#8db6d8', 0.14], ['teal', '#086994', 0.3], ['dark', '#3a3d42', 0.1],
  ['window', '#1a212b', 0.1], ['beam', '#8b9096', 0.22], ['blue', '#2459a8', 0.38], ['rust', '#b89c7c', 0.2], ['yellow', '#d8b818', 0.18],
  ['black', '#17191c', 0.05], ['stone', '#9a9488', 0.12], ['paving', '#9c9a94', 0.1], ['asphalt', '#5d6167', 0.09], ['grass', ...GRASS],
  ['inside', '#4c4842', 0.16], ['lamp', '#fff3d8', 1],
]
const GLASS: [Name, string, number][] = [['glass', '#3d6280', 0.2], ['blueGlass', '#59a9d8', 0.3]]

function build() {
  const bag = mainBag()
  buildBuilding(bag)
  buildRoof(bag)
  buildVip(bag)
  buildTowers(bag)
  buildSokol(bag)
  buildOutside(bag)
  return bag.pieces
}

/** Сектор А's building and officials' terrace, the camera towers, Трибуна „Соколъ“ and the outside of both */
export function SpartakMain() {
  const grain = useGrain()
  const pieces = useMemo(build, [])
  const crest = useCrest()
  const emblem = useCrest('/assets/logos/spartak-tunnel.webp')
  const maps = useMemo(() => ({ ...spartakMaps(crest, emblem, WALL_LENGTH), rib: ribTexture(), wire: meshTexture() }), [crest, emblem])
  useEffect(() => () => Object.values(maps).forEach((map) => map.dispose()), [maps])
  const concrete = useConcrete()
  const some = (name: Name) => pieces[name].length > 0
  return <>
    {FLAT.filter(([name]) => some(name)).map(([name, color, glow]) => <Solid key={name} pieces={pieces[name]}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.85} {...grain(GROUND_GRAIN[name] ?? 'plaster')} side={DoubleSide} />
    </Solid>)}
    {GLASS.filter(([name]) => some(name)).map(([name, color, opacity]) => <Solid key={name} pieces={pieces[name]}>
      <meshStandardMaterial color={color} roughness={0.6} transparent opacity={opacity} depthWrite={false} side={DoubleSide} />
    </Solid>)}
    {some('steps') && <Solid pieces={pieces.steps}>
      <meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors side={DoubleSide} />
    </Solid>}
    {some('mesh') && <Solid pieces={pieces.mesh}>
      <meshStandardMaterial map={maps.wire} color="#c9d4e2" emissive="#2a3038" roughness={0.8} transparent depthWrite={false} side={DoubleSide} />
    </Solid>}
    <Solid pieces={pieces.roofTop}><meshStandardMaterial map={maps.rib} color="#c6ccd8" emissive="#b9bfcd" emissiveMap={maps.rib} emissiveIntensity={0.18} roughness={0.65} side={FrontSide} /></Solid>
    <Solid pieces={pieces.roofUnder}><meshStandardMaterial map={maps.rib} color="#6c7277" emissive="#52575b" emissiveMap={maps.rib} emissiveIntensity={0.25} roughness={0.9} side={BackSide} /></Solid>
    {(['fascia', 'tunnel', 'crest', 'rearSigns', 'low', 'highIn', 'highOut'] as const).filter(some).map((name) => {
      const map = name === 'highIn' || name === 'highOut' ? maps.high : maps[name]
      // a fresh material once the crest has loaded and the pictures are repainted
      return <Solid key={name + !!crest + !!emblem} pieces={pieces[name]}>
        <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.2} roughness={0.8} alphaTest={name === 'crest' ? 0.4 : 0} />
      </Solid>
    })}
  </>
}

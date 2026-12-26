import { useMemo } from 'react'
import { BackSide, FrontSide } from 'three'
import { paint } from './canvasTextures'
import { useConcrete } from './concrete'
import { LampBank } from './Floodlights'
import { GROUND_GRAIN, useGrain } from './grain'
import { Solid } from './LautaMainSolid'
import { buildBack } from './tichaMainBack'
import { buildEnds } from './tichaMainEnds'
import { GRASS, mainBag, type Name } from './tichaMainKit'
import { buildLeft } from './tichaMainLeft'
import { buildRoof, roofTexture } from './tichaMainRoof'
import { buildYard } from './tichaMainYard'
import { signFont } from './signFont'

// flat colours; the glow stands in for the bounce light of a night match
const FLAT: [Name, string, number][] = [
  ['white', '#dcdeda', 0.16], ['paint', '#1f9155', 0.14], ['steel', '#3a3f47', 0.42], ['green', '#2c8a62', 0.2], ['rust', '#7d3f30', 0.15],
  ['sheet', '#a7adb0', 0.15], ['cream', '#cfc6a2', 0.14], ['pink', '#d8b4bc', 0.14], ['window', '#1a212b', 0.1],
  ['asphalt', '#83878a', 0.1], ['grass', ...GRASS],
]

function build() {
  const bag = mainBag()
  const lamps = buildRoof(bag)
  buildBack(bag)
  buildEnds(bag)
  buildYard(bag)
  buildLeft(bag)
  return { pieces: bag.pieces, lamps }
}

const banner = () => paint(2480, 128, (g) => {
  g.fillStyle = '#eef0ec'
  g.fillRect(0, 0, 2480, 128)
  g.fillStyle = '#12814f'
  g.fillRect(0, 0, 2480, 12)
  g.fillRect(0, 116, 2480, 12)
  g.font = signFont(800, 72, false, 'plain')
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const x of [620, 1860]) g.fillText('ЧЕРНО МОРЕ  1913', x, 66)
})

/** Сектор А: the vaulted roof, what stands behind the top row and the two ends */
export function TichaMain() {
  const grain = useGrain()
  const { pieces, lamps } = useMemo(build, [])
  const maps = useMemo(() => ({ roof: roofTexture(), banner: banner() }), [])
  const concrete = useConcrete()
  return <>
    {FLAT.map(([name, color, glow]) => <Solid key={name} pieces={pieces[name]}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.85} {...grain(GROUND_GRAIN[name] ?? 'plaster')} side={2} />
    </Solid>)}
    {([['concrete', '#a4a6a2'], ['bare', '#d2d3cd']] as const).map(([name, color]) => <Solid key={name} pieces={pieces[name]}>
      <meshLambertMaterial {...concrete.maps} color={color} side={2} />
    </Solid>)}
    <Solid pieces={pieces.roofTop}><meshStandardMaterial map={maps.roof} emissive="#ffffff" emissiveMap={maps.roof} emissiveIntensity={0.1} roughness={0.65} metalness={0.1} side={FrontSide} /></Solid>
    <Solid pieces={pieces.roofUnder}><meshStandardMaterial color="#2c3036" emissive="#0c0e11" roughness={0.9} side={BackSide} /></Solid>
    <Solid pieces={pieces.banner}><meshStandardMaterial map={maps.banner} emissive="#ffffff" emissiveMap={maps.banner} emissiveIntensity={0.18} roughness={0.8} side={2} /></Solid>
    <LampBank matrices={lamps} />
  </>
}

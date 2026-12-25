import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { meshTexture } from './canvasTextures'
import { Solid } from './LautaMainSolid'
import { buildGear } from './minyorClubGear'
import { buildGround } from './minyorClubGround'
import { buildHouse, HOUSE } from './minyorClubHouse'
import { clubBag } from './minyorClubKit'
import { bannerTexture, mottled, stripeTexture } from './minyorClubTex'
import { useCrest } from './useCrest'

// name, colour, own glow
const FLAT: [name: string, color: string, glow: number][] = [
  ['kerb', '#cfc9ba', 0.05], ['mat', '#2f6b3a', 0.05], ['yellow', '#f2bf12', 0.18], ['black', '#1d1d20', 0.04], ['white', '#d8d5cc', 0.1],
  ['concrete', '#a5a19a', 0.05], ['steel', '#77797b', 0.05], ['roof', '#55585d', 0.08], ['eave', '#e0ad14', 0.14], ['soffit', '#6d625e', 0.1],
  ['fascia', '#d5d3cb', 0.14], ['edge', '#f2bf12', 0.18], ['glass', '#202c36', 0.1], ['lit', '#d9a860', 0.55], ['door', '#4a3b30', 0.08],
]

function build() {
  const ground = clubBag()
  buildGround(ground)
  buildGear(ground)
  const house = clubBag()
  buildHouse(house)
  return { ground: ground.pieces, house: house.pieces }
}

/** clay track, team shelters, clubhouse and its yard */
export function MinyorClub() {
  const pieces = useMemo(build, [])
  const crest = useCrest()
  const banner = useMemo(() => bannerTexture(crest), [crest])
  const tex = useMemo(() => {
    const mesh = meshTexture([0.12, 0.16])
    return {
      mesh,
      track: mottled('#c4633a', ['#a84e2c', '#b45732', '#d0754a'], 260, 60, 7),
      strip: mottled('#4a4f36', ['#6b665a', '#38492a', '#57603a', '#7a7264'], 1400, 22, 11),
      asphalt: mottled('#6f6d69', ['#57565a', '#807d76', '#8a8272'], 500, 40, 13),
      bank: mottled('#3f5a2c', ['#2f4a22', '#5c6a38', '#6d6650'], 900, 30, 17),
      worn: mottled('#6e7440', ['#8a7d52', '#4f6a2e', '#9a8a62'], 1500, 26, 19),
      turf: stripeTexture(),
    }
  }, [])
  useEffect(() => () => banner.dispose(), [banner])
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])

  const flats = (bag: typeof pieces.ground) => FLAT.filter(([name]) => bag[name]).map(([name, color, glow]) => (
    <Solid key={name} pieces={bag[name]}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.9} side={DoubleSide} />
    </Solid>
  ))
  const banners = (bag: typeof pieces.ground) => (
    <Solid pieces={bag.banner}>
      <meshStandardMaterial map={banner} emissive="#ffffff" emissiveMap={banner} emissiveIntensity={0.18} roughness={0.85} />
    </Solid>
  )

  return <>
    {(['track', 'strip', 'asphalt', 'bank'] as const).map((name) => (
      <Solid key={name} pieces={pieces.ground[name]}>
        <meshLambertMaterial map={tex[name]} side={DoubleSide} />
      </Solid>
    ))}
    <Solid pieces={pieces.ground.turf}>
      <meshLambertMaterial map={tex.turf} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={pieces.ground.worn}>
      <meshLambertMaterial map={tex.worn} transparent opacity={0.5} depthWrite={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </Solid>
    {flats(pieces.ground)}
    <Solid pieces={pieces.ground.mesh}>
      <meshStandardMaterial map={tex.mesh} color="#565a56" transparent alphaTest={0.05} depthWrite={false} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.ground.skin}>
      <meshStandardMaterial color="#f2bf12" emissive="#f2bf12" emissiveIntensity={0.12} roughness={0.6} side={DoubleSide} />
    </Solid>
    {banners(pieces.ground)}
    <group position={HOUSE.at} rotation-y={HOUSE.turn}>
      {flats(pieces.house)}
      {banners(pieces.house)}
    </group>
  </>
}

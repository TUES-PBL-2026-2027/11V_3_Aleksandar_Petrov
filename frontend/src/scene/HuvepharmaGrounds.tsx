import { useMemo } from 'react'
import { type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useCladding } from './architecture'
import { noRaycast } from './band'
import { MESH_CELL, meshTexture } from './canvasTextures'
import { chamferGeometry, makeKit, mastGeometry } from './huvepharmaGroundsKit'
import { buildOuter, floorGeometry } from './huvepharmaGroundsOuter'
import { buildTall, SCREEN_SIZE } from './huvepharmaGroundsTall'
import { bannerTexture, flagTexture, floorTexture, signTexture } from './huvepharmaGroundsTextures'
import { Members } from './Members'
import { useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'
import { LampBank } from './Floodlights'
import { useGrain } from './grain'

function build() {
  const kit = makeKit()
  const tall = buildTall(kit)
  const outer = buildOuter(kit)
  return {
    kit,
    floor: floorGeometry(),
    screens: mergeGeometries(tall.screens),
    signs: mergeGeometries([tall.board, ...outer.signs]),
    banks: outer.banks,
    mesh: outer.mesh,
    banners: outer.banners,
    flags: outer.flags,
    mast: mastGeometry(),
    chamfer: chamferGeometry(),
  }
}

/** a printed picture, lit a little by itself so it reads at night */
function Printed({ geometry, map, side }: { geometry: BufferGeometry; map: ReturnType<typeof signTexture>; side?: 2 }) {
  return <mesh geometry={geometry} raycast={noRaycast}>
    <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.3} roughness={0.9} side={side} />
  </mesh>
}

/** the floodlight masts, the screens, the ground round the pitch and what closes the corners */
export function HuvepharmaGrounds() {
  const grain = useGrain()
  const paved = useCladding('paving')
  const g = useMemo(build, [])
  const crest = useCrest()
  const screen = useScoreScreen(SCREEN_SIZE.w, SCREEN_SIZE.h)
  const floor = useMemo(floorTexture, [])
  const signs = useMemo(() => signTexture(crest), [crest])
  const banner = useMemo(() => bannerTexture(crest), [crest])
  const flag = useMemo(() => flagTexture(crest), [crest])
  const wire = useMemo(() => {
    const t = meshTexture()
    t.repeat.set(1 / MESH_CELL, 1 / MESH_CELL)
    return t
  }, [])
  const { kit } = g
  return <>
    <mesh geometry={g.floor} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial map={floor} color="#c9cece" transparent />
    </mesh>
    <Members matrices={kit.mast} geometry={g.mast} castShadow><meshStandardMaterial color="#b6bcc0" metalness={0.25} roughness={0.6} /></Members>
    <Members matrices={kit.galv}><meshStandardMaterial color="#aab0b5" metalness={0.25} roughness={0.6} /></Members>
    <Members matrices={kit.rails} tube><meshStandardMaterial color="#b6bcc0" metalness={0.25} roughness={0.6} /></Members>
    <Members matrices={kit.concrete}><meshStandardMaterial color="#9a9c97" roughness={0.95} {...paved({ world: true, bay: [3, 3], lip: true })} /></Members>
    <Members matrices={kit.chamfer} geometry={g.chamfer}><meshStandardMaterial color="#8d908b" roughness={0.95} {...paved({ world: true, bay: [3, 3] })} /></Members>
    <Members matrices={kit.white}><meshStandardMaterial color="#d6d8d3" roughness={0.9} /></Members>
    <Members matrices={kit.dark}><meshStandardMaterial color="#15191d" roughness={0.75} /></Members>
    <Members matrices={kit.steel}><meshStandardMaterial color="#3b4249" roughness={0.7} /></Members>
    <Members matrices={kit.grate} tube><meshStandardMaterial color="#565d63" roughness={0.8} /></Members>
    <Members matrices={kit.housing} tube><meshStandardMaterial color="#8e949a" roughness={0.6} /></Members>
    <LampBank matrices={kit.lens} mast tube />
    <Members matrices={kit.glass}><meshStandardMaterial color="#bcd4d8" roughness={0.6} transparent opacity={0.16} depthWrite={false} side={2} /></Members>
    <mesh geometry={g.screens} raycast={noRaycast}>
      <meshBasicMaterial map={screen} color={SCREEN_GAIN} fog={false} />
    </mesh>
    <Printed geometry={g.signs} map={signs} />
    <Printed geometry={g.banners} map={banner} />
    <Printed geometry={g.flags} map={flag} side={2} />
    <mesh geometry={g.banks} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial color="#46613a" {...grain('grass')} emissive="#121c0e" />
    </mesh>
    <mesh geometry={g.mesh} raycast={noRaycast}>
      <meshStandardMaterial map={wire} color="#9aa3a8" transparent depthWrite={false} side={2} roughness={0.8} />
    </mesh>
  </>
}

import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { druzhba } from '../demo/druzhba'
import { useGrain } from './grain'
import { MIRROR } from './evening'
import { noRaycast } from './band'
import { crestTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { boardTexture, buildBoard } from './druzhbaMainBoard'
import { buildHouse, rearSignTexture } from './druzhbaMainHouse'
import { C, mainPiles } from './druzhbaMainKit'
import { buildMasts, POLE } from './druzhbaMainMasts'
import { buildTunnel } from './druzhbaMainTunnel'
import { LampBank } from './Floodlights'
import { Members } from './Members'
import { useCrest } from './useCrest'
import { match } from '../match'

function build() {
  const p = mainPiles()
  buildHouse(p)
  buildTunnel(p)
  buildBoard(p)
  const masts = buildMasts(p)
  return {
    geometry: {
      wall: p.wall.build(), plaster: p.plaster.build(), solid: p.solid.build(), glass: p.glass.build(),
      roof: p.roof.build(), soffit: p.soffit.build(), score: p.score.build(), crest: p.crest.build(), rearSign: p.rearSign.build(),
    },
    masts,
  }
}

export function DruzhbaMain() {
  const grain = useGrain()
  const { geometry: g, masts } = useMemo(build, [])
  const { maps } = useConcrete()
  const score = useMemo(() => boardTexture(match), [])
  const logo = useCrest(druzhba.club.logo)
  const crest = useMemo(() => logo && crestTexture(logo, C.green), [logo])
  const rearSign = useMemo(() => rearSignTexture(logo), [logo])
  useEffect(() => () => Object.values(g).forEach((geometry) => geometry.dispose()), [g])
  useEffect(() => () => score.dispose(), [score])
  useEffect(() => () => crest?.dispose(), [crest])
  useEffect(() => () => rearSign.dispose(), [rearSign])

  return <>
    <mesh geometry={g.wall} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial {...maps} vertexColors side={DoubleSide} emissive="#49453b" />
    </mesh>
    <mesh geometry={g.plaster} raycast={noRaycast} receiveShadow>
      <meshStandardMaterial vertexColors side={DoubleSide} emissive="#4b463d" roughness={0.85} {...grain('plaster')} />
    </mesh>
    <mesh geometry={g.solid} raycast={noRaycast} receiveShadow>
      <meshStandardMaterial vertexColors side={DoubleSide} emissive="#181b18" roughness={0.85} {...grain('plaster')} />
    </mesh>
    <mesh geometry={g.roof} raycast={noRaycast} castShadow receiveShadow>
      <meshStandardMaterial vertexColors side={DoubleSide} emissive="#151918" roughness={0.72} metalness={0.25} />
    </mesh>
    <mesh geometry={g.soffit} raycast={noRaycast}>
      <meshStandardMaterial vertexColors side={DoubleSide} emissive="#4a4c48" roughness={0.85} {...grain('plaster')} />
    </mesh>
    <mesh geometry={g.glass} raycast={noRaycast}>
      <meshStandardMaterial vertexColors emissive="#242724" roughness={0.29} metalness={0.18} {...MIRROR} />
    </mesh>
    <mesh geometry={g.score} raycast={noRaycast}>
      <meshBasicMaterial map={score} toneMapped={false} />
    </mesh>
    {crest && <mesh geometry={g.crest} raycast={noRaycast}>
      <meshBasicMaterial map={crest} alphaTest={0.42} />
    </mesh>}
    <mesh geometry={g.rearSign} raycast={noRaycast}>
      <meshLambertMaterial map={rearSign} emissive="#363b31" emissiveMap={rearSign} />
    </mesh>
    <Members matrices={masts.poles} geometry={POLE}>
      <meshStandardMaterial color="#a6b0ad" emissive="#222a27" roughness={0.6} metalness={0.27} />
    </Members>
    <Members matrices={masts.housings}>
      <meshStandardMaterial color="#565e62" roughness={0.63} metalness={0.22} />
    </Members>
    <Members matrices={masts.wash}>
      <meshBasicMaterial color="#f2f6ec" />
    </Members>
    <LampBank matrices={masts.lamps} mast />
  </>
}

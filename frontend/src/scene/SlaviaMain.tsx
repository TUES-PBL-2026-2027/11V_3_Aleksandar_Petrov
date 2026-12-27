import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { MIRROR } from './evening'
import { noRaycast } from './band'
import { paint } from './canvasTextures'
import { useConcrete } from './concrete'
import { GROUND_GRAIN, useGrain } from './grain'
import { Solid } from './LautaMainSolid'
import { Members } from './Members'
import { buildSlaviaGround } from './slaviaMainGround'
import { buildSlaviaBuilding, slaviaFasciaText, slaviaMainParts, slaviaSurfaces } from './slaviaMainStructure'
import { useCrest } from './useCrest'

function build() {
  const parts = slaviaMainParts()
  const building = buildSlaviaBuilding(parts)
  return { ...parts, ...building, tunnelCover: buildSlaviaGround(parts) }
}

const WINDOW = { emissiveIntensity: 0.08, roughness: 0.45, ...MIRROR }

export function SlaviaMain() {
  const { solids, boxes, lettering, crest, tunnelCover } = useMemo(build, [])
  const concrete = useConcrete()
  const grain = useGrain()
  const text = useMemo(slaviaFasciaText, [])
  const logo = useCrest()
  const badge = useMemo(() => logo && paint(256, 256, (g) => g.drawImage(logo, 0, 0, 256, 256)), [logo])
  useEffect(() => () => text.dispose(), [text])
  useEffect(() => () => badge?.dispose(), [badge])

  return <>
    {[...solids].map(([name, pieces]) => <Solid key={name} pieces={pieces}>
      <meshStandardMaterial
        {...(name === 'concrete' ? concrete.maps : grain(name === 'grass' || name === 'apron' ? 'wild' : GROUND_GRAIN[name] ?? 'plaster'))}
        color={slaviaSurfaces[name]} emissive={slaviaSurfaces[name]}
        emissiveIntensity={name === 'soffit' ? 0.26 : 0.15} roughness={0.88} side={DoubleSide}
      />
    </Solid>)}
    {[...boxes].map(([name, matrices]) => <Members key={name} matrices={matrices}>
      <meshStandardMaterial
        color={slaviaSurfaces[name]} emissive={slaviaSurfaces[name]}
        emissiveIntensity={0.15} roughness={0.88} {...(name === 'window' && WINDOW)}
      />
    </Members>)}
    <mesh geometry={tunnelCover} raycast={noRaycast}>
      <meshStandardMaterial color="#c7d4d7" opacity={0.48} transparent depthWrite={false} roughness={0.53} side={DoubleSide} />
    </mesh>
    <mesh geometry={lettering} raycast={noRaycast}>
      <meshStandardMaterial map={text} transparent alphaTest={0.45} roughness={0.9} />
    </mesh>
    {badge && <mesh geometry={crest} raycast={noRaycast}>
      <meshStandardMaterial map={badge} transparent alphaTest={0.45} emissive="#ffffff" emissiveMap={badge} emissiveIntensity={0.15} roughness={0.9} />
    </mesh>}
  </>
}

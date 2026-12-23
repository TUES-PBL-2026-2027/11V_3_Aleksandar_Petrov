import { useEffect, useMemo } from 'react'
import { Vector2 } from 'three'
import { noRaycast } from './band'
import { useConcrete } from './concrete'
import { buildVEnds } from './lokomotivVEnds'
import { buildVExterior } from './lokomotivVExterior'
import { buildVFins } from './lokomotivVFins'
import { buildVRoof } from './lokomotivVRoof'
import { annexWindowTexture, clerestoryTexture, entranceSignTexture, pressBoxGlassTexture, redCladdingTexture } from './lokomotivVTextures'
import { Members } from './Members'

/** Сектор В: cantilevered concrete C-roof, 34 tapered fins with paired steel stay cables, curved bare ends, clerestory windows, central press box, undercroft and бул. „Рожен“ annex */
export function LokomotivV() {
  const { ends, roof, fins, ext } = useMemo(() => ({
    ends: buildVEnds(),
    roof: buildVRoof(),
    fins: buildVFins(),
    ext: buildVExterior(),
  }), [])

  const maps = useMemo(() => ({
    clerestory: clerestoryTexture(),
    pressGlass: pressBoxGlassTexture(),
    redClad: redCladdingTexture(),
    annexWin: annexWindowTexture(),
    signs: ext.signs.map((s) => entranceSignTexture(s.text)),
  }), [ext.signs])

  useEffect(() => () => {
    ends.concrete.dispose()
    ends.yellowStairs.dispose()
    ends.whiteStairs.dispose()
    ends.dark.dispose()
    roof.fascia.dispose()
    roof.roofTop.dispose()
    roof.roofPatch.dispose()
    roof.cofferPanels.dispose()
    fins.fins.dispose()
    ext.rearConcrete.dispose()
    ext.clerestory.dispose()
    ext.pressGlass.dispose()
    ext.annexWindows.dispose()
    ext.annexRoof.dispose()
    ext.signs.forEach((s) => s.geometry.dispose())
  }, [ends, roof, fins, ext])

  useEffect(() => () => {
    maps.clerestory.dispose()
    maps.pressGlass.dispose()
    maps.redClad.dispose()
    maps.annexWin.dispose()
    maps.signs.forEach((t) => t.dispose())
  }, [maps])

  const concrete = useConcrete()
  const normalScale = useMemo(() => new Vector2(0.45, 0.45), [])

  return <>
    {/* bare curved end terraces & non-seated vomitories (P1, P2, P8, P9) */}
    <mesh geometry={ends.concrete} raycast={noRaycast}>
      <meshLambertMaterial {...concrete.maps} normalScale={normalScale} color={concrete.color} vertexColors side={2} />
    </mesh>
    <mesh geometry={ends.yellowStairs} raycast={noRaycast}>
      <meshStandardMaterial color="#d8b818" emissive="#c4a210" emissiveIntensity={0.22} roughness={0.9} side={2} />
    </mesh>
    <mesh geometry={ends.whiteStairs} raycast={noRaycast}>
      <meshStandardMaterial color="#c9c6bd" vertexColors emissive="#8f8c84" emissiveIntensity={0.14} roughness={0.92} side={2} />
    </mesh>
    <mesh geometry={ends.dark} raycast={noRaycast}>
      <meshBasicMaterial color="#05060a" side={2} />
    </mesh>
    <Members matrices={ends.rails}>
      <meshStandardMaterial color="#2a2e34" metalness={0.35} roughness={0.55} />
    </Members>

    {/* sweeping cantilevered concrete C-roof with coffered underside */}
    <mesh geometry={roof.fascia} raycast={noRaycast}>
      <meshStandardMaterial {...concrete.maps} normalScale={normalScale} color="#c9c5bc" emissive="#908d86" emissiveIntensity={0.24} roughness={0.95} side={2} />
    </mesh>
    <mesh geometry={roof.roofTop} raycast={noRaycast}>
      <meshStandardMaterial {...concrete.maps} normalScale={normalScale} color="#636569" emissive="#3a3d42" emissiveIntensity={0.22} roughness={0.96} side={2} />
    </mesh>
    <mesh geometry={roof.roofPatch} raycast={noRaycast}>
      <meshStandardMaterial color="#3c3f44" emissive="#25282c" emissiveIntensity={0.16} roughness={0.98} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} side={2} />
    </mesh>
    <mesh geometry={roof.cofferPanels} raycast={noRaycast}>
      <meshStandardMaterial color="#34383d" emissive="#26292e" emissiveIntensity={0.45} roughness={0.96} side={2} />
    </mesh>
    <Members matrices={roof.beams}>
      <meshStandardMaterial color="#9e9b93" emissive="#6d6b65" emissiveIntensity={0.38} roughness={0.94} />
    </Members>

    {/* 34 tapered white radial concrete fins & paired diagonal steel stay cables */}
    <mesh geometry={fins.fins} raycast={noRaycast}>
      <meshStandardMaterial {...concrete.maps} normalScale={normalScale} color="#d6d3cb" emissive="#9c9890" emissiveIntensity={0.24} roughness={0.92} side={2} />
    </mesh>
    <Members matrices={fins.anchors}>
      <meshStandardMaterial color="#c4c0b8" emissive="#827e76" emissiveIntensity={0.2} roughness={0.92} />
    </Members>
    <Members matrices={fins.cables} tube>
      <meshStandardMaterial color="#9aa4b0" emissive="#6b7480" emissiveIntensity={0.35} metalness={0.65} roughness={0.4} />
    </Members>

    {/* rear concrete wall, barred clerestory windows & central press/VIP box */}
    <mesh geometry={ext.rearConcrete} raycast={noRaycast}>
      <meshStandardMaterial {...concrete.maps} normalScale={normalScale} color="#a6a198" emissive="#5c5952" emissiveIntensity={0.2} roughness={0.96} side={2} />
    </mesh>
    <mesh geometry={ext.clerestory} raycast={noRaycast}>
      <meshStandardMaterial map={maps.clerestory} emissive="#c6ced4" emissiveMap={maps.clerestory} emissiveIntensity={0.38} roughness={0.45} side={2} />
    </mesh>
    <Members matrices={ext.boxCladdingMatrices}>
      <meshStandardMaterial map={maps.redClad} emissive="#6c1c1e" emissiveIntensity={0.36} roughness={0.82} />
    </Members>
    <mesh geometry={ext.pressGlass} raycast={noRaycast}>
      <meshStandardMaterial map={maps.pressGlass} emissive="#334556" emissiveMap={maps.pressGlass} emissiveIntensity={0.28} roughness={0.25} metalness={0.4} transparent opacity={0.9} depthWrite={false} side={2} />
    </mesh>

    {/* exterior undercroft piers, dark recessed bays, 2-storey annex & entry stairs */}
    <Members matrices={ext.pierMatrices}>
      <meshStandardMaterial {...concrete.maps} normalScale={normalScale} color="#b4afa6" emissive="#5d5a53" emissiveIntensity={0.2} roughness={0.95} />
    </Members>
    <Members matrices={ext.darkBayMatrices}>
      <meshStandardMaterial color="#101216" roughness={0.98} />
    </Members>
    <Members matrices={ext.annexConcreteMatrices}>
      <meshStandardMaterial {...concrete.maps} normalScale={normalScale} color="#bcb6a8" emissive="#6c675e" emissiveIntensity={0.22} roughness={0.94} />
    </Members>
    <mesh geometry={ext.annexWindows} raycast={noRaycast}>
      <meshStandardMaterial map={maps.annexWin} emissive="#485058" emissiveMap={maps.annexWin} emissiveIntensity={0.25} roughness={0.4} side={2} />
    </mesh>
    <mesh geometry={ext.annexRoof} raycast={noRaycast}>
      <meshStandardMaterial {...concrete.maps} normalScale={normalScale} color="#585b60" emissive="#303338" emissiveIntensity={0.18} roughness={0.97} side={2} />
    </mesh>
    <Members matrices={ext.railMatrices}>
      <meshStandardMaterial color="#2a2e34" metalness={0.35} roughness={0.55} />
    </Members>
    {ext.signs.map((sign, i) => (
      <mesh key={sign.text} geometry={sign.geometry} raycast={noRaycast}>
        <meshStandardMaterial map={maps.signs[i]} emissive="#b4aea2" emissiveMap={maps.signs[i]} emissiveIntensity={0.22} roughness={0.9} side={2} />
      </mesh>
    ))}
  </>
}

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferGeometry, type Group, type Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MIRROR } from './evening'
import { type Cladding, useCladding } from './architecture'
import { noRaycast } from './band'
import { glassTexture, meshTexture, ribTexture } from './canvasTextures'
import { LampBank } from './Floodlights'
import type { Parts } from './lautaParts'
import { Members } from './Members'

/** one bank per lamp row, shown only from the side it shines to: from behind there is just the dark housing */
function Lamps({ matrices }: { matrices: Matrix4[] }) {
  const rows = useMemo(() => {
    const found = new Map<string, Matrix4[]>()
    for (const m of matrices) {
      // a lens looks along its z axis, up or down the pitch or across it
      const z = new Vector3().setFromMatrixColumn(m, 2)
      const at = new Vector3().setFromMatrixPosition(m)
      const along = Math.abs(z.x) > Math.abs(z.z) ? 'x' : 'z'
      const key = `${along}${Math.sign(at[along])}`
      found.set(key, [...(found.get(key) ?? []), m])
    }
    return [...found].map(([key, list]) => ({ key, list, along: key[0] as 'x' | 'z', line: new Vector3().setFromMatrixPosition(list[0])[key[0] as 'x' | 'z'] }))
  }, [matrices])
  const refs = useRef<(Group | null)[]>([])
  useFrame(({ camera }) => rows.forEach(({ along, line }, i) => {
    const group = refs.current[i]
    if (group) group.visible = (line - camera.position[along]) * Math.sign(line) > 0
  }))
  return rows.map((row, i) => <group key={row.key} ref={(group) => { refs.current[i] = group }}><LampBank matrices={row.list} /></group>)
}

/** draws a set of parts, one material per list */
export function LautaPartsMesh({ parts }: { parts: Parts }) {
  const clad = useCladding()
  const g = useMemo(() => Object.fromEntries(Object.entries(parts.mesh).map(([name, list]) =>
    [name, list.length ? mergeGeometries(list.map((x: BufferGeometry) => (x.index ? x.toNonIndexed() : x))) : null])) as Record<keyof Parts['mesh'], BufferGeometry | null>, [parts])
  const maps = useMemo(() => ({ rib: ribTexture(), lit: glassTexture(3.7), wire: meshTexture() }), [])
  // the band's ribs run level: the same sheet turned a quarter
  const flat = useMemo(() => {
    const t = ribTexture()
    t.rotation = Math.PI / 2
    return t
  }, [])
  const { box } = parts
  // the emissive share stands in for the light bouncing under a roof at night
  const solid = (color: string, glow: number, sheet?: Cladding) => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.85} side={2} {...(sheet && clad(sheet))} />
  const sheet = (color: string, map: typeof flat, glow: number) => <meshStandardMaterial color={color} map={map} emissive={color} emissiveMap={map} emissiveIntensity={glow} roughness={0.65} metalness={0.15} side={2} />
  const boxes = (list: keyof Parts['box'], color: string, glow: number) => box[list].length > 0 && <Members matrices={box[list]}>{solid(color, glow)}</Members>
  const mesh = (list: keyof Parts['mesh'], material: React.ReactNode, shadow = false) => g[list] && <mesh geometry={g[list]} raycast={noRaycast} castShadow={shadow} receiveShadow={shadow}>{material}</mesh>

  return <>
    {boxes('white', '#d6d9d8', 0.26)}
    {boxes('roofTrim', '#eef1f1', 0.5)}
    {boxes('grey', '#a9adad', 0.26)}
    {boxes('dark', '#3b3f46', 0.32)}
    {boxes('steel', '#3d424a', 0.22)}
    {boxes('rail', '#cfd4d6', 0.16)}
    {boxes('tie', '#565c65', 0.25)}
    {boxes('lampBody', '#24282d', 0.1)}
    {boxes('green', '#3f7d64', 0.14)}
    {boxes('red', '#8a2a30', 0.14)}
    {boxes('window', '#171c24', 0.1)}
    <Lamps matrices={box.lamp} />
    {mesh('roofTop', sheet('#eef1f1', maps.rib, 0.55))}
    {mesh('roofUnder', sheet('#565c64', maps.rib, 0.16))}
    {mesh('band', sheet('#4a4d55', flat, 0.55))}
    {mesh('column', solid('#b6b9b7', 0.34, { world: true, bay: [40, 3], scan: 0.5 }), true)}
    {mesh('wall', solid('#444a55', 0.36, { world: true, bay: [3.4, 40], wear: 0.6, scan: 0.4 }))}
    {mesh('beam', solid('#525c70', 0.42))}
    {mesh('steel', solid('#3d424a', 0.22))}
    {mesh('glass', <meshStandardMaterial color="#b9d6dc" emissive="#12181b" roughness={0.6} transparent opacity={0.13} depthWrite={false} side={2} />)}
    {mesh('lit', <meshStandardMaterial color="#1c2733" emissive="#ffecc9" emissiveMap={maps.lit} emissiveIntensity={0.9} roughness={0.6} {...MIRROR} side={2} />)}
    {mesh('infill', <meshStandardMaterial map={maps.wire} color="#d3d8da" emissive="#2a2d2f" roughness={0.7} alphaToCoverage side={2} />)}
  </>
}

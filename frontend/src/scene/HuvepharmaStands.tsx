import { useMemo } from 'react'
import { noRaycast } from './band'
import { glassTexture, paint, ribTexture } from './canvasTextures'
import { SIGN_LABELS, buildBody } from './huvepharmaStandsBody'
import { STANDS, emptyParts, kit, merged } from './huvepharmaStandsKit'
import { buildRoof, crestPanel } from './huvepharmaStandsRoof'
import { Members } from './Members'
import { useCrest } from './useCrest'

/** the block numbers side by side on white plates */
function signTexture() {
  const [w, h] = [128, 200]
  return paint(w * SIGN_LABELS, h, (g) => {
    g.fillStyle = '#eef0ee'
    g.fillRect(0, 0, g.canvas.width, h)
    g.fillStyle = '#15181b'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let i = 0; i < SIGN_LABELS; i++) {
      g.font = '800 124px Arial, sans-serif'
      g.fillText(String(i + 1), w * (i + 0.5), h * 0.37)
      g.font = '800 46px Arial, sans-serif'
      g.fillText('БЛОК', w * (i + 0.5), h * 0.8)
    }
  })
}

/** the three new stands round their seats: roof, steel, entrances, backs, end railings and Г's fence */
export function HuvepharmaStands() {
  const { parts, g } = useMemo(() => {
    const parts = emptyParts()
    for (const stand of STANDS) {
      const k = kit(stand.slot)
      buildRoof(k, parts, stand)
      buildBody(k, parts, stand)
      if (stand.id === 'G') crestPanel(k, parts, stand.half)
    }
    return { parts, g: merged(parts) }
  }, [])
  const maps = useMemo(() => ({ rib: ribTexture(), signs: signTexture(), lit: glassTexture(3.9) }), [])
  const logo = useCrest()
  const crest = useMemo(() => logo && paint(256, 256, (c) => {
    c.fillStyle = '#f2f3f1'
    c.fillRect(0, 0, 256, 256)
    const scale = Math.min(230 / logo.naturalHeight, 230 / logo.naturalWidth)
    const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
    c.drawImage(logo, (256 - w) / 2, (256 - h) / 2, w, h)
  }), [logo])
  const { box } = parts
  // the emissive share stands in for the light bouncing under a roof at night
  const solid = (color: string, glow = 0.12) => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.85} />
  return <>
    <Members matrices={box.fascia}>{solid('#3a3f45', 0.3)}</Members>
    <Members matrices={box.joint}>{solid('#1d2024')}</Members>
    <Members matrices={box.column}>{solid('#a9aaa3', 0.14)}</Members>
    <Members matrices={box.steel}>{solid('#2c3035', 0.2)}</Members>
    <Members matrices={box.galv}>{solid('#aab2b8', 0.14)}</Members>
    <Members matrices={box.white}>{solid('#d3d6d2')}</Members>
    <Members matrices={box.panel}>{solid('#4a4f4c', 0.18)}</Members>
    <Members matrices={box.cream}>{solid('#d8d2bf', 0.1)}</Members>
    <Members matrices={box.dark}>{solid('#23282c', 0.45)}</Members>
    <Members matrices={box.concrete}>{solid('#8f918c', 0.06)}</Members>
    <Members matrices={box.darkRail}>{solid('#4b535a', 0.25)}</Members>
    <Members matrices={box.lamp}><meshBasicMaterial color="#f4f7ff" toneMapped={false} /></Members>
    <mesh geometry={g.top!} raycast={noRaycast}>
      <meshStandardMaterial map={maps.rib} color="#d5d9da" emissive="#d5d9da" emissiveMap={maps.rib} emissiveIntensity={0.12} roughness={0.8} side={2} />
    </mesh>
    <mesh geometry={g.under!} raycast={noRaycast}>
      <meshStandardMaterial map={maps.rib} color="#7d8a81" emissive="#7d8a81" emissiveMap={maps.rib} emissiveIntensity={0.22} roughness={0.85} side={2} />
    </mesh>
    <mesh geometry={g.web!} raycast={noRaycast}>{solid('#2c3035', 0.2)}</mesh>
    <mesh geometry={g.fin!} raycast={noRaycast}>{solid('#d9dbd6', 0.14)}</mesh>
    <mesh geometry={g.cream!} raycast={noRaycast}>{solid('#d8d2bf', 0.14)}</mesh>
    <mesh geometry={g.concrete!} raycast={noRaycast}>{solid('#8f918c', 0.06)}</mesh>
    <mesh geometry={g.glass!} raycast={noRaycast}>
      <meshStandardMaterial color="#b9d6dc" emissive="#12181b" roughness={0.6} transparent opacity={0.09} depthWrite={false} side={2} />
    </mesh>
    <mesh geometry={g.lit!} raycast={noRaycast}>
      <meshStandardMaterial color="#1c2733" emissive="#ffecc9" emissiveMap={maps.lit} emissiveIntensity={0.32} roughness={0.6} side={2} />
    </mesh>
    <mesh geometry={g.door!} raycast={noRaycast}><meshBasicMaterial color="#c99a5b" /></mesh>
    <mesh geometry={g.signs!} raycast={noRaycast}>
      <meshStandardMaterial map={maps.signs} emissive="#ffffff" emissiveMap={maps.signs} emissiveIntensity={0.25} roughness={0.85} />
    </mesh>
    {crest && <mesh geometry={g.crest!} raycast={noRaycast}>
      <meshStandardMaterial map={crest} emissive="#ffffff" emissiveMap={crest} emissiveIntensity={0.22} roughness={0.85} />
    </mesh>}
  </>
}

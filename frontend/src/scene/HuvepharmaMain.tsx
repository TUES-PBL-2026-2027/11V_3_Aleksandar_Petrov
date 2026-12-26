import { useMemo } from 'react'
import { type Texture, Shape, ShapeGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MIRROR } from './evening'
import { type Cladding, useCladding } from './architecture'
import { noRaycast } from './band'
import { glassTexture, paint } from './canvasTextures'
import { BOX_WALL, GLASS_BOX, NAME_WALL, deckLevel } from './huvepharmaMainDeck'
import { front } from './huvepharmaMainFront'
import { type Finish, bag, wz } from './huvepharmaMainKit'
import { rear } from './huvepharmaMainRear'
import { ROOF_SLAB, roof } from './huvepharmaMainRoof'
import { useCrest } from './useCrest'
import { SIGN_CAP, signFont } from './signFont'

const COLOURS: Record<Exclude<Finish, 'glass' | 'lamp' | 'window'>, string> = {
  grey: '#7e8285', render: '#8b8f92', dark: '#2b2f34', black: '#0d0f11', steel: '#8f969c', fence: '#15181b', concrete: '#a5a7a4',
  yellow: '#c9ad2c', teal: '#2f7480', pink: '#8d6a5e', brown: '#4a2f27', tan: '#a08874', chair: '#17402d', bright: '#2fae4e',
  silver: '#c3c8cc', white: '#d8dbd8', fascia: '#6d7174',
}
const wall: Cladding = { world: true, bay: [3.2, 1.6], dark: [0, ROOF_SLAB.underside], scan: 0.5 }
/** the broad finishes; the rest are small trim */
const SHEETS: Partial<Record<Finish, Cladding>> = {
  grey: wall, render: wall, silver: { world: true, bay: [1.4, 2.4], rib: 0.35 }, white: { world: true, bay: [2.2, 40], wear: 0.7 },
  concrete: { world: true, bay: [4, 2.4], dark: [0], scan: 0.6 }, fascia: { world: true, bay: [2.15, 40], edge: ROOF_SLAB.top - 0.08 },
  dark: { world: true, bay: [2.2, 2.2] }, tan: wall, brown: wall, pink: wall,
}
const NAME = { text: 'LUDOGORETS', half: 11, height: 1.1, y: 8.12 }
const SIGN = { from: 6, to: 16.4, height: 1 }
// texture pixels per metre
const PX = 100

/** white bold italic capitals spread evenly over the whole width */
function nameTexture() {
  return paint(NAME.half * 2 * PX, Math.round(NAME.height * PX * 1.2), (g) => {
    const { width, height } = g.canvas
    g.fillStyle = '#f4f6f4'
    g.font = signFont(400, NAME.height * PX / SIGN_CAP, true, 'block')
    g.textAlign = 'center'
    const edge = NAME.height * PX * 0.7
    ;[...NAME.text].forEach((letter, i) => g.fillText(letter, edge + (width - 2 * edge) * i / (NAME.text.length - 1), height - NAME.height * PX * 0.1))
  })
}

/** PFC lighter, then LUDOGORETS heavy, both italic */
function signTexture() {
  return paint((SIGN.to - SIGN.from) * PX, SIGN.height * PX, (g) => {
    const { width, height } = g.canvas
    const size = 0.75 * PX / SIGN_CAP
    const words: [string, string][] = [['PFC ', signFont(500, size, true, 'plain')], ['LUDOGORETS', signFont(400, size, true, 'block')]]
    const widths = words.map(([text, font]) => ((g.font = font), g.measureText(text).width))
    const squeeze = Math.min(1, (width - 40) / (widths[0] + widths[1]))
    g.fillStyle = '#ffffff'
    g.translate(width - (widths[0] + widths[1]) * squeeze - 30, height * 0.875)
    g.scale(squeeze, squeeze)
    words.forEach(([text, font], i) => {
      g.font = font
      g.fillText(text, i ? widths[0] : 0, 0)
    })
  })
}

/** the two windows with rounded top corners beside the glass box */
function windows() {
  return mergeGeometries([-9.4, 9.4].map((x) => {
    const [w, low, high, r] = [2.7, 10.45, 12.2, 0.8]
    const shape = new Shape()
      .moveTo(x - w, low).lineTo(x + w, low).lineTo(x + w, high - r)
      .quadraticCurveTo(x + w, high, x + w - r, high).lineTo(x - w + r, high)
      .quadraticCurveTo(x - w, high, x - w, high - r)
    return new ShapeGeometry(shape).translate(0, 0, wz(BOX_WALL - 0.06))
  }))
}

/** a flat lit picture facing the pitch */
function Plate({ map, size, at }: { map: Texture; size: [number, number]; at: [number, number, number] }) {
  return <mesh position={at} raycast={noRaycast}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={map} color="#dfe3e0" transparent depthWrite={false} />
  </mesh>
}

export function HuvepharmaMain() {
  const clad = useCladding()
  const logo = useCrest()
  const g = useMemo(() => {
    const b = bag()
    front(b)
    deckLevel(b)
    roof(b)
    rear(b)
    return {
      batches: [...b.parts].map(([finish, list]) => ({ finish, geometry: mergeGeometries(list) })),
      windows: windows(),
      interior: glassTexture(GLASS_BOX.top - GLASS_BOX.bottom),
      name: nameTexture(),
      sign: signTexture(),
    }
  }, [])
  const crest = useMemo(() => logo && paint(256, 256, (c) => {
    const scale = 250 / Math.max(logo.naturalWidth, logo.naturalHeight)
    const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
    c.drawImage(logo, (256 - w) / 2, (256 - h) / 2, w, h)
  }), [logo])

  return <>
    {g.batches.map(({ finish, geometry }) => <mesh key={finish} geometry={geometry} raycast={noRaycast} castShadow={finish === 'fascia'} receiveShadow={finish === 'fascia' || finish === 'render' || finish === 'concrete'}>
      {finish === 'glass' ? <meshStandardMaterial color="#bcd8dc" roughness={0.6} transparent opacity={0.17} depthWrite={false} side={2} />
        : finish === 'lamp' ? <meshBasicMaterial color="#fff4d6" />
          : finish === 'window' ? <meshBasicMaterial color="#8f846a" />
            : <meshStandardMaterial color={COLOURS[finish]} roughness={0.85} side={2} {...(SHEETS[finish] && clad(SHEETS[finish]))} />}
    </mesh>)}
    <mesh geometry={g.windows} raycast={noRaycast}><meshStandardMaterial color="#58666e" emissive="#58666e" emissiveIntensity={0.5} roughness={0.3} {...MIRROR} /></mesh>
    <mesh position={[0, (GLASS_BOX.bottom + GLASS_BOX.top) / 2, wz(BOX_WALL - 0.07)]} raycast={noRaycast}>
      <planeGeometry args={[GLASS_BOX.half * 2 - 0.1, GLASS_BOX.top - GLASS_BOX.bottom]} />
      <meshBasicMaterial map={g.interior} color="#c8b08a" />
    </mesh>
    <Plate map={g.name} size={[NAME.half * 2, NAME.height * 1.2]} at={[0, NAME.y, wz(NAME_WALL.face - 0.03)]} />
    <Plate map={g.sign} size={[SIGN.to - SIGN.from, SIGN.height]} at={[(SIGN.from + SIGN.to) / 2, ROOF_SLAB.underside + 0.5, wz(ROOF_SLAB.front - 0.02)]} />
    {crest && <Plate map={crest} size={[0.8, 0.8]} at={[0, 3.9, wz(-0.19)]} />}
  </>
}

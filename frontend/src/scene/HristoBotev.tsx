import { useMemo } from 'react'
import { ClampToEdgeWrapping } from 'three'
import { pathPoint } from '../stadium/geometry'
import { stadium } from '../store'
import { MIRROR } from './evening'
import { useCladding } from './architecture'
import { noRaycast } from './band'
import { glassTexture, paint, ribTexture } from './canvasTextures'
import { buildExterior } from './hristoBotevExterior'
import { buildRoofAndTrusses } from './hristoBotevRoof'
import { OUTER_D } from './hristoBotevShared'
import { buildCentralSkybox } from './hristoBotevSkybox'
import { Members } from './Members'
import { Surroundings } from './Surroundings'
import { useCrest } from './useCrest'
import { LampBank } from './Floodlights'
import { signFont } from './signFont'

const { shape } = stadium

const TRUSS_YELLOW = '#e0ac18'
const ROOF_SILVER = '#d3d8dd'
const ROOF_UNDERSIDE = '#b4babf'
const CONCRETE_CORE = '#c4c3bc'
const SKYBOX_PLASTER = '#c6c4bc'
const LAMELLA_SILVER = '#dfe4ea'
const GOLD_GLOW = '#e8a820'

/** open concourse bays between the concrete slabs and columns, one repeat per two levels */
function bayTexture() {
  const t = paint(256, 256, (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#c9c8c1'
    g.fillRect(0, 0, w, h)
    for (const y of [0, h / 2]) {
      g.fillStyle = '#34383d'
      g.fillRect(14, y + 16, w - 28, h / 2 - 30)
      g.fillStyle = '#9a9c9a'
      g.fillRect(14, y + h / 2 - 44, w - 28, 4)
      for (let x = 22; x < w - 14; x += 14) g.fillRect(x, y + h / 2 - 44, 2, 30)
    }
  })
  t.repeat.set(1 / 6.5, 1 / 13.2)
  return t
}

/** horizontal silver-grey metal louver slats for the central stand street facade */
function silverLouverTexture() {
  const slats = 8
  const sh = 32
  const t = paint(128, slats * sh, (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#8d949e'
    g.fillRect(0, 0, w, h)
    for (let k = 0; k < slats; k++) {
      const y = k * sh
      const grad = g.createLinearGradient(0, y, 0, y + 21)
      grad.addColorStop(0, '#f4f7fa')
      grad.addColorStop(0.35, '#d3d9e0')
      grad.addColorStop(0.85, '#aab1ba')
      grad.addColorStop(1, '#8a919b')
      g.fillStyle = grad
      g.fillRect(0, y, w, 21)
      g.fillStyle = 'rgba(255, 255, 255, 0.28)'
      g.fillRect(0, y, w, 2)
      g.fillStyle = 'rgba(20, 24, 30, 0.55)'
      g.fillRect(0, y, 2, sh)
    }
  })
  t.anisotropy = 16
  t.repeat.set(1 / 3.2, 1 / (slats * 0.28))
  return t
}

/** golden-yellow frieze lettering on the central stand skybox building, a word apart as on the facade */
function mottoTexture() {
  const t = paint(4096, 102, (g) => {
    const { width: w, height: h } = g.canvas
    g.clearRect(0, 0, w, h)
    g.font = signFont(700, 92, false, 'tall')
    g.letterSpacing = '11px'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineWidth = 8
    g.strokeStyle = '#241a0c'
    g.fillStyle = '#e8991c'
    for (const [text, at] of [['КРАСОТА', 0.2], ['ВЯРА', 0.5], ['БОРБА', 0.8]] as const) {
      g.strokeText(text, w * at, h / 2 + 2)
      g.fillText(text, w * at, h / 2 + 2)
    }
  })
  t.wrapS = ClampToEdgeWrapping
  t.wrapT = ClampToEdgeWrapping
  return t
}

/** giant Botev Plovdiv crest mounted straight on the Central Stand street-front glass atrium */
function FacadeCrest() {
  const logo = useCrest()
  const tex = useMemo(
    () => logo && paint(Math.round((1024 * logo.naturalWidth) / logo.naturalHeight), 1024, (g) => g.drawImage(logo, 0, 0, g.canvas.width, 1024)),
    [logo],
  )
  if (!logo || !tex) return null
  const p = pathPoint(shape, 'N', 0.5, OUTER_D + 0.24)
  return (
    <mesh position={[p.x, 12.4, p.z]} rotation-y={Math.atan2(p.nx, p.nz)} raycast={noRaycast}>
      <planeGeometry args={[(11 * logo.naturalWidth) / logo.naturalHeight, 11]} />
      <meshBasicMaterial map={tex} transparent alphaTest={0.5} />
    </mesh>
  )
}

function RoofShell({ data }: { data: ReturnType<typeof buildRoofAndTrusses> }) {
  const clad = useCladding()
  const ribTex = useMemo(ribTexture, [])
  return (
    <>
      {/* roof deck, underside and bright yellow oculus fascia */}
      <mesh geometry={data.deck} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial map={ribTex} color={ROOF_SILVER} roughness={0.55} metalness={0.2} envMapIntensity={0.9} emissive={ROOF_SILVER} emissiveIntensity={0.07} side={2} {...clad({ bay: [4.8, 5], edge: 0.15 })} />
      </mesh>
      <mesh geometry={data.underside} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial map={ribTex} color={ROOF_UNDERSIDE} roughness={0.64} metalness={0.22} envMapIntensity={0.5} side={2} vertexColors {...clad({ bay: [4.8, 6], rib: 1.2 })} />
      </mesh>
      <mesh geometry={data.fascia} raycast={noRaycast}>
        <meshStandardMaterial color={TRUSS_YELLOW} roughness={0.42} metalness={0.25} side={2} {...clad({ bay: [3, 40], edge: 0.55, dark: [1.9], wear: 0.7 })} />
      </mesh>
    </>
  )
}

function Skybox({ data }: { data: ReturnType<typeof buildCentralSkybox> }) {
  const clad = useCladding()
  const skyboxGlassTex = useMemo(() => glassTexture(2.8), [])
  const mottoTex = useMemo(mottoTexture, [])
  return (
    <>
      {/* central stand 2-story glazed skybox building */}
      <Members matrices={data.plaster}>
        <meshStandardMaterial color={SKYBOX_PLASTER} roughness={0.88} envMapIntensity={0.4} {...clad({ world: true, bay: [3.6, 1.6], lip: true, scan: 0.4 })} />
      </Members>
      <mesh geometry={data.glass} raycast={noRaycast}>
        <meshStandardMaterial color="#0d1218" roughness={0.16} metalness={0.5} emissive="#ffffff" {...MIRROR} emissiveMap={skyboxGlassTex} emissiveIntensity={0.65} envMapIntensity={0.8} side={2} />
      </mesh>
      <mesh geometry={data.railing} raycast={noRaycast}>
        <meshStandardMaterial color="#a9d2dc" roughness={0.08} metalness={0.2} transparent opacity={0.22} depthWrite={false} side={2} />
      </mesh>
      <mesh position={[0, 19.62, data.mottoZ]} raycast={noRaycast}>
        <planeGeometry args={[40, 1]} />
        <meshStandardMaterial map={mottoTex} transparent alphaTest={0.05} emissive="#e8991c" emissiveMap={mottoTex} emissiveIntensity={0.14} roughness={0.45} metalness={0.2} />
      </mesh>
    </>
  )
}

function Exterior({ data }: { data: ReturnType<typeof buildExterior> }) {
  const clad = useCladding()
  const paved = useCladding('paving')
  const groundGlassTex = useMemo(() => glassTexture(5.2), [])
  const bayTex = useMemo(bayTexture, [])
  const louverTex = useMemo(silverLouverTexture, [])
  return (
    <>
      {/* closed exterior concrete core, gallery slabs, concourse bays & street facade */}
      <mesh geometry={data.coreWall} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color={CONCRETE_CORE} roughness={0.92} envMapIntensity={0.35} side={2} {...clad({ bay: [4.8, 3.3], scan: 0.5 })} />
      </mesh>
      <mesh geometry={data.gallerySlabs} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#b4b4ad" roughness={0.95} side={2} {...paved({ world: true, bay: [6, 6] })} />
      </mesh>
      <mesh geometry={data.bayWall} raycast={noRaycast}>
        <meshStandardMaterial map={bayTex} roughness={0.85} emissive="#ffffff" emissiveMap={bayTex} emissiveIntensity={0.16} side={2} />
      </mesh>
      <mesh geometry={data.groundBays} raycast={noRaycast}>
        <meshStandardMaterial color="#8d929a" roughness={0.7} metalness={0.2} emissive="#8d929a" emissiveIntensity={0.08} side={2} />
      </mesh>
      <mesh geometry={data.atriumGlass} raycast={noRaycast}>
        <meshStandardMaterial color="#5a7694" roughness={0.1} metalness={0.6} emissive="#41607f" emissiveIntensity={0.55} envMapIntensity={1.6} side={2} />
      </mesh>
      <mesh geometry={data.louverWall} raycast={noRaycast}>
        <meshStandardMaterial map={louverTex} color={LAMELLA_SILVER} roughness={0.5} metalness={0.25} envMapIntensity={1} emissive={LAMELLA_SILVER} emissiveMap={louverTex} emissiveIntensity={0.34} side={2} {...clad({ bay: [6.4, 5], dark: [0], scan: 0.6 })} />
      </mesh>
      <mesh geometry={data.nGroundGlass} raycast={noRaycast}>
        <meshStandardMaterial color="#0d1218" roughness={0.18} metalness={0.5} emissive="#ffffff" {...MIRROR} emissiveMap={groundGlassTex} emissiveIntensity={0.64} envMapIntensity={0.8} side={2} />
      </mesh>
      <mesh geometry={data.nSoffit} raycast={noRaycast}>
        <meshStandardMaterial color="#2a2d32" roughness={0.78} emissive={GOLD_GLOW} emissiveIntensity={0.14} side={2} {...clad({ world: true, bay: [2.4, 2.4] })} />
      </mesh>
    </>
  )
}

export function HristoBotev() {
  const roofData = useMemo(buildRoofAndTrusses, [])
  const skybox = useMemo(buildCentralSkybox, [])
  const exterior = useMemo(buildExterior, [])

  const allYellowTubes = useMemo(
    () => [...roofData.yellowTubes, ...exterior.yellowTubes],
    [roofData.yellowTubes, exterior.yellowTubes],
  )
  const allDarkMetal = useMemo(
    () => [...roofData.darkSteel, ...skybox.darkMetal, ...exterior.darkMetal],
    [roofData.darkSteel, skybox.darkMetal, exterior.darkMetal],
  )

  return (
    <group>
      <Surroundings reach={26.5} glow={GOLD_GLOW} paved={14} />

      <RoofShell data={roofData} />

      {/* yellow tubular steel space-frame trusses, corner video frames & exterior X-bracing */}
      <Members matrices={allYellowTubes} tube>
        <meshStandardMaterial color={TRUSS_YELLOW} roughness={0.4} metalness={0.2} envMapIntensity={0.8} emissive={TRUSS_YELLOW} emissiveIntensity={0.16} />
      </Members>
      <Members matrices={allDarkMetal}>
        <meshStandardMaterial color="#2c333c" roughness={0.5} metalness={0.4} />
      </Members>
      <Members matrices={roofData.housings}>
        <meshStandardMaterial color="#2a313b" roughness={0.58} metalness={0.32} />
      </Members>
      <LampBank matrices={roofData.lamps} />

      <Skybox data={skybox} />
      <Exterior data={exterior} />

      <FacadeCrest />
    </group>
  )
}

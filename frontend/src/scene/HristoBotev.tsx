import { useMemo } from 'react'
import { ClampToEdgeWrapping } from 'three'
import { pathPoint } from '../stadium/geometry'
import { stadium } from '../store'
import { noRaycast } from './band'
import { crestTexture, glassTexture, paint, ribTexture } from './canvasTextures'
import { buildExterior } from './hristoBotevExterior'
import { buildRoofAndTrusses } from './hristoBotevRoof'
import { OUTER_D } from './hristoBotevShared'
import { buildCentralSkybox } from './hristoBotevSkybox'
import { Members } from './Members'
import { Surroundings } from './Surroundings'
import { useCrest } from './useCrest'

const { shape } = stadium

const TRUSS_YELLOW = '#e0ac18'
const ROOF_SLATE = '#3d4752'
const ROOF_UNDERSIDE = '#b4babf'
const CONCRETE_CORE = '#6e726e'
const SKYBOX_PLASTER = '#c6c4bc'
const LAMELLA_SILVER = '#9ba1a8'
const GOLD_GLOW = '#e8a820'

/** vertical warm golden-amber uplight gradient for the concourse gallery bays behind the yellow X-braces */
function uplightTexture() {
  const t = paint(256, 256, (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#080502'
    g.fillRect(0, 0, w, h)
    // two concourse tiers in one vertical repeat
    for (const [y0, y1] of [[0, h * 0.5], [h * 0.5, h]]) {
      const grad = g.createLinearGradient(0, y1, 0, y0)
      grad.addColorStop(0, 'rgba(255, 198, 72, 0.95)')
      grad.addColorStop(0.28, 'rgba(232, 168, 32, 0.65)')
      grad.addColorStop(0.7, 'rgba(130, 82, 18, 0.28)')
      grad.addColorStop(1, 'rgba(30, 18, 6, 0.08)')
      g.fillStyle = grad
      g.fillRect(0, y0 + 4, w, y1 - y0 - 8)
    }
    // subtle vertical structural bay shadows
    for (let k = 0; k < 4; k++) {
      const x = (k * w) / 4
      g.fillStyle = 'rgba(0, 0, 0, 0.42)'
      g.fillRect(x, 0, 10, h)
    }
  })
  t.repeat.set(1 / 26, 1 / 15.6)
  return t
}

/** horizontal silver-grey metal louver slats for the central stand street facade */
function silverLouverTexture() {
  const slats = 8
  const sh = 32
  const t = paint(128, slats * sh, (g) => {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#1b2028'
    g.fillRect(0, 0, w, h)
    for (let k = 0; k < slats; k++) {
      const y = k * sh
      const grad = g.createLinearGradient(0, y, 0, y + 21)
      grad.addColorStop(0, '#cfd5dc')
      grad.addColorStop(0.35, '#a4abb4')
      grad.addColorStop(0.85, '#737a84')
      grad.addColorStop(1, '#4c525c')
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

/** golden-yellow frieze lettering on the central stand skybox building */
function mottoTexture() {
  const t = paint(2048, 128, (g) => {
    const { width: w, height: h } = g.canvas
    g.clearRect(0, 0, w, h)
    g.font = '800 84px Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const text = 'К Р А С О Т А     В Я Р А     Б О Р Б А'
    g.fillStyle = 'rgba(24, 18, 8, 0.55)'
    g.fillText(text, w / 2 + 3, h / 2 + 5)
    g.fillStyle = '#e6b31e'
    g.fillText(text, w / 2, h / 2 + 2)
  })
  t.wrapS = ClampToEdgeWrapping
  t.wrapT = ClampToEdgeWrapping
  return t
}

/** giant Botev Plovdiv crest centered on the Central Stand street-front glass atrium */
function FacadeCrest() {
  const logo = useCrest()
  const tex = useMemo(() => logo && crestTexture(logo, TRUSS_YELLOW), [logo])
  if (!tex) return null
  const p = pathPoint(shape, 'N', 0.5, OUTER_D + 0.24)
  return (
    <mesh position={[p.x, 12.6, p.z]} rotation-y={Math.atan2(p.nx, p.nz)} raycast={noRaycast}>
      <circleGeometry args={[4.8, 48]} />
      <meshBasicMaterial map={tex} color={[1.1, 1.1, 1.1]} />
    </mesh>
  )
}

function RoofShell({ data }: { data: ReturnType<typeof buildRoofAndTrusses> }) {
  const ribTex = useMemo(ribTexture, [])
  return (
    <>
      {/* roof deck, underside and bright yellow oculus fascia */}
      <mesh geometry={data.deck} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial map={ribTex} color={ROOF_SLATE} roughness={0.68} metalness={0.22} envMapIntensity={0.55} side={2} />
      </mesh>
      <mesh geometry={data.underside} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial map={ribTex} color={ROOF_UNDERSIDE} roughness={0.7} metalness={0.18} envMapIntensity={0.5} side={2} />
      </mesh>
      <mesh geometry={data.fascia} raycast={noRaycast}>
        <meshStandardMaterial color={TRUSS_YELLOW} roughness={0.42} metalness={0.25} side={2} />
      </mesh>
    </>
  )
}

function Skybox({ data }: { data: ReturnType<typeof buildCentralSkybox> }) {
  const skyboxGlassTex = useMemo(() => glassTexture(2.8), [])
  const mottoTex = useMemo(mottoTexture, [])
  return (
    <>
      {/* central stand 2-story glazed skybox building */}
      <Members matrices={data.plaster}>
        <meshStandardMaterial color={SKYBOX_PLASTER} roughness={0.88} envMapIntensity={0.4} />
      </Members>
      <mesh geometry={data.glass} raycast={noRaycast}>
        <meshStandardMaterial color="#0d1218" roughness={0.16} metalness={0.5} emissive="#ffffff" emissiveMap={skyboxGlassTex} emissiveIntensity={0.65} envMapIntensity={0.8} side={2} />
      </mesh>
      <mesh geometry={data.railing} raycast={noRaycast}>
        <meshStandardMaterial color="#a9d2dc" roughness={0.08} metalness={0.2} transparent opacity={0.22} depthWrite={false} side={2} />
      </mesh>
      <mesh position={[0, 15.85, data.mottoZ]} raycast={noRaycast}>
        <planeGeometry args={[68, 0.86]} />
        <meshStandardMaterial map={mottoTex} transparent alphaTest={0.05} emissive="#e6b31e" emissiveMap={mottoTex} emissiveIntensity={0.28} roughness={0.45} metalness={0.2} />
      </mesh>
    </>
  )
}

function Exterior({ data }: { data: ReturnType<typeof buildExterior> }) {
  const atriumGlassTex = useMemo(() => glassTexture(15), [])
  const groundGlassTex = useMemo(() => glassTexture(5.2), [])
  const uplightTex = useMemo(uplightTexture, [])
  const louverTex = useMemo(silverLouverTexture, [])
  return (
    <>
      {/* closed exterior concrete core, gallery slabs, golden night uplight bays & street facade */}
      <mesh geometry={data.coreWall} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color={CONCRETE_CORE} roughness={0.92} envMapIntensity={0.35} side={2} />
      </mesh>
      <mesh geometry={data.gallerySlabs} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#5e6360" roughness={0.9} side={2} />
      </mesh>
      <mesh geometry={data.uplightWall} raycast={noRaycast}>
        <meshStandardMaterial color="#26282a" roughness={0.85} emissive={GOLD_GLOW} emissiveMap={uplightTex} emissiveIntensity={0.85} side={2} />
      </mesh>
      <mesh geometry={data.groundBays} raycast={noRaycast}>
        <meshStandardMaterial color="#14171c" roughness={0.85} emissive={GOLD_GLOW} emissiveIntensity={0.08} side={2} />
      </mesh>
      <mesh geometry={data.atriumGlass} raycast={noRaycast}>
        <meshStandardMaterial color="#0d141d" roughness={0.16} metalness={0.55} emissive="#ffffff" emissiveMap={atriumGlassTex} emissiveIntensity={0.55} envMapIntensity={0.85} side={2} />
      </mesh>
      <mesh geometry={data.louverWall} raycast={noRaycast}>
        <meshStandardMaterial map={louverTex} color={LAMELLA_SILVER} roughness={0.48} metalness={0.42} envMapIntensity={0.75} side={2} />
      </mesh>
      <mesh geometry={data.nGroundGlass} raycast={noRaycast}>
        <meshStandardMaterial color="#0d1218" roughness={0.18} metalness={0.5} emissive="#ffffff" emissiveMap={groundGlassTex} emissiveIntensity={0.95} envMapIntensity={0.8} side={2} />
      </mesh>
      <mesh geometry={data.nSoffit} raycast={noRaycast}>
        <meshStandardMaterial color="#2a2d32" roughness={0.78} emissive={GOLD_GLOW} emissiveIntensity={0.14} side={2} />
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
      <Surroundings reach={26.5} glow={GOLD_GLOW} />

      <RoofShell data={roofData} />

      {/* yellow tubular steel space-frame trusses, corner video frames & exterior X-bracing */}
      <Members matrices={allYellowTubes} tube>
        <meshStandardMaterial color={TRUSS_YELLOW} roughness={0.4} metalness={0.32} envMapIntensity={0.7} />
      </Members>
      <Members matrices={allDarkMetal}>
        <meshStandardMaterial color="#2c333c" roughness={0.5} metalness={0.4} />
      </Members>
      <Members matrices={roofData.housings}>
        <meshStandardMaterial color="#2a313b" roughness={0.58} metalness={0.32} />
      </Members>
      <Members matrices={roofData.lamps}>
        <meshBasicMaterial color={[5.2, 5.6, 6.4]} toneMapped={false} />
      </Members>

      <Skybox data={skybox} />
      <Exterior data={exterior} />

      <FacadeCrest />
    </group>
  )
}

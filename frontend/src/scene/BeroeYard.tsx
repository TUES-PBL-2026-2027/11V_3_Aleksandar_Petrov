import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute } from 'three'
import { noRaycast } from './band'
import { buildEnd, SCOREBOARD } from './beroeYardEnd'
import { buildLow } from './beroeYardLow'
import { buildRing } from './beroeYardRing'
import { boardTexture, graffitiTexture, greenFenceTexture, rustyFenceTexture } from './beroeYardTex'
import { buildTrack } from './beroeYardTrack'
import { useGrain } from './grain'
import { GroundPaint } from './GroundPaint'
import { Solid } from './LautaMainSolid'
import { clubBag } from './minyorClubKit'
import { preloadSurface, useSurface } from './surfaces'
import { preloadPicture, useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'

preloadSurface('rubber')
preloadPicture('/assets/textures/beroe-graffiti.webp')

const FLAT: Record<string, string> = {
  concrete: '#b4ada0',
  bareConcrete: '#56544e',
  plaster: '#b0aba0',
  stone: '#807667',
  stoneDark: '#635a4d',
  white: '#e4e6e0',
  dark: '#16191c',
  greenSteel: '#23734a',
  sheetGreen: '#196d45',
  chairGreen: '#1e8a52',
  roofTeal: '#3b8c74',
  paleSteel: '#b4b8b4',
  rustySteel: '#8d867a',
  darkSteel: '#3a3e44',
  vaultGreen: '#1b8a6b',
  joint: '#777164',
  // painted ground markings (merged into one vertex-coloured layer)
  eastGrass: '#4a7a34',
  kerb: '#d2cec2',
  sand: '#c7a474',
  water: '#2b6f6a',
  concretePad: '#d9d6cc',
  line: '#eceae2',
}
const PAINTED = ['eastGrass', 'kerb', 'sand', 'water', 'concretePad', 'line']
const SOLID_NAMES = Object.keys(FLAT).filter((n) => !PAINTED.includes(n))


function build() {
  const bag = clubBag()
  buildTrack(bag)
  buildRing(bag)
  buildEnd(bag)
  buildLow(bag)

  const paintVertex = (names: string[]) => names.flatMap((name) => (bag.pieces[name] ?? []).map((g) => {
    const { r, g: green, b } = new Color(FLAT[name])
    const n = g.getAttribute('position').count
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      arr[i * 3] = r
      arr[i * 3 + 1] = green
      arr[i * 3 + 2] = b
    }
    return g.setAttribute('color', new Float32BufferAttribute(arr, 3))
  }))

  return {
    asphalt: [...(bag.pieces.pavement ?? []), ...(bag.pieces.asphalt ?? [])],
    beige: [...(bag.pieces.hallPaving ?? []), ...(bag.pieces.gravel ?? []), ...(bag.pieces.concreteSlope ?? [])],
    bank: bag.pieces.bank ?? [],
    greenRubber: bag.pieces.greenRubber ?? [],
    track: bag.pieces.track ?? [],
    painted: paintVertex(PAINTED),
    flat: paintVertex(SOLID_NAMES),
    glass: bag.pieces.glass ?? [],
    fence: bag.pieces.fence ?? [],
    rustyFence: bag.pieces.rustyFence ?? [],
    board: bag.pieces.board ?? [],
    graffiti: bag.pieces.graffiti ?? [],
  }
}

/** part 2 of „Берое“: track, ring walks/fences, sprint cut, east gate, scoreboard end, low side and outside ground */
export function BeroeYard() {
  const grain = useGrain()
  const g = useMemo(build, [])
  const crest = useCrest()
  const rubber = useSurface('rubber')
  const writing = useCrest('/assets/textures/beroe-graffiti.webp')
  const boards = useMemo(() => boardTexture(crest), [crest])
  const tex = useMemo(() => ({
    fence: greenFenceTexture(),
    rustyFence: rustyFenceTexture(),
  }), [])
  const graffiti = useMemo(() => graffitiTexture(writing), [writing])

  useEffect(() => () => boards.dispose(), [boards])
  useEffect(() => () => graffiti.dispose(), [graffiti])
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])

  // LED screen centered inside the right 63% (-z) half of the scoreboard
  const screenH = 5.6
  const screenW = 9.6
  const screen = useScoreScreen(screenW, screenH)
  const screenX = SCOREBOARD.x + SCOREBOARD.d / 2 - 0.24
  const screenY = SCOREBOARD.yBottom + SCOREBOARD.h / 2
  const screenZ = -3.95

  return <>
    <Solid pieces={g.asphalt}>
      <meshLambertMaterial color="#66676a" {...grain('asphalt')} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={g.beige}>
      <meshLambertMaterial color="#a79f8e" {...grain('concrete')} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
    </Solid>
    <Solid pieces={g.bank}>
      <meshLambertMaterial color="#4c6138" {...grain('grass')} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={g.greenRubber}>
      <meshLambertMaterial color="#2d7352" {...grain('rubber')} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-5} />
    </Solid>
    <Solid pieces={g.track} shadows="receive">
      <meshLambertMaterial map={rubber.map} normalMap={rubber.normalMap} normalScale={[0.25, 0.25]} color="#d27461" side={DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-10} />
    </Solid>
    <GroundPaint pieces={g.painted} lift={6} />
    <Solid pieces={g.flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.1} roughness={0.92} side={DoubleSide} {...grain('plaster', true)} />
    </Solid>
    <Solid pieces={g.glass}>
      <meshStandardMaterial color="#9bb2bd" emissive="#8c7548" emissiveIntensity={0.35} roughness={0.85} side={DoubleSide} />
    </Solid>
    <Solid pieces={g.fence}>
      <meshStandardMaterial map={tex.fence} emissive="#ffffff" emissiveMap={tex.fence} emissiveIntensity={0.12} transparent alphaTest={0.08} depthWrite={false} side={DoubleSide} />
    </Solid>
    <Solid pieces={g.rustyFence}>
      <meshStandardMaterial map={tex.rustyFence} emissive="#ffffff" emissiveMap={tex.rustyFence} emissiveIntensity={0.12} transparent alphaTest={0.08} depthWrite={false} side={DoubleSide} />
    </Solid>
    <Solid pieces={g.board}>
      <meshStandardMaterial map={boards} emissive="#ffffff" emissiveMap={boards} emissiveIntensity={0.2} roughness={0.86} side={DoubleSide} />
    </Solid>
    <Solid pieces={g.graffiti}>
      <meshStandardMaterial map={graffiti} emissive="#ffffff" emissiveMap={graffiti} emissiveIntensity={0.14} roughness={0.92} side={DoubleSide} />
    </Solid>
    <mesh position={[screenX, screenY, screenZ]} rotation-y={Math.PI / 2} raycast={noRaycast}>
      <planeGeometry args={[screenW, screenH]} />
      <meshBasicMaterial map={screen} color={SCREEN_GAIN} fog={false} />
    </mesh>
  </>
}

import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute, type WebGLProgramParametersWithUniforms } from 'three'
import { noRaycast } from './band'
import { buildEnd, SCOREBOARD } from './beroeYardEnd'
import { buildLow } from './beroeYardLow'
import { buildRing } from './beroeYardRing'
import { boardTexture, graffitiTexture, greenFenceTexture, rustyFenceTexture } from './beroeYardTex'
import { buildTrack } from './beroeYardTrack'
import { Solid } from './LautaMainSolid'
import { clubBag } from './minyorClubKit'
import { mottled } from './minyorClubTex'
import { useSurface } from './surfaces'
import { useCrest } from './useCrest'
import { useScoreScreen } from './useScoreScreen'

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

/** soft self-illumination so outer walls and slopes stay readable at dusk */
const selfLit = (shader: WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;',
  )
}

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
  const g = useMemo(build, [])
  const crest = useCrest()
  const screen = useScoreScreen()
  const rubber = useSurface('rubber')
  const boards = useMemo(() => boardTexture(crest), [crest])
  const tex = useMemo(() => ({
    asphalt: mottled('#66686c', ['#57595e', '#79797e', '#605f5b'], 540, 38, 19),
    beige: mottled('#ada594', ['#968e7d', '#beb6a5', '#8c8373'], 680, 36, 23),
    bank: mottled('#456134', ['#364d28', '#5e7343', '#6b6550'], 780, 32, 29),
    greenRubber: mottled('#2d7553', ['#235e42', '#3a8660', '#2b6a4d'], 520, 34, 31),
    fence: greenFenceTexture(),
    rustyFence: rustyFenceTexture(),
    graffiti: graffitiTexture(),
  }), [])

  useEffect(() => () => boards.dispose(), [boards])
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])

  // LED screen centered inside the right 63% (-z) half of the scoreboard, exact 768:448 aspect ratio
  const screenH = 5.6
  const screenW = screenH * (768 / 448)
  const screenX = SCOREBOARD.x + SCOREBOARD.d / 2 - 0.24
  const screenY = SCOREBOARD.yBottom + SCOREBOARD.h / 2
  const screenZ = -3.95

  return <>
    <Solid pieces={g.asphalt}>
      <meshLambertMaterial map={tex.asphalt} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={g.beige}>
      <meshLambertMaterial map={tex.beige} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
    </Solid>
    <Solid pieces={g.bank}>
      <meshLambertMaterial map={tex.bank} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={g.greenRubber}>
      <meshLambertMaterial map={tex.greenRubber} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-5} />
    </Solid>
    <Solid pieces={g.track} shadows>
      <meshLambertMaterial map={rubber.map} normalMap={rubber.normalMap} normalScale={[0.25, 0.25]} color="#d27461" side={DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-10} />
    </Solid>
    <Solid pieces={g.painted}>
      <meshLambertMaterial vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-24} />
    </Solid>
    <Solid pieces={g.flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.1} roughness={0.92} side={DoubleSide} onBeforeCompile={selfLit} />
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
      <meshStandardMaterial map={tex.graffiti} emissive="#ffffff" emissiveMap={tex.graffiti} emissiveIntensity={0.14} roughness={0.92} side={DoubleSide} />
    </Solid>
    <mesh position={[screenX, screenY, screenZ]} rotation-y={Math.PI / 2} raycast={noRaycast}>
      <planeGeometry args={[screenW, screenH]} />
      <meshBasicMaterial map={screen} fog={false} />
    </mesh>
  </>
}

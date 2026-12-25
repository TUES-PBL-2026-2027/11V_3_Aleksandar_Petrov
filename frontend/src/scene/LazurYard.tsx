import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute, type WebGLProgramParametersWithUniforms } from 'three'
import { noRaycast } from './band'
import { Solid } from './LautaMainSolid'
import { buildCurves } from './lazurYardCurves'
import { buildGround } from './lazurYardGround'
import { clubBag } from './minyorClubKit'
import { buildOuter } from './lazurYardOuter'
import { boardTexture, fenceTexture } from './lazurYardTex'
import { mottled } from './minyorClubTex'
import { useCrest } from './useCrest'
import { useScoreScreen } from './useScoreScreen'

// everything plain is one mesh, coloured by vertex
const FLAT: Record<string, string> = {
  cream: '#e6dcc4', trim: '#cfc8b6', walk: '#a9a498', white: '#e8e8e2', dark: '#20242a',
  kerb: '#cbc6b6', line: '#d6d3ca', mat: '#2f7445', sand: '#b78a52', frame: '#2259a6',
  seat: '#2f6fc0', paint: '#2a67ab', barrier: '#2f7fc4', canopy: '#4f8fc8', yellow: '#dcbc48',
  green: '#6f9c7c', faded: '#cbd6c6', foot: '#7d786c', red: '#a8342c', steel: '#777b80',
}
/** each colour glows a little as itself, so that walls stay cream at dusk */
const selfLit = (shader: WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
}
// bottom to top: each is pulled a little closer than the one below it, so they never flicker from far away
const GROUNDS = ['pavement', 'bank', 'gravel', 'strip', 'asphalt', 'turf'] as const
const PAINTED = ['kerb', 'sand', 'mat', 'line']

function build() {
  const bag = clubBag()
  buildGround(bag)
  buildCurves(bag)
  buildOuter(bag)
  const coloured = (names: string[]) => names.flatMap((name) => (bag.pieces[name] ?? []).map((g) => {
    const { r, g: green, b } = new Color(FLAT[name])
    const count = g.getAttribute('position').count
    return g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, green, b]).flat(), 3))
  }))
  return { pieces: bag.pieces, painted: coloured(PAINTED), flat: coloured(Object.keys(FLAT).filter((name) => !PAINTED.includes(name))) }
}

/** the curves, the gate, the scoreboard, the ramps and the ground */
export function LazurYard() {
  const { pieces, painted, flat } = useMemo(build, [])
  const crest = useCrest()
  const screen = useScoreScreen(6.9, 4.9)
  const boards = useMemo(() => boardTexture(crest), [crest])
  const tex = useMemo(() => ({
    fence: fenceTexture(),
    strip: mottled('#c4574c', ['#8f3836', '#a84640', '#d0705f'], 420, 34, 31),
    gravel: mottled('#a5a295', ['#83837a', '#b9b4a4', '#6c8048', '#8a915e'], 1700, 17, 37),
    asphalt: mottled('#7d7d80', ['#6c6d72', '#919094', '#76736e'], 500, 40, 41),
    pavement: mottled('#77767a', ['#65646a', '#8a8884'], 600, 34, 43),
    turf: mottled('#6a9060', ['#5a8058', '#7a9c6a', '#8a9a72'], 500, 46, 47),
    bank: mottled('#64843f', ['#4c6c2c', '#86945a', '#948a6a'], 900, 30, 53),
  }), [])
  useEffect(() => () => boards.dispose(), [boards])
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])

  return <>
    {GROUNDS.map((name, i) => (
      <Solid key={name} pieces={pieces[name]}>
        <meshLambertMaterial map={tex[name]} side={DoubleSide} polygonOffset polygonOffsetFactor={-1 - i} polygonOffsetUnits={-2 - 4 * i} />
      </Solid>
    ))}
    <Solid pieces={painted}>
      <meshLambertMaterial vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-8} polygonOffsetUnits={-30} />
    </Solid>
    <Solid pieces={flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.12} roughness={0.9} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>
    <Solid pieces={pieces.glass}>
      <meshStandardMaterial color="#8fa6b0" emissive="#6b5a3c" emissiveIntensity={0.3} roughness={0.9} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.clear}>
      <meshStandardMaterial color="#b9dcf2" transparent opacity={0.32} depthWrite={false} roughness={0.3} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.fence}>
      <meshStandardMaterial map={tex.fence} emissive="#ffffff" emissiveMap={tex.fence} emissiveIntensity={0.14} transparent alphaTest={0.08} depthWrite={false} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.board}>
      <meshStandardMaterial map={boards} emissive="#ffffff" emissiveMap={boards} emissiveIntensity={0.2} roughness={0.85} side={DoubleSide} />
    </Solid>
    <mesh position={[-108.13, 14.4, 3]} rotation-y={Math.PI / 2} raycast={noRaycast}>
      <planeGeometry args={[6.9, 4.9]} />
      <meshBasicMaterial map={screen} fog={false} />
    </mesh>
  </>
}

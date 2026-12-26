import { useEffect, useMemo } from 'react'
import { type Texture, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { noRaycast } from './band'
import { meshTexture, ribTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { GROUND_GRAIN, useGrain } from './grain'
import { GroundPaint } from './GroundPaint'
import { Members } from './Members'
import { backTexture, boardTexture, familyTexture, fasciaTexture, tarpTexture } from './spartakFarArt'
import { ROOF, backBanner, buildCanopy } from './spartakFarCanopy'
import { buildFront } from './spartakFarFront'
import { buildGround } from './spartakFarGround'
import { farBag } from './spartakFarKit'
import { buildOuter } from './spartakFarOuter'
import { TARP, TUNNEL, buildSteps, nosing } from './spartakFarSteps'
import { GRASS } from './spartakMainKit'
import { useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'

// colour, and the share of it given back as light in place of floodlight bounce
const FLAT: Record<string, [color: string, glow: number]> = {
  white: ['#d9dde0', 0.14], blue: ['#1d4ed8', 0.16], yellow: ['#d8b818', 0.16], dark: ['#3a3d42', 0.05], black: ['#08090b', 0],
  lane: ['#b9929a', 0.05], marking: ['#e2e4e6', 0.1], sand: ['#c6bb9c', 0.04], turf: ['#3f7d36', 0.08], cage: ['#22488a', 0.2],
  boardBack: ['#c4c8cc', 0.08], frame: ['#1d4e9e', 0.2], roofTop: ['#65636d', 0.16], soffit: ['#3a3d42', 0.14], roofSteel: ['#5d636d', 0.12],
  sheet: ['#8d8c88', 0.08], sheetGrey: ['#9da1a6', 0.08], cabin: ['#dfe3e6', 0.14], bank: GRASS,
}
// the same Concrete034 as the stands, tinted
const CONCRETE: Record<string, string> = {
  concrete: '#b8b4ac', paintBlue: '#2c66c8', paintWhite: '#e8ecf2', pale: '#d2cfc6', edge: '#e4e1d8',
}
/** pulls a layer towards the camera by `steps` depth units */
const over = (steps: number) => ({ polygonOffset: true, polygonOffsetFactor: -steps, polygonOffsetUnits: -steps })
const SCREEN = { w: 5.2, h: 3.5, bottom: 4.3, in: 0.5 }

function build() {
  const bag = farBag()
  buildGround(bag)
  buildFront(bag)
  buildCanopy(bag)
  const backWidth = backBanner(bag)
  buildSteps(bag)
  buildOuter(bag)
  const { lane, marking, ...rest } = bag.shells
  const paint = { lane, marking }
  const shells = Object.fromEntries(Object.entries(rest).map(([name, list]) => [name, mergeGeometries(list)]))
  return { boxes: bag.boxes, shells, paint, backWidth }
}

/** the ground inside the bowl, the front wall and fences, „Козирката“, the unsold steps, the scoreboard and the visitors' end */
export function SpartakFar() {
  const grain = useGrain()
  const { boxes, shells, paint, backWidth } = useMemo(build, [])
  useEffect(() => () => Object.values(shells).forEach((g) => g.dispose()), [shells])
  const concrete = useConcrete()
  const crest = useCrest()
  const scoreMap = useScoreScreen(SCREEN.w, SCREEN.h)
  const textures = useMemo(() => {
    const tarpHeight = Math.hypot(TARP.d1 - TARP.d0, nosing(TARP.d1) - nosing(TARP.d0))
    const rad = Math.PI / 180
    const tarpWidth = (TARP.to - TARP.from) * rad * (48.95 + 4.1 + TARP.d0)
    const mesh = meshTexture()
    const rib = ribTexture()
    rib.repeat.set(1 / 0.45, 1 / 3)
    const maps: Record<string, Texture> = {
      boards: boardTexture(crest), fascia: fasciaTexture(crest, ROOF.x1 - ROOF.x0, ROOF.fascia), family: familyTexture(crest),
      breath: backTexture(crest, backWidth, 1.3), tarp: tarpTexture(tarpWidth, tarpHeight), rib, mesh,
    }
    return maps
  }, [crest, backWidth])
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures])
  const normalScale = useMemo(() => new Vector2(0.5, 0.5), [])

  const material = (name: string) => {
    if (name in CONCRETE) return <meshLambertMaterial {...concrete.maps} normalScale={normalScale} color={CONCRETE[name]} side={2} />
    if (name === 'steps') return <meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors side={2} />
    // the ground layers are millimetres apart, too little to sort from far away
    if (name === 'sand' || name === 'turf') return <meshLambertMaterial color={FLAT[name][0]} emissive={FLAT[name][0]} emissiveIntensity={FLAT[name][1]} {...grain(GROUND_GRAIN[name])} {...over(2)} />
    if (name === 'earth' || name === 'bankEarth') return <meshLambertMaterial color="#8b7f69" {...grain('earth')} side={2} />
    if (name === 'track') return <meshLambertMaterial color="#8d3440" emissive="#7a2b37" emissiveIntensity={0.3} {...grain('rubber')} {...over(2)} />
    if (name === 'glass') return <meshStandardMaterial color="#c9dcea" roughness={0.3} transparent opacity={0.18} depthWrite={false} side={2} />
    if (name === 'cageMesh' || name === 'outerMesh') {
      return <meshStandardMaterial map={textures.mesh} color="#3a67b8" emissive="#22488a" emissiveIntensity={0.3} transparent opacity={0.75} depthWrite={false} side={2} />
    }
    const map = textures[name]
    if (map) return <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.2} roughness={0.8} side={2} />
    const [color, glow] = FLAT[name]
    const ribbed = name === 'roofTop' || name === 'sheet' || name === 'sheetGrey' || name === 'soffit'
    return <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.85} map={ribbed ? textures.rib : null} {...grain(GROUND_GRAIN[name] ?? 'plaster')} side={2} />
  }

  const out = (TUNNEL.facing * Math.PI) / 180
  const screen: [number, number, number] = [TUNNEL.x + Math.cos(out) * SCREEN.in, SCREEN.bottom + SCREEN.h / 2, TUNNEL.z + Math.sin(out) * SCREEN.in]
  const turn = Math.atan2(-screen[0], -screen[2])

  return <>
    {Object.entries(paint).map(([name, pieces]) => <GroundPaint key={name} pieces={pieces} lift={4} color={FLAT[name][0]} />)}
    {Object.entries(shells).map(([name, geometry]) => (
      <mesh key={name} geometry={geometry} raycast={noRaycast}>{material(name)}</mesh>
    ))}
    {Object.entries(boxes).map(([name, matrices]) => <Members key={name} matrices={matrices}>{material(name)}</Members>)}
    <group position={screen} rotation-y={turn}>
      <mesh position-z={-0.1} raycast={noRaycast}>
        <boxGeometry args={[SCREEN.w + 0.2, SCREEN.h + 0.2, 0.18]} />
        <meshStandardMaterial color="#0b0c0f" roughness={0.8} />
      </mesh>
      <mesh raycast={noRaycast}>
        <planeGeometry args={[SCREEN.w, SCREEN.h]} />
        <meshBasicMaterial map={scoreMap} color={SCREEN_GAIN} fog={false} />
      </mesh>
      {[-1.8, 1.8].map((x) => (
        <mesh key={x} position={[x, -SCREEN.h / 2 - 0.35, -0.2]} raycast={noRaycast}>
          <boxGeometry args={[0.16, 0.7, 0.16]} />
          <meshStandardMaterial color="#3a3d42" roughness={0.8} />
        </mesh>
      ))}
    </group>
  </>
}

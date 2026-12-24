import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute, type WebGLProgramParametersWithUniforms } from 'three'
import { BOARD } from '../demo/ivaylo'
import { noRaycast } from './band'
import { useConcrete } from './concrete'
import { LampBank } from './Floodlights'
import { yardBag } from './ivayloYardKit'
import { buildOuter } from './ivayloYardOuter'
import { buildSides } from './ivayloYardSides'
import { buildSouth } from './ivayloYardSouth'
import { buildBenches, buildFront } from './ivayloYardStands'
import { groundTexture, panelTexture } from './ivayloYardTex'
import { buildTrack } from './ivayloYardTrack'
import { Solid } from './LautaMainSolid'
import { useSurface } from './surfaces'
import { useCrest } from './useCrest'
import { useScoreScreen } from './useScoreScreen'

/** each colour glows a little as itself, so that outer walls never turn black at dusk */
const selfLit = (shader: WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
}

/** one list per material, each piece carrying its colour by vertex */
function build() {
  const bag = yardBag()
  buildTrack(bag)
  buildFront(bag)
  buildBenches(bag)
  buildSouth(bag)
  buildSides(bag)
  const lamps = buildOuter(bag)
  const pieces: Record<string, (typeof bag.pieces)[string]> = {}
  for (const [key, list] of Object.entries(bag.pieces)) {
    const [name, hex = '#ffffff'] = key.split('|')
    const { r, g, b } = new Color(hex)
    for (const piece of list) {
      const count = piece.getAttribute('position').count
      piece.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3))
      ;(pieces[name] ??= []).push(piece)
    }
  }
  return { pieces, lamps }
}

/** the track, front walls, benches, south buildings, west and east sides, shelters, masts and ground */
export function IvayloYard() {
  const { pieces, lamps } = useMemo(build, [])
  const crest = useCrest()
  const screen = useScoreScreen(BOARD.width, BOARD.height)
  const rubber = useSurface('rubber')
  const { maps } = useConcrete()
  const panels = useMemo(() => panelTexture(crest), [crest])
  const ground = useMemo(groundTexture, [])
  useEffect(() => () => panels.dispose(), [panels])
  useEffect(() => () => ground.dispose(), [ground])

  return <>
    <Solid pieces={pieces.land}>
      <meshLambertMaterial map={ground} vertexColors side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.track} shadows>
      <meshLambertMaterial normalMap={rubber.normalMap} normalScale={[0.25, 0.25]} vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-6} />
    </Solid>
    <Solid pieces={pieces.mark}>
      <meshLambertMaterial vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-5} polygonOffsetUnits={-20} />
    </Solid>
    <Solid pieces={pieces.concrete}>
      <meshStandardMaterial {...maps} vertexColors emissive="#3a3832" emissiveIntensity={0.3} roughness={0.96} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.12} roughness={0.9} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>
    <Solid pieces={pieces.glass}>
      <meshStandardMaterial color="#27313f" emissive="#3a3040" emissiveIntensity={0.45} roughness={0.35} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.clear}>
      <meshStandardMaterial color="#b9d4f2" transparent opacity={0.3} depthWrite={false} roughness={0.3} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.panel}>
      <meshStandardMaterial map={panels} emissive="#ffffff" emissiveMap={panels} emissiveIntensity={0.2} roughness={0.85} side={DoubleSide} />
    </Solid>
    <LampBank matrices={lamps} mast />
    <mesh position={[BOARD.x, BOARD.y, BOARD.z]} rotation-y={Math.PI} raycast={noRaycast}>
      <planeGeometry args={[BOARD.width, BOARD.height]} />
      <meshBasicMaterial map={screen} fog={false} />
    </mesh>
  </>
}

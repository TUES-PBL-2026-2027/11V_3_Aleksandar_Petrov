import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute, type WebGLProgramParametersWithUniforms } from 'three'
import { noRaycast } from './band'
import { useConcrete } from './concrete'
import { LampBank } from './Floodlights'
import { GRASS_NORMAL_SCALE, useGrass } from './grass'
import { Solid } from './LautaMainSolid'
import { clubBag } from './minyorClubKit'
import { mottled } from './minyorClubTex'
import { useSurface } from './surfaces'
import { useCrest } from './useCrest'
import { useScoreScreen } from './useScoreScreen'
import { buildBowl } from './ardaYardBowl'
import { BOARD, LANE_W, LANES, R_IN, TRK_CZ, TRK_N, TRK_S } from './ardaYardKit'
import { BOARD_CENTER_Y, BOARD_H, BOARD_ROT_Y, BOARD_W } from './ardaYardMasts'
import { buildOuter } from './ardaYardOuter'
import { barFenceTexture, boardTexture, endLawnTexture, wireMeshTexture } from './ardaYardTex'
import { buildTrack } from './ardaYardTrack'

const PAINTED: Record<string, string> = {
  kerb: '#e8e7df',
  techLine: '#d6d8d2',
  laneLine: '#5c6372',
  jumpBlue: '#2265c8',
  sand: '#ccb88f',
  concretePad: '#cbc6ba',
  pitDark: '#1b1e25',
}

const FLAT: Record<string, string> = {
  aisleYellow: '#f2bf26',
  beamLight: '#d8d4ca',
  fenceSteel: '#9ba3ac',
  lightSteel: '#c8cfd6',
  darkSteel: '#2c323b',
  boardFrame: '#283242',
  panelBack: '#8f969e',
  pitWhite: '#e6e8ea',
  seatWhite: '#edf0f2',
  cabinWhite: '#e5e7e4',
  cabinRoof: '#c8cdd2',
  poleSteel: '#aeb6bd',
  mastSteel: '#8d969e',
  lampHousing: '#555d66',
}

const BARS: Record<string, string> = {
  barsDark: '#303640',
}

/** each colour glows gently as itself so outer walls, masts and stairs read cleanly at dusk */
const selfLit = (shader: WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;',
  )
}

/** subtle lane wear across the black-blue running track */
const addTrackWear = (shader: WebGLProgramParametersWithUniforms) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vTrack;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTrack = position.xz;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vTrack;')
    .replace('#include <map_fragment>', `
      #include <map_fragment>
      {
        float cx = clamp(vTrack.x, ${TRK_S.toFixed(2)}, ${TRK_N.toFixed(2)});
        float r = length(vec2(vTrack.x - cx, vTrack.y - ${TRK_CZ.toFixed(2)})) - ${R_IN.toFixed(2)};
        float lanes = step(0.0, r) * step(r, ${(LANES * LANE_W).toFixed(2)});
        float fade = 1.0 - smoothstep(0.25, 0.7, fwidth(r));
        float wear = pow(0.5 - 0.5 * cos(r * ${((2 * Math.PI) / LANE_W).toFixed(4)}), 2.0) * fade;
        diffuseColor.rgb *= 1.0 + lanes * wear * 0.3;
      }
    `)
}

function build() {
  const bag = clubBag()
  buildTrack(bag)
  buildBowl(bag)
  const lamps = buildOuter(bag)

  const tint = (table: Record<string, string>) =>
    Object.entries(table).flatMap(([name, hex]) => (bag.pieces[name] ?? []).map((g) => {
      const { r, g: gr, b } = new Color(hex)
      const count = g.getAttribute('position').count
      return g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, gr, b]).flat(), 3))
    }))

  return {
    pieces: bag.pieces,
    painted: tint(PAINTED),
    flat: tint(FLAT),
    bars: tint(BARS),
    lamps,
  }
}

/** track, green strips, shelters, fences, club panels, filled stairs, masts, video board and outer grounds */
export function ArdaYard() {
  const { pieces, painted, flat, bars, lamps } = useMemo(build, [])
  const crest = useCrest()
  const screen = useScoreScreen(BOARD_W, BOARD_H)
  const rubber = useSurface('rubber')
  const concrete = useConcrete()
  const { normal: grassNormal, addGrassDetail } = useGrass([164, 76], [0, 0], 0)
  const boards = useMemo(() => boardTexture(crest), [crest])
  const tex = useMemo(() => ({
    endLawn: endLawnTexture(),
    wireMesh: wireMeshTexture(),
    bars: barFenceTexture(),
    greenStrip: mottled('#7fc241', ['#6db134', '#8fd052', '#76b83b'], 650, 28, 19),
    gravel: mottled('#c2b8a3', ['#afa48e', '#d1c8b4', '#b4aa96'], 950, 26, 23),
    asphalt: mottled('#6d7076', ['#5b5e64', '#7e8086', '#66686e'], 540, 34, 29),
    bank: mottled('#4c6433', ['#3f5629', '#5c7540', '#615f3d'], 920, 30, 37),
  }), [])

  useEffect(() => () => boards.dispose(), [boards])
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])

  // screen sits 0.36 m forward of cabinet centre along the board's facing direction
  const sx = BOARD.at[0] + Math.sin(BOARD_ROT_Y) * 0.36
  const sz = BOARD.at[1] + Math.cos(BOARD_ROT_Y) * 0.36

  return <>
    <Solid pieces={pieces.bank}>
      <meshLambertMaterial map={tex.bank} emissive="#ffffff" emissiveMap={tex.bank} emissiveIntensity={0.14} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={pieces.gravel}>
      <meshLambertMaterial map={tex.gravel} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
    </Solid>
    <Solid pieces={pieces.asphalt}>
      <meshLambertMaterial map={tex.asphalt} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-6} />
    </Solid>
    <Solid pieces={pieces.endLawn}>
      <meshLambertMaterial map={tex.endLawn} normalMap={grassNormal} normalScale={GRASS_NORMAL_SCALE} onBeforeCompile={addGrassDetail} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-5} />
    </Solid>
    <Solid pieces={pieces.track} shadows>
      <meshLambertMaterial map={rubber.map} normalMap={rubber.normalMap} normalScale={[0.2, 0.2]} color="#7b8698" onBeforeCompile={addTrackWear} side={DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-10} />
    </Solid>
    <Solid pieces={pieces.greenStrip}>
      <meshLambertMaterial map={tex.greenStrip} side={DoubleSide} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-14} />
    </Solid>
    <Solid pieces={painted}>
      <meshLambertMaterial vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-24} />
    </Solid>
    <Solid pieces={pieces.concrete}>
      <meshStandardMaterial {...concrete.maps} color="#cbc6ba" emissive="#cbc6ba" emissiveIntensity={0.14} roughness={0.96} side={DoubleSide} />
    </Solid>
    <Solid pieces={flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.14} roughness={0.82} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>
    <Solid pieces={pieces.clear}>
      <meshStandardMaterial color="#b4d0e2" transparent opacity={0.26} depthWrite={false} roughness={0.25} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.board}>
      <meshStandardMaterial map={boards} emissive="#ffffff" emissiveMap={boards} emissiveIntensity={0.2} roughness={0.85} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.wireMesh}>
      <meshStandardMaterial map={tex.wireMesh} emissive="#ffffff" emissiveMap={tex.wireMesh} emissiveIntensity={0.14} transparent alphaTest={0.14} roughness={0.78} side={DoubleSide} />
    </Solid>
    <Solid pieces={bars}>
      <meshStandardMaterial map={tex.bars} vertexColors emissive="#ffffff" emissiveMap={tex.bars} emissiveIntensity={0.14} transparent alphaTest={0.2} roughness={0.76} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>
    <LampBank matrices={lamps} mast />
    <mesh position={[sx, BOARD_CENTER_Y, sz]} rotation-y={BOARD_ROT_Y} raycast={noRaycast}>
      <planeGeometry args={[BOARD_W, BOARD_H]} />
      <meshBasicMaterial map={screen} fog={false} />
    </mesh>
  </>
}

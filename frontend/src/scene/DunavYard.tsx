import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute, type WebGLProgramParametersWithUniforms } from 'three'
import { useConcrete } from './concrete'
import { buildInside } from './dunavYardInside'
import { LANES, LANE_W, R_IN, TRK_N, TRK_S } from './dunavYardKit'
import { buildOuter } from './dunavYardOuter'
import { barTexture, boardTexture, meshTexture } from './dunavYardTex'
import { buildTrack } from './dunavYardTrack'
import { Solid } from './LautaMainSolid'
import { clubBag } from './minyorClubKit'
import { mottled } from './minyorClubTex'
import { useSurface } from './surfaces'
import { useCrest } from './useCrest'

const PAINTED: Record<string, string> = {
  line: '#eceae2',
  kerb: '#d4cfc3',
  sand: '#ccb88f',
  concretePad: '#cdc8bc',
  water: '#6ea9cc',
  waterDeep: '#355c78',
  runwayDark: '#363b42',
}

const FLAT: Record<string, string> = {
  blueSteel: '#1b3d7a',
  blueBack: '#949aa2',
  orangeSteel: '#d66e27',
  darkSteel: '#202630',
  shelterWhite: '#ecefe9',
  shelterBlue: '#1857bf',
  seatDark: '#1c212b',
  white: '#eceee8',
  matBlue: '#2171da',
  matRed: '#bf3a34',
  matGrey: '#c5c2b9',
  matGreyDark: '#8c8a82',
  cagePole: '#2d573d',
}

const BARS: Record<string, string> = {
  barsBlue: '#1b3d7a',
  barsOrange: '#d8722a',
}

const MESHES: Record<string, string> = {
  meshBlue: '#1c3e78',
  meshGreen: '#317a49',
}

/** each colour glows gently as itself so outer walls and fences read cleanly at dusk */
const selfLit = (shader: WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;',
  )
}

/** subtle lane wear on the brick-red running track round both half-circles */
const addLaneWear = (shader: WebGLProgramParametersWithUniforms) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vTrack;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTrack = position.xz;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vTrack;')
    .replace('#include <map_fragment>', `
      #include <map_fragment>
      {
        float cx = clamp(vTrack.x, ${TRK_S.toFixed(2)}, ${TRK_N.toFixed(2)});
        float r = length(vec2(vTrack.x - cx, vTrack.y)) - ${R_IN.toFixed(2)};
        float lanes = step(0.0, r) * step(r, ${(LANES * LANE_W).toFixed(2)});
        float fade = 1.0 - smoothstep(0.2, 0.6, fwidth(r));
        float trodden = pow(0.5 - 0.5 * cos(r * ${((2 * Math.PI) / LANE_W).toFixed(4)}), 2.0) * fade;
        float used = exp(-max(r, 0.0) / 4.2);
        diffuseColor.rgb *= 1.0 + lanes * (trodden * (0.09 + 0.18 * used) - 0.13 * used);
      }
    `)
}

function build() {
  const bag = clubBag()
  buildTrack(bag)
  buildInside(bag)
  buildOuter(bag)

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
    meshes: tint(MESHES),
  }
}

/** track, infield athletics areas, sprint pocket, shelters, fences, walk ring and outer banks */
export function DunavYard() {
  const { pieces, painted, flat, bars, meshes } = useMemo(build, [])
  const crest = useCrest()
  const rubber = useSurface('rubber')
  const concrete = useConcrete()
  const boards = useMemo(() => boardTexture(crest), [crest])
  const tex = useMemo(() => ({
    bars: barTexture(),
    mesh: meshTexture(),
    blueRubber: mottled('#78b3da', ['#639ec7', '#8ec4e4', '#5b94bd'], 480, 32, 19),
    infieldGrass: mottled('#64943a', ['#52802e', '#76a648', '#5b8934'], 620, 28, 23),
    asphalt: mottled('#7c7d80', ['#68696d', '#908f92', '#74726e'], 540, 36, 29),
    paving: mottled('#8d8b86', ['#797772', '#a19e96', '#84827d'], 580, 32, 31),
    bank: mottled('#4f6c34', ['#415a29', '#607b43', '#626644'], 920, 30, 37),
  }), [])

  useEffect(() => () => boards.dispose(), [boards])
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])

  return <>
    <Solid pieces={pieces.bank}>
      <meshLambertMaterial map={tex.bank} emissive="#ffffff" emissiveMap={tex.bank} emissiveIntensity={0.14} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={pieces.asphalt}>
      <meshLambertMaterial map={tex.asphalt} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
    </Solid>
    <Solid pieces={pieces.paving}>
      <meshLambertMaterial map={tex.paving} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-5} />
    </Solid>
    <Solid pieces={pieces.track} shadows>
      <meshLambertMaterial map={rubber.map} normalMap={rubber.normalMap} normalScale={[0.24, 0.24]} color="#e27461" onBeforeCompile={addLaneWear} side={DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-8} />
    </Solid>
    <Solid pieces={pieces.blueRubber}>
      <meshLambertMaterial map={tex.blueRubber} side={DoubleSide} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-12} />
    </Solid>
    <Solid pieces={pieces.infieldGrass}>
      <meshLambertMaterial map={tex.infieldGrass} side={DoubleSide} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-12} />
    </Solid>
    <Solid pieces={painted}>
      <meshLambertMaterial vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-24} />
    </Solid>
    <Solid pieces={pieces.concrete}>
      <meshStandardMaterial {...concrete.maps} color="#cfc7b7" emissive="#cfc7b7" emissiveIntensity={0.14} roughness={0.96} side={DoubleSide} />
    </Solid>
    <Solid pieces={flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.14} roughness={0.86} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>
    <Solid pieces={pieces.clear}>
      <meshStandardMaterial color="#3c566e" transparent opacity={0.26} depthWrite={false} roughness={0.3} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.board}>
      <meshStandardMaterial map={boards} emissive="#ffffff" emissiveMap={boards} emissiveIntensity={0.18} roughness={0.85} side={DoubleSide} />
    </Solid>
    <Solid pieces={bars}>
      <meshStandardMaterial map={tex.bars} vertexColors emissive="#ffffff" emissiveMap={tex.bars} emissiveIntensity={0.14} transparent alphaTest={0.22} roughness={0.75} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>
    <Solid pieces={meshes}>
      <meshStandardMaterial map={tex.mesh} vertexColors emissive="#ffffff" emissiveMap={tex.mesh} emissiveIntensity={0.14} transparent alphaTest={0.15} roughness={0.8} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>
  </>
}

import { useEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, MeshLambertMaterial,
  PlaneGeometry, PointsMaterial, Quaternion, SphereGeometry, RepeatWrapping, ShaderMaterial, SRGBColorSpace, UniformsLib, UniformsUtils, Vector3, type Texture, type WebGLProgramParametersWithUniforms,
} from 'three'
import { preloadTextures } from './assets'
import { COLORS } from '../colors'
import { EVENING_SIDE, SKYLIGHT, SUNSET } from './evening'
import { desktop } from './quality'
import { SUN } from './Sun'
import { Cars } from './WorldCars'
import { WorldRoads } from './WorldRoads'
import { WorldWater } from './WorldWater'
import { WorldCountry } from './WorldCountry'
import { COUNTRY, COVER, chance, once, type FarBuilding, type Tree, type World } from './worldData'
import { FACADES, buildingGeometry, type Facade } from './worldBuildings'

const noCast = () => {}
const facadePars = /* glsl */ `
#define SKYLIGHT ${SKYLIGHT}
uniform sampler2D uFacade, uMask;
uniform float uLit, uPanel;
uniform vec3 uSkyLow, uSkyHigh;
varying vec2 vWall;
varying float vSeed;
varying vec3 vWorld;
varying vec3 vWorldNormal;
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
${EVENING_SIDE}
`
const vertexPars = 'attribute float seed;\nvarying vec2 vWall;\nvarying float vSeed;\nvarying vec3 vWorld;\nvarying vec3 vWorldNormal;\n'
const vertexMain = '#include <begin_vertex>\nvWall = uv;\nvSeed = seed;\nvWorld = (modelMatrix * vec4(position, 1.0)).xyz;\nvWorldNormal = normal;'

function facadeMaterial(kind: Facade, map: Texture, mask: Texture) {
  const lit = { panel: 0.2, flats: 0.2, house: 0.16, office: 0.1, hall: 0.05 }[kind]
  const material = new MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, { uFacade: { value: map }, uMask: { value: mask }, uLit: { value: lit }, uPanel: { value: kind === 'panel' ? 1 : 0 }, uSkyLow: { value: new Color(COLORS.skyHorizon) }, uSkyHigh: { value: new Color(COLORS.skyMid) } })
    shader.vertexShader = vertexPars + shader.vertexShader.replace('#include <begin_vertex>', vertexMain)
    shader.fragmentShader = facadePars + shader.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `
        vec3 tint = vColor.rgb;
        vec3 facadeGlow = vec3(0.0);
        vec2 dx = dFdx(vWall) / 8.0, dy = dFdy(vWall) / 8.0;
        if (vWall.y < 0.0) {
          // concrete retaining plinth on slopes: running-bond courses, subtle grain and a lip shadow under the ground floor
          float u = vWall.x < -5.0 ? -vWall.x - 9.0 : vWall.x * 3.2;
          float row = floor(vWorld.y / 0.75);
          vec2 block = vec2(u / 2.8 + 0.5 * mod(row, 2.0), vWorld.y / 0.75);
          vec2 seam = abs(fract(block) - 0.5);
          vec2 wide = max(fwidth(block), vec2(0.002));
          float joint = max(smoothstep(0.475 - wide.x, 0.5, seam.x), smoothstep(0.465 - wide.y, 0.5, seam.y)) * clamp(0.16 / max(wide.x, wide.y), 0.0, 1.0);
          float tone = 0.93 + 0.11 * hash3(vec3(floor(block), vSeed));
          float grain = 0.94 + 0.12 * hash3(vec3(floor(vec2(u * 1.9, vWorld.y * 2.4)), vSeed + 5.0));
          float depth = mix(0.72, 1.0, smoothstep(-3.8, -0.1, vWall.y));
          float lip = 1.0 - 0.16 * smoothstep(-0.18, 0.0, vWall.y);
          vec3 plinth = mix(vec3(0.46, 0.44, 0.41), tint * 0.6, 0.28);
          diffuseColor.rgb = plinth * tone * grain * (1.0 - 0.11 * joint) * depth * lip;
        } else if (vWall.x < -5.0) {
          float streak = texture2D(uFacade, vec2(vWall.x * 0.31, 0.93) * vec2(0.125, 1.0)).g;
          // a blank wall: seams between the panels, and flats that insulated theirs in another colour
          vec2 cell = floor(vec2(vWall.x / 6.0, vWall.y));
          vec2 seam = abs(fract(vec2(vWall.x / 3.0, vWall.y)) - 0.5);
          vec2 wide = fwidth(vec2(vWall.x / 3.0, vWall.y));
          float joint = max(smoothstep(0.49 - wide.x, 0.5, seam.x), smoothstep(0.485 - wide.y, 0.5, seam.y)) * clamp(0.2 / max(wide.x, wide.y), 0.0, 1.0);
          float patched = step(0.86, hash3(vec3(cell, vSeed)));
          vec3 other = mix(vec3(0.72, 0.6, 0.42), vec3(0.5, 0.62, 0.56), step(0.5, hash3(vec3(cell.yx, vSeed))));
          diffuseColor.rgb = mix(tint, other, patched * 0.8 * uPanel) * mix(0.92, clamp(streak, 0.7, 1.0), 0.6) * (1.0 - 0.3 * uPanel * joint);
        } else {
          // the ground floor is there once, the seven above it repeat
          float level = vWall.y < 1.0 ? vWall.y : 1.0 + mod(vWall.y - 1.0, 7.0);
          vec2 at = vec2(vWall.x, level) / 8.0;
          vec3 picture = textureGrad(uFacade, at, dx, dy).rgb;
          vec3 mask = textureGrad(uMask, at, dx, dy).rgb;
          // the walls were painted a light grey, 0.79 on screen
          diffuseColor.rgb = picture * mix(vec3(1.0), tint / 0.62, mask.g);
          vec2 cell = floor(vWall);
          float light = step(1.0 - uLit, hash3(vec3(cell, vSeed)));
          float which = hash3(vec3(cell.yx, vSeed + 3.0));
          vec3 lamp = mix(vec3(1.0, 0.58, 0.24), vec3(1.0, 0.8, 0.55), which) * (0.45 + 0.75 * fract(which * 7.0));
          float bright = dot(picture, vec3(0.4));
          facadeGlow = lamp * mask.r * light * (0.35 + 1.5 * bright);
          // dark panes give back the evening sky
          vec3 ray = reflect(normalize(vWorld - cameraPosition), normalize(vWorldNormal));
          float west = pow(max(dot(normalize(ray), ${SUNSET}), 0.0), 3.0);
          facadeGlow += mask.r * (1.0 - light) * mix(uSkyHigh * 0.16, uSkyLow * 0.75, west) * (1.0 - 0.6 * bright);
        }
        // dirt and shade gather near the street
        float foot = vWall.y;
        diffuseColor.rgb *= (0.62 + 0.38 * smoothstep(-0.2, 1.6, foot)) * eveningSide(vWorldNormal);
      `)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += facadeGlow + diffuseColor.rgb * SKYLIGHT;')
  }
  // one shader for all of them
  material.customProgramCacheKey = () => 'facade'
  return material
}

function roofMaterial() {
  const material = new MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = vertexPars + shader.vertexShader.replace('#include <begin_vertex>', vertexMain)
    shader.fragmentShader = `varying vec2 vWall;\nvarying float vSeed;\nvarying vec3 vWorldNormal;\n${EVENING_SIDE}\n` + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      float fine = 1.0 - smoothstep(0.1, 0.45, length(fwidth(vWall)));
      vec2 cell = floor(vWall / vec2(0.3, 0.36));
      float grit = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
      vec2 tile = fract(vWall / vec2(0.3, 0.36));
      float tiles = mix(1.0, (0.72 + 0.5 * sin(tile.x * 3.1416)) * mix(0.72, 1.05, smoothstep(0.0, 0.3, tile.y)) * (0.85 + 0.3 * grit), fine);
      // bitumen in strips a metre wide, patched here and there
      float strip = fract(sin(floor(vWall.x) * 91.7 + floor(vWall.y / 7.0) * 13.1) * 4375.5);
      float bitumen = 0.86 + 0.2 * strip;
      diffuseColor.rgb *= (vSeed > 0.5 ? tiles : bitumen) * eveningSide(vWorldNormal);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${SKYLIGHT} * 0.7;`)
  }
  material.customProgramCacheKey = () => 'world-roof'
  return material
}

// spelled out, because the build looks these up in the code to download them ahead
const PICTURES = [
  '/assets/world/facade-panel.webp', '/assets/world/facade-panel-mask.webp',
  '/assets/world/facade-flats.webp', '/assets/world/facade-flats-mask.webp',
  '/assets/world/facade-house.webp', '/assets/world/facade-house-mask.webp',
  '/assets/world/facade-office.webp', '/assets/world/facade-office-mask.webp',
  '/assets/world/facade-hall.webp', '/assets/world/facade-hall-mask.webp',
]
const KINDS = Object.keys(FACADES) as Facade[]
const TREES = '/assets/world/trees.webp'
// before the ground is drawn, which is drawn again whenever something on it still loads
preloadTextures(PICTURES)
preloadTextures(TREES)

const shapes = once(buildingGeometry)
function Buildings({ world }: { world: World }) {
  const pictures = useTexture(PICTURES, (list) => {
    (list as Texture[]).forEach((t, i) => {
      t.wrapS = t.wrapT = RepeatWrapping
      t.anisotropy = 8
      if (i % 2 === 0) t.colorSpace = SRGBColorSpace
    })
  })
  const parts = useMemo(() => {
    const { walls, roofs } = shapes(world)
    return { roofs, roof: roofMaterial(), walls: walls.map(({ kind, geometry }) => { const i = KINDS.indexOf(kind) * 2; return { geometry, material: facadeMaterial(kind, pictures[i], pictures[i + 1]) } }) }
  }, [world, pictures])
  return <>
    {parts.walls.map(({ geometry, material }, i) => <mesh key={i} geometry={geometry} material={material} raycast={noCast} />)}
    <mesh geometry={parts.roofs} material={parts.roof} raycast={noCast} />
  </>
}

// width / height of the trees in trees.webp, printed by scripts/blender/prep_world.py
const TREE_SHAPE = [0.88, 0.93, 1.0, 1.0, 1.03, 1.03, 0.59, 0.66, 0.92, 0.86, 0.38, 0.35, 1.39, 0.35, 0.37, 0.53]
const POPLAR = 10
const SHRUB = 12
const FIR = 13
const PINE = 15
// how often each broadleaf picture is picked
const LEAFY = [0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9]

// every card faces the same way: turned to the eye one by one, two of them would cut through each other along a straight line
const treeVertex = (toEye = 'vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])') => /* glsl */ `
attribute vec4 place;
attribute vec3 look;
varying vec2 vUv;
varying vec2 vCard;
varying float vTone;
varying float vDeep;
varying vec3 vClip;
varying vec2 vSunny;
#include <common>
#include <fog_pars_vertex>
void main() {
  vec3 toEye = ${toEye};
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toEye));
  vec3 over = normalize(cross(toEye, right));
  // seen from above the card leans back, so a crown never turns into a line
  vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), over, 0.55));
  vCard = uv;
  vec2 cell = vec2(mod(look.x, 4.0), 3.0 - floor(look.x / 4.0));
  float side = fract(look.z * 7.0) > 0.5 ? 1.0 - uv.x : uv.x;
  vUv = (cell + vec2(mix(0.012, 0.988, side), mix(0.004, 0.988, uv.y))) / 4.0;
  vTone = look.z;
  vec3 at = place.xyz + right * (uv.x - 0.5) * place.w * look.y + up * (uv.y - 0.012) * place.w;
  vec4 mvPosition = viewMatrix * vec4(at, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vClip = vec3(mvPosition.z, projectionMatrix[2][2], projectionMatrix[3][2]);
  vDeep = place.w * 0.2;
  // the crown is round: how far its side and its front turn to the sunset
  vSunny = vec2(dot(right, ${SUNSET}), dot(toEye, ${SUNSET}));
  #include <fog_vertex>
}`
const treeFragment = /* glsl */ `
uniform sampler2D uTrees;
varying vec2 vUv;
varying vec2 vCard;
varying float vTone;
varying float vDeep;
varying vec3 vClip;
varying vec2 vSunny;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec4 leaf = texture2D(uTrees, vUv);
  // far away the mip levels thin the crown out, so the edge moves with them
  float level = max(0.0, log2(max(length(dFdx(vUv)), length(dFdy(vUv))) * 1536.0));
  float edge = mix(0.45, 0.2, clamp(level / 4.0, 0.0, 1.0));
  float alpha = clamp((leaf.a - edge) / max(fwidth(leaf.a), 1e-3) + 0.5, 0.0, 1.0);
  if (alpha < 0.05) discard;
  // the atlas already shades the branches. keep the broad crown light fixed as the card turns.
  float crown = smoothstep(0.12, 0.94, vCard.y);
  vec3 sky = mix(vec3(0.107, 0.082, 0.066), vec3(0.314, 0.361, 0.539), crown) * 0.75 + ${SKYLIGHT};
  vec3 sun = vec3(0.17, 0.14, 0.105) * crown;
  vec3 tone = mix(vec3(0.72, 0.92, 0.8), vec3(1.2, 1.06, 0.72), vTone);
  float sunny = smoothstep(-0.7, 0.8, (vCard.x - 0.5) * 2.0 * vSunny.x + 0.55 * vSunny.y + 0.5 * (crown - 0.5));
  vec3 colour = leaf.rgb * tone * mix(vec3(0.62, 0.74, 0.9), vec3(1.5, 1.2, 0.84), sunny) * (sky + sun) * mix(0.55, 1.0, smoothstep(0.0, 0.5, vCard.y));
  gl_FragColor = vec4(colour, alpha);
  // light clumps of leaves reach forward and dark ones lie deeper, so crowns next to each other mix
  float clump = dot(textureLod(uTrees, vUv, 4.0).rgb, vec3(1.6)) + 0.5 * (vCard.y - 0.5);
  float z = vClip.x + vDeep * (clamp(clump, 0.0, 1.0) - 0.5) * smoothstep(0.12, 0.4, vCard.y);
  gl_FragDepth = 0.5 * (vClip.y * z + vClip.z) / -z + 0.5;
  #include <fog_fragment>
}`

// the same card turned to the sun, for the shadow it throws
const treeShade = new ShaderMaterial({
  uniforms: { uTrees: { value: null } },
  vertexShader: treeVertex(`vec3(${SUN.map((v) => v.toFixed(1)).join(', ')})`).replace(/.*fog.*/g, ''),
  fragmentShader: 'uniform sampler2D uTrees;\nvarying vec2 vUv;\nvoid main() {\n  if (texture2D(uTrees, vUv).a < 0.45) discard;\n  gl_FragColor = vec4(1.0);\n}',
})

/** places from one ring to another where the land cover says this kind, `each` to a cell, thinned out evenly to the limit */
function spots(cover: Uint8Array, reach: number, kind: number, from: number, to: number, each: number, limit: number) {
  const out: { x: number; z: number; i: number }[] = []
  const step = 2 * reach / COVER.size
  cover.forEach((is, cell) => {
    if (is !== kind) return
    for (let n = 0; n < each; n++) {
      const i = cell * each + n
      const x = (cell % COVER.size + chance(i, 1)) * step - reach
      const z = (Math.floor(cell / COVER.size) + chance(i, 2)) * step - reach
      const r = Math.hypot(x, z)
      if (r > from && r < to) out.push({ x, z, i })
    }
  })
  return out.filter((_, i) => i % Math.ceil(out.length / limit) === 0)
}

/** crowns past the last measured tree, where the land cover says wood: closed at first, then fewer and fewer until the paint of the country carries on alone */
const farWoods = (world: World) => [
  ...spots(world.cover, COVER.reach, 1, 890, 2300, 1, desktop ? 24000 : 6000),
  ...spots(world.country, COUNTRY, 1, 2300, 4600, 16, desktop ? 24000 : 5000).filter(({ x, z, i }) => chance(i, 8) > (Math.hypot(x, z) - 2600) / 2000),
].map(({ x, z, i }) => ({ x, z, height: 13 + 7 * chance(i, 3), conifer: chance(i, 4) < 0.15, wide: desktop ? 1.7 : 2.2 }))

/** houses and blocks past the last measured building, where the land cover says town. further in a town they stand taller */
const farStreets = (world: World): FarBuilding[] => spots(world.country, COUNTRY, 4, 2500, 9500, 4, desktop ? 14000 : 3000).map(({ x, z, i }) => {
  const block = chance(Math.floor(x / 420), Math.floor(z / 420)) > 0.62
  const long = block ? 28 + 44 * chance(i, 3) : 11 + 14 * chance(i, 3)
  return { x, z, long, short: block ? 12 + 4 * chance(i, 4) : 9 + 5 * chance(i, 4), turn: Math.floor(chance(Math.floor(x / 300), Math.floor(z / 300), 5) * 6) * Math.PI / 12 + (chance(i, 6) > 0.6 ? Math.PI / 2 : 0), height: block ? 15 + 12 * chance(i, 7) : 5 + 5 * chance(i, 7) }
})

function Trees({ world }: { world: World }) {
  const map = useTexture(TREES, (t) => { t.colorSpace = SRGBColorSpace; t.anisotropy = 4 })
  const [geometry, material] = useMemo(() => {
    const trees: (Tree & { wide?: number })[] = [...world.trees, ...farWoods(world)]
    const place = new Float32Array(trees.length * 4)
    const look = new Float32Array(trees.length * 3)
    trees.forEach(({ x, z, height, conifer, wide = 1 }, i) => {
      const pick = chance(x, z)
      const cell = conifer ? (pick < 0.2 ? PINE : FIR + (pick > 0.6 ? 1 : 0)) : height < 4 ? SHRUB : height > 17 && pick < 0.3 ? POPLAR + (pick > 0.15 ? 1 : 0) : LEAFY[Math.floor(pick * LEAFY.length)]
      place.set([x, world.ground(x, z) - 0.15, z, height], i * 4)
      look.set([cell, TREE_SHAPE[cell] * wide * (0.9 + 0.25 * chance(z, x)), chance(x, z, 4)], i * 3)
    })
    const plane = new PlaneGeometry(1, 1)
    const cards = new InstancedBufferGeometry()
    cards.index = plane.index
    cards.setAttribute('position', plane.attributes.position)
    cards.setAttribute('uv', plane.attributes.uv)
    cards.setAttribute('place', new InstancedBufferAttribute(place, 4))
    cards.setAttribute('look', new InstancedBufferAttribute(look, 3))
    cards.instanceCount = trees.length
    return [cards, new ShaderMaterial({ uniforms: UniformsUtils.merge([UniformsLib.fog, { uTrees: { value: null } }]), vertexShader: treeVertex(), fragmentShader: treeFragment, fog: true, alphaToCoverage: true })]
  }, [world])
  material.uniforms.uTrees.value = treeShade.uniforms.uTrees.value = map
  return <mesh geometry={geometry} material={material} customDepthMaterial={treeShade} frustumCulled={false} raycast={noCast} />
}

const UP = new Vector3(0, 1, 0)
/** one mesh drawn many times */
function useCopies(build: () => InstancedMesh) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mesh = useMemo(build, [])
  useEffect(() => () => mesh.dispose(), [mesh])
  mesh.raycast = noCast
  mesh.frustumCulled = false
  return mesh
}

const LAMP_HEIGHT = 7.5
function Lamps({ world }: { world: World }) {
  const poles = useCopies(() => {
    const pole = new CylinderGeometry(0.05, 0.09, LAMP_HEIGHT, 5, 1, true).translate(0, LAMP_HEIGHT / 2, 0)
    const mesh = new InstancedMesh(pole, new MeshLambertMaterial({ color: '#6c7074' }), world.lamps.length)
    world.lamps.forEach(([x, z], i) => mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, world.ground(x, z), z)))
    return mesh
  })
  const [heads, glow] = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!
    const soft = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    soft.addColorStop(0, 'rgba(255,255,255,1)')
    soft.addColorStop(0.12, 'rgba(255,240,215,0.75)')
    soft.addColorStop(0.35, 'rgba(255,205,140,0.16)')
    soft.addColorStop(1, 'rgba(255,190,120,0)')
    ctx.fillStyle = soft
    ctx.fillRect(0, 0, 64, 64)
    const points = new BufferGeometry()
    points.setAttribute('position', new BufferAttribute(new Float32Array(world.lamps.flatMap(([x, z]) => [x, world.ground(x, z) + LAMP_HEIGHT, z])), 3))
    return [points, new CanvasTexture(canvas)]
  }, [world])
  const material = useMemo(() => new PointsMaterial({ map: glow, color: '#ffd9a6', size: 5.5, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }), [glow])
  return <>
    <primitive object={poles} />
    <points geometry={heads} material={material} raycast={noCast} />
  </>
}

/** the rest of the town as plain boxes: every real building up to 2.6 km, and then as many as the land cover makes likely */
function FarTown({ world }: { world: World }) {
  const boxes = useCopies(() => {
    const list = [...desktop ? world.far : world.far.filter((b) => b.height > 9 || b.long * b.short > 260), ...farStreets(world)]
    const unit = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
    const meta = new Float32Array(list.length * 2)
    unit.setAttribute('aMeta', new InstancedBufferAttribute(meta, 2))
    const material = new MeshLambertMaterial()
    material.customProgramCacheKey = () => 'far-town'
    material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
      shader.vertexShader = 'attribute vec2 aMeta;\nvarying vec3 vBox;\nvarying vec3 vSide;\nvarying vec2 vMeta;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBox = (instanceMatrix * vec4(position, 1.0)).xyz;\nvSide = normalize(mat3(instanceMatrix) * normal);\nvMeta = aMeta;')
      shader.fragmentShader = 'varying vec3 vBox;\nvarying vec3 vSide;\nvarying vec2 vMeta;\n' + EVENING_SIDE + shader.fragmentShader
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          vec3 lampCell = floor(vBox / vec3(3.0, 2.9, 3.0));
          float above = step(vMeta.x, vBox.y);
          float lampOn = above * step(0.93, fract(sin(dot(lampCell, vec3(127.1, 311.7, 74.7))) * 43758.5453)) * step(abs(vSide.y), 0.5);
          if (vSide.y > 0.5) diffuseColor.rgb = vMeta.y < 9.0 ? vec3(0.2, 0.085, 0.055) : vec3(0.15, 0.145, 0.14);
          else if (above < 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.4, 0.38), 0.55) * 0.62;
          else diffuseColor.rgb *= 0.72;
          diffuseColor.rgb *= eveningSide(vSide);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.56, 0.24) * lampOn * 0.5 + diffuseColor.rgb * ' + SKYLIGHT + ';')
    }
    const mesh = new InstancedMesh(unit, material, list.length)
    const turn = new Quaternion()
    const tone = new Color()
    const offsets: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]
    list.forEach((b, i) => {
      const c = Math.cos(b.turn), s = Math.sin(b.turn)
      const hl = b.long / 2, hs = b.short / 2
      const lx = hl * c, lz = hl * s, sx = -hs * s, sz = hs * c
      let minG = world.ground(b.x, b.z), maxG = minG
      for (const [a, d] of offsets) {
        const g = world.ground(b.x + a * lx + d * sx, b.z + a * lz + d * sz)
        if (g < minG) minG = g
        if (g > maxG) maxG = g
      }
      const base = (minG + maxG) / 2
      const y0 = minG - 3
      meta.set([base, b.height], i * 2)
      mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(b.x, y0, b.z), turn.setFromAxisAngle(UP, -b.turn), new Vector3(b.long, base + b.height - y0, b.short)))
      mesh.setColorAt(i, tone.set(['#c9bfa9', '#b5aea2', '#d6cbb4', '#a8a59f', '#c2a58a'][Math.floor(chance(b.x, b.z) * 5)]))
    })
    return mesh
  })
  return <primitive object={boxes} />
}

function Masts({ world }: { world: World }) {
  return world.masts.map(({ x, z, height, kind }, i) => {
    const wide = { chimney: 1.6, tower: 2.2, water_tower: 3, mast: 0.35, silo: 4, storage_tank: 6 }[kind] ?? 1.5
    return (
      <mesh key={i} position={[x, world.ground(x, z) + height / 2, z]} raycast={noCast}>
        <cylinderGeometry args={[kind === 'chimney' ? wide * 0.65 : wide, wide, height, 14]} />
        <meshLambertMaterial color={kind === 'chimney' ? '#8f7a6d' : '#8a8d90'} />
      </mesh>
    )
  })
}

const AVIATION = '#ff4a36'
/** television towers and domes that people know the town by */
function Landmarks({ world }: { world: World }) {
  const [solid, lights] = useMemo(() => {
    const tips: number[] = []
    const parts = world.landmarks.flatMap(({ scale, turn, parts, ...at }) => {
      const x = at.x / scale
      const z = at.z / scale
      const base = at.foot === null || scale < 1 ? world.ground(x, z) : at.foot
      const top = Math.max(...parts.map((p) => p[1]))
      if (top > 80) for (const share of [1, 0.62]) tips.push(x, base + top * share, z)
      return parts.map(([y0, y1, r0, r1, sides, colour, dx, dz]) => {
        const g = sides ? new CylinderGeometry(r1, r0, y1 - y0, sides, 1).translate(0, (y0 + y1) / 2, 0) : new SphereGeometry(1, 20, 8, 0, 2 * Math.PI, 0, Math.PI / 2).scale(r0, y1 - y0, r0).translate(0, y0, 0)
        if (sides === 4) g.rotateY(Math.PI / 4).scale(Math.SQRT2, 1, Math.SQRT2)
        g.rotateY(-turn * Math.PI / 180).translate(x + dx, base, z + dz)
        const tone = new Color(colour)
        g.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: g.attributes.position.count }, () => tone.toArray()).flat()), 3))
        return g
      })
    })
    const lights = new BufferGeometry()
    lights.setAttribute('position', new BufferAttribute(new Float32Array(tips), 3))
    return [parts.length ? mergeGeometries(parts) : null, lights] as const
  }, [world])
  return <>
    {solid && <mesh geometry={solid} raycast={noCast}><meshLambertMaterial vertexColors emissive="#2e2e3d" /></mesh>}
    <points geometry={lights} raycast={noCast}><pointsMaterial color={AVIATION} size={3} sizeAttenuation={false} fog={false} /></points>
  </>
}

/** everything that stands round the stadium, from the map; `level` is how high this ground lies in the scene */
export function WorldAround({ world, level }: { world: World; level: number }) {
  return (
    <group userData={{ world: true }}>
      <WorldCountry world={world} />
      <Buildings world={world} />
      <WorldWater world={world} />
      <WorldRoads world={world} />
      <Trees world={world} />
      <Lamps world={world} />
      {world.cars.length > 0 && <Cars world={world} level={level} />}
      <FarTown world={world} />
      <Masts world={world} />
      <Landmarks world={world} />
    </group>
  )
}

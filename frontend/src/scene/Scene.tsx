import { Suspense, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Stars } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, Effect, Pass, ToneMappingMode, type EffectComposer as Composer } from 'postprocessing'
import { COLORS } from '../colors'
import { Material, Mesh, PlaneGeometry, Scene as ThreeScene, WebGLRenderTarget } from 'three'
import { stadium } from '../store'
import './air'
import './coplanar'
import './soundPixels'
import { AwayFence } from './AwayFence'
import { Barriers } from './Barriers'
import { Bowl } from './Bowl'
import { openAir, awayFence } from './layout'
import { picturesReady } from './assets'
import { Boxes } from './Boxes'
import { Dugouts } from './Dugouts'
import { SeatMatch } from '../players/Players'
import { CameraRig, FOV, SEAT_NEAR } from './CameraRig'
import { Pitch } from './Pitch'
import { Exterior } from './Exterior'
import { Roof } from './Roof'
import { RoofTop } from './RoofTop'
import { Vomitories } from './Vomitories'
import { FloodRig } from './Floodlights'
import { Screens } from './Screens'
import { StaticShadows, Sun } from './Sun'
import { Mountains, Sky } from './SkyDome'
import { Surroundings } from './Surroundings'
import { LabelProjector } from '../ui/Labels'

// floodlights hang under the roof edge and aim at the pitch, so the roof top stays dark like at a real night match
const r = stadium.roof
// place the four light sources just inside the curved corners so both goal mouths catch the beams
const corner = stadium.shape.r0 + r.inner
const floodX = stadium.shape.a + corner * 0.9
const floodZ = stadium.shape.b + corner * 0.4
const floodY = r.hInner - 2
const FLOODS = [[floodX, floodY, -floodZ], [-floodX, floodY, floodZ], [floodX, floodY, floodZ], [-floodX, floodY, -floodZ]] as const

const nightGrade = /* glsl */ `
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 colour = inputColor.rgb;
  float luma = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  float toe = smoothstep(0.002, 0.02, luma) * (1.0 - smoothstep(0.02, 0.14, luma));
  float green = smoothstep(0.012, 0.09, colour.g - max(colour.r, colour.b));
  float mids = smoothstep(0.04, 0.18, luma) * (1.0 - smoothstep(0.45, 0.9, luma));
  colour *= 1.0 + vec3(-0.02, 0.01, 0.045) * toe + vec3(0.055, 0.012, -0.02) * (green * mids);
  outputColor = vec4(colour, inputColor.a);
}
`

function NightGrade() {
  const effect = useMemo(() => new Effect('NightGrade', nightGrade, { blendFunction: BlendFunction.SRC }), [])
  useLayoutEffect(() => () => effect.dispose(), [effect])
  return <primitive object={effect} />
}

/** the boards crawl by less than a pixel a frame, so while only they move, half the frames look the same and spare the battery */
function Idle() {
  const invalidate = useThree((s) => s.invalidate)
  const timer = useRef(0)
  useFrame(() => {
    clearTimeout(timer.current)
    // a little short of two frames of a 60 Hz screen, so it lands on the second
    timer.current = window.setTimeout(invalidate, 25)
  })
  useLayoutEffect(() => () => clearTimeout(timer.current), [])
  return null
}

// a driver that never reports completion must not keep the loading screen up
const COMPILE_TIMEOUT_MS = 8000

/** what the picture is run through after it is drawn */
function finishing(composer: Composer) {
  const materials = new Set<Material>()
  const collect = (owner: Pass | Effect) => {
    const parts: unknown[] = Object.values(owner)
    if (owner instanceof Pass) parts.push(owner.fullscreenMaterial)
    for (const part of parts.flat()) {
      if (part instanceof Material) materials.add(part)
      else if (part instanceof Pass || part instanceof Effect) collect(part)
    }
  }
  composer.passes.forEach(collect)
  return [...materials]
}

/** materials on meshes of their own, so they can be linked like the rest; a program depends on the attributes, and the composer draws without normals */
const onMeshes = (materials: Material[]) =>
  new ThreeScene().add(...materials.map((material) => new Mesh(new PlaneGeometry().deleteAttribute('normal'), material)))

/** links every material, hidden ones too, without blocking the main thread */
function Compile({ done, composer }: { done: (compiled: true) => void; composer: RefObject<Composer | null> }) {
  const { gl, camera, scene } = useThree()
  useLayoutEffect(() => {
    // the composer renders into a target, which changes the shader variant; compile that one
    const target = new WebGLRenderTarget(1, 1)
    const link = async (what: ThreeScene, into: WebGLRenderTarget | null = target) => {
      const prev = gl.getRenderTarget()
      gl.setRenderTarget(into)
      const linked = gl.compileAsync(what, camera)
      gl.setRenderTarget(prev)
      await linked
    }
    // the composer has its passes a moment after it mounts
    const finish = async () => {
      await new Promise((resolve) => setTimeout(resolve))
      const materials = finishing(composer.current!)
      const { passes } = composer.current!
      const last = passes[passes.length - 1].fullscreenMaterial!
      await Promise.all([link(onMeshes(materials.filter((m) => m !== last))), link(onMeshes([last]), null)])
    }
    const compiling = Promise.all([link(scene), finish()])
    const timeout = new Promise((resolve) => setTimeout(resolve, COMPILE_TIMEOUT_MS))
    void Promise.race([compiling, timeout]).catch(console.warn).then(picturesReady).then(() => done(true))
    void compiling.catch(() => {}).finally(() => target.dispose())
  }, [gl, camera, scene, done, composer])
  return null
}

/** says the size right away: a page chrome builds ahead has a size, but nothing watches it until the page is shown */
class SizeObserver extends ResizeObserver {
  private readonly tell: ResizeObserverCallback
  constructor(tell: ResizeObserverCallback) {
    super(tell)
    this.tell = tell
  }
  observe(target: Element) {
    super.observe(target)
    this.tell([], this)
  }
}

function FirstFrame({ reveal }: { reveal: () => void }) {
  useFrame(reveal)
  return null
}

export function Scene({ scenery: Scenery }: { scenery?: ComponentType }) {
  const composer = useRef<Composer>(null)
  const [compiled, setCompiled] = useState(false)
  const [ready, setReady] = useState(false)
  return (
    <Canvas
      className={ready ? 'stadium is-ready' : 'stadium'}
      shadows="percentage"
      // nothing draws until the shaders are linked, or the first draw would link them blocking
      frameloop={compiled ? 'demand' : 'never'}
      dpr={[1, 1.5]}
      resize={{ polyfill: SizeObserver }}
      camera={{ fov: FOV, near: SEAT_NEAR, far: 26000, position: [0, 700, 300] }}
      gl={{ antialias: false, toneMapping: 0, toneMappingExposure: 0.85 }}
      // reading every program's log back makes the page wait for the driver
      onCreated={({ gl }) => { gl.debug.checkShaderErrors = import.meta.env.DEV }}
    >
      <color attach="background" args={[COLORS.sky]} />
      {/* only switches the fog on: air.ts says how it looks */}
      <fog attach="fog" args={[COLORS.haze]} />
      <Sky />
      {/* drawn before the mountains, which cover the low ones */}
      <group renderOrder={-2}><Stars radius={1500} depth={100} count={350} factor={2.2} saturation={0} fade speed={0} /></group>
      <Mountains />
      <hemisphereLight args={['#98a2c2', '#5b5049', 0.62]} />
      <Sun />
      {/* the lit pitch and crowd throw light back up, so the roof underside and its steel read instead of going black */}
      <directionalLight position={[-20, -120, 30]} color="#ccd8e7" intensity={0.56} />
      {!openAir && <FloodRig positions={FLOODS} />}
      <Environment resolution={128} frames={1} far={3000}>
        {/* what glass, metal and paint mirror: the sunset over dark land, with the floodlights in front */}
        <Sky />
        <mesh rotation-x={-Math.PI / 2} position-y={-2}>
          <circleGeometry args={[1500]} />
          <meshBasicMaterial color={COLORS.land} />
        </mesh>
        <Lightformer form="ring" intensity={0.24} color={COLORS.flood} scale={70} position={[0, 30, 0]} rotation-x={Math.PI / 2} />
        {[1.12, 0.76, 0.66, 0.9].map((intensity, side) => (
          <group key={side} rotation-y={side * Math.PI / 2}>
            <Lightformer form="rect" intensity={intensity} color="#ece6ee" scale={[265, 13, 1]} position={[0, 32, -200]} />
          </group>
        ))}
      </Environment>
      <Suspense fallback={null}>
        {Scenery ? <Scenery /> : <>
          <Surroundings paved={14} />
          <Roof />
          <RoofTop />
          <Exterior />
        </>}
        <Pitch />
        <Bowl />
        <SeatMatch />
        <StaticShadows />
        <Screens />
        <Boxes />
        <Dugouts />
        <Barriers />
        {awayFence && <AwayFence spec={awayFence} />}
        <Vomitories />
        <CameraRig />
        <Idle />
        <LabelProjector />
        {!ready && <FirstFrame reveal={() => setReady(true)} />}
        {/* last, so the siblings' materials are all in the scene */}
        <Compile done={setCompiled} composer={composer} />
      </Suspense>
      <EffectComposer ref={composer} multisampling={4} enableNormalPass={false}>
        <Bloom mipmapBlur luminanceThreshold={1.3} luminanceSmoothing={0.22} intensity={0.5} radius={0.65} />
        <NightGrade />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.35} darkness={0.42} />
      </EffectComposer>
    </Canvas>
  )
}

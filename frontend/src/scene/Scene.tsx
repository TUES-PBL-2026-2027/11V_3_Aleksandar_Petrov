import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Stars } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, Effect, ToneMappingMode } from 'postprocessing'
import { COLORS } from '../colors'
import { WebGLRenderTarget, type Mesh } from 'three'
import { stadium } from '../store'
import './coplanar'
import { AwayFence } from './AwayFence'
import { Barriers } from './Barriers'
import { Bowl } from './Bowl'
import { openAir, awayFence } from './layout'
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
import { Mountains, Sky } from './SkyDome'
import { Surroundings } from './Surroundings'
import { LabelProjector } from '../ui/Labels'

const Gerena = lazy(() => import('./Gerena').then(({ Gerena }) => ({ default: Gerena })))
const NationalStadium = lazy(() => import('./NationalStadium').then(({ NationalStadium }) => ({ default: NationalStadium })))
const HristoBotev = lazy(() => import('./HristoBotev').then(({ HristoBotev }) => ({ default: HristoBotev })))
const Huvepharma = lazy(() => import('./Huvepharma').then(({ Huvepharma }) => ({ default: Huvepharma })))
const Lokomotiv = lazy(() => import('./Lokomotiv').then(({ Lokomotiv }) => ({ default: Lokomotiv })))
const Slavia = lazy(() => import('./Slavia').then(({ Slavia }) => ({ default: Slavia })))
const Lauta = lazy(() => import('./Lauta').then(({ Lauta }) => ({ default: Lauta })))
const Spartak = lazy(() => import('./Spartak').then(({ Spartak }) => ({ default: Spartak })))
const Ticha = lazy(() => import('./Ticha').then(({ Ticha }) => ({ default: Ticha })))
const Bistritsa = lazy(() => import('./Bistritsa').then(({ Bistritsa }) => ({ default: Bistritsa })))
const Minyor = lazy(() => import('./Minyor').then(({ Minyor }) => ({ default: Minyor })))
const Lazur = lazy(() => import('./Lazur').then(({ Lazur }) => ({ default: Lazur })))
const Beroe = lazy(() => import('./Beroe').then(({ Beroe }) => ({ default: Beroe })))
const Dunav = lazy(() => import('./Dunav').then(({ Dunav }) => ({ default: Dunav })))
const Arda = lazy(() => import('./Arda').then(({ Arda }) => ({ default: Arda })))
const Druzhba = lazy(() => import('./Druzhba').then(({ Druzhba }) => ({ default: Druzhba })))
const Ivaylo = lazy(() => import('./Ivaylo').then(({ Ivaylo }) => ({ default: Ivaylo })))
const HristoBotevVratsa = lazy(() => import('./HristoBotevVratsa').then(({ HristoBotevVratsa }) => ({ default: HristoBotevVratsa })))
const Ogosta = lazy(() => import('./Ogosta').then(({ Ogosta }) => ({ default: Ogosta })))
const Lovech = lazy(() => import('./Lovech').then(({ Lovech }) => ({ default: Lovech })))
const Yantra = lazy(() => import('./Yantra').then(({ Yantra }) => ({ default: Yantra })))
const Pirin = lazy(() => import('./Pirin').then(({ Pirin }) => ({ default: Pirin })))
const Hebar = lazy(() => import('./Hebar').then(({ Hebar }) => ({ default: Hebar })))
const Bonchuk = lazy(() => import('./Bonchuk').then(({ Bonchuk }) => ({ default: Bonchuk })))
const LokomotivGo = lazy(() => import('./LokomotivGo').then(({ LokomotivGo }) => ({ default: LokomotivGo })))

/** a stadium with scenery of its own; the others get the shared roof and facade */
const SCENERY: Record<string, ComponentType> = {
  'aleksandar-shalamanov': Slavia,
  'lokomotiv-sofia': Lokomotiv,
  'bistritsa': Bistritsa,
  'minyor': Minyor,
  'lazur': Lazur,
  'beroe': Beroe,
  'dunav': Dunav,
  'arda': Arda,
  'druzhba': Druzhba,
  'ivaylo': Ivaylo,
  'hristo-botev-vratsa': HristoBotevVratsa,
  'ogosta': Ogosta,
  'lovech': Lovech,
  'yantra': Yantra,
  'pirin': Pirin,
  'hebar': Hebar,
  'bonchuk': Bonchuk,
  'lokomotiv-go': LokomotivGo,
  'georgi-asparuhov': Gerena, 'vasil-levski': NationalStadium, 'hristo-botev': HristoBotev, 'huvepharma-arena': Huvepharma, 'hristo-bonev': Lauta, 'ticha': Ticha, 'spartak-varna': Spartak,
}
const Scenery = SCENERY[stadium.id]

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

/** shadow casters never move once mounted, so the shadow map is redrawn only when the set of casters changes */
function StaticShadows() {
  const gl = useThree((s) => s.gl)
  const casters = useRef(0)
  useLayoutEffect(() => {
    gl.shadowMap.autoUpdate = false
  }, [gl])
  useFrame(({ scene }) => {
    let sig = 0
    scene.traverseVisible((o) => {
      if (o.castShadow) sig = (sig * 31 + o.id * 7 + ((o as Mesh).geometry?.id ?? 0)) | 0
    })
    if (sig === casters.current) return
    casters.current = sig
    gl.shadowMap.needsUpdate = true
  })
  return null
}

// a driver that never reports completion must not keep the loading screen up
const COMPILE_TIMEOUT_MS = 8000

/** links every material, hidden ones too, without blocking the main thread */
function Compile({ done }: { done: (compiled: true) => void }) {
  const { gl, camera, scene } = useThree()
  useLayoutEffect(() => {
    // the composer renders into a target, which changes the shader variant; compile that one
    const target = new WebGLRenderTarget(1, 1)
    const prev = gl.getRenderTarget()
    gl.setRenderTarget(target)
    // the executor turns a synchronous throw into a rejection
    const compiling = new Promise((resolve) => resolve(gl.compileAsync(scene, camera)))
    gl.setRenderTarget(prev)
    const timeout = new Promise((resolve) => setTimeout(resolve, COMPILE_TIMEOUT_MS))
    void Promise.race([compiling, timeout]).catch(console.warn).finally(() => done(true))
    void compiling.catch(() => {}).finally(() => target.dispose())
  }, [gl, camera, scene, done])
  return null
}

function FirstFrame({ reveal }: { reveal: () => void }) {
  useFrame(reveal)
  return null
}

export function Scene() {
  const [compiled, setCompiled] = useState(false)
  const [ready, setReady] = useState(false)
  return (
    <Canvas
      className={ready ? 'stadium is-ready' : 'stadium'}
      shadows="percentage"
      // nothing draws until the shaders are linked, or the first draw would link them blocking
      frameloop={compiled ? 'always' : 'never'}
      dpr={[1, 1.5]}
      camera={{ fov: FOV, near: SEAT_NEAR, far: 4500, position: [0, 700, 300] }}
      gl={{ antialias: false, toneMapping: 0, toneMappingExposure: 0.85 }}
    >
      <color attach="background" args={[COLORS.sky]} />
      <fog attach="fog" args={[COLORS.land, 250, 1500]} />
      <Sky />
      {/* drawn before the mountains, which cover the low ones */}
      <group renderOrder={-2}><Stars radius={1500} depth={100} count={350} factor={2.2} saturation={0} fade speed={0} /></group>
      <Mountains />
      <hemisphereLight args={['#98a2c2', '#5b5049', 0.75]} />
      {/* late-sunset sky light, so the roof and the outside of the bowl read clearly without turning colours orange */}
      <directionalLight position={[-160, 180, -120]} color="#d8c9bd" intensity={0.8} />
      {/* the lit pitch and crowd throw light back up, so the roof underside and its steel read instead of going black */}
      <directionalLight position={[-20, -120, 30]} color="#ccd8e7" intensity={0.56} />
      {!openAir && <FloodRig positions={FLOODS} />}
      <Environment resolution={128} frames={1}>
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
        <LabelProjector />
        {!ready && <FirstFrame reveal={() => setReady(true)} />}
        {/* last, so the siblings' materials are all in the scene */}
        <Compile done={setCompiled} />
      </Suspense>
      <EffectComposer multisampling={4} enableNormalPass={false}>
        {!openAir && <Bloom mipmapBlur luminanceThreshold={1.3} luminanceSmoothing={0.22} intensity={0.25} radius={0.5} />}
        <NightGrade />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.35} darkness={0.42} />
      </EffectComposer>
    </Canvas>
  )
}

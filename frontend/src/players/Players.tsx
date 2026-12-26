import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { DataTexture, LinearFilter, Matrix4, RGBAFormat, Vector3 } from 'three'
import { match } from '../match'
import { rng } from '../rng'
import { seatById, stadium, useStore } from '../store'
import { buildPlayerGeometry, PLAYER_MODEL } from './Player'
import { buildScenario, pickScenario } from './scenarios'
import { matchKits, type Scenario } from './spec'

const BALL_MODEL = '/assets/models/ball.glb'
const noRay = () => {}
useGLTF.preload(PLAYER_MODEL)
useGLTF.preload(BALL_MODEL)

function contactTexture() {
  const size = 32
  const rgba = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot((x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5) * 2
      rgba[(y * size + x) * 4 + 3] = 255 * Math.max(0, 1 - radius) ** 2
    }
  }
  const texture = new DataTexture(rgba, size, size, RGBAFormat)
  texture.magFilter = LinearFilter
  texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

const shadow = contactTexture()
const kits = matchKits(stadium.club.kits, match.opponent.kits)

export function SeatMatch() {
  const seen = useStore((s) => s.match)
  const scenario = useMemo(() => {
    if (!seen) return null
    const rand = rng(seen.seed)
    return buildScenario(pickScenario(rand), seatById.get(seen.seatId)!.seat, rand)
  }, [seen])
  return (
    <>
      <Warmup />
      {scenario && <Players scenario={scenario} name="match-players" />}
    </>
  )
}

/** puts the match materials in the scene at load, so they compile with it and the first seat view doesn't freeze.
 *  it stays mounted (hidden, never drawn): unmounting would dispose its materials and evict the compiled programs */
function Warmup() {
  const scenario = useMemo(() => {
    const rand = rng(0)
    const all = buildScenario(pickScenario(rand), stadium.blocks[0].seats[0], rand)
    // one is enough for the materials
    return { ...all, players: all.players.slice(0, 1) }
  }, [])
  return (
    <group visible={false}>
      <Players scenario={scenario} />
    </group>
  )
}

export function Players({ scenario, name }: { scenario: Scenario; name?: string }) {
  const player = useGLTF(PLAYER_MODEL).scene
  const ball = useGLTF(BALL_MODEL).scene
  const geometry = useMemo(() => buildPlayerGeometry(player, scenario.players, kits), [player, scenario.players])
  useEffect(() => () => geometry.dispose(), [geometry])
  const matchBall = useMemo(() => {
    const root = ball.clone()
    root.traverse((o) => {
      o.castShadow = true
      o.raycast = noRay
    })
    return root
  }, [ball])
  const { x, y, z } = scenario.ball

  return (
    <group>
      <mesh name={name} raycast={noRay} castShadow receiveShadow>
        <primitive object={geometry} attach="geometry" />
        <meshStandardMaterial roughness={0.86} metalness={0} vertexColors />
      </mesh>
      <instancedMesh
        args={[undefined, undefined, scenario.players.length + 1]}
        raycast={noRay}
        ref={(mesh) => {
          if (!mesh) return
          const matrix = new Matrix4()
          const scale = new Vector3()
          const horizontal = new Matrix4().makeRotationX(-Math.PI / 2)
          scenario.players.forEach((p, i) => {
            const lift = p.lift ?? 0
            const prone = p.pose === 'lieFaceDown'
            const dive = p.pose === 'gkDive'
            const seated = p.pose === 'sitDejected' || p.pose === 'celebrateKneeSlide'
            // airborne players cast a softer, smaller ground contact shadow rather than a stark puddle
            const air = Math.max(0.55, 1 - lift * 0.65)
            const sx = (prone ? 1.1 : dive ? p.height * 1.15 : seated ? 1.15 : 1.12) * air
            const sy = (prone ? p.height * 1.28 : dive ? 0.95 : seated ? 1.25 : 1.05) * air
            const fwdOff = prone ? 0.22 : seated ? 0.12 : 0
            matrix.makeRotationY(p.rotY).multiply(horizontal)
            matrix.scale(scale.set(sx, sy, 1))
            matrix.setPosition(p.x + Math.sin(p.rotY) * fwdOff, 0.012, p.z + Math.cos(p.rotY) * fwdOff)
            mesh.setMatrixAt(i, matrix)
          })
          mesh.setMatrixAt(
            scenario.players.length,
            matrix.makeRotationX(-Math.PI / 2).scale(scale.setScalar(Math.min(1.2, 0.42 + y / 3.2))).setPosition(x, 0.012, z),
          )
          mesh.instanceMatrix.needsUpdate = true
          mesh.computeBoundingSphere()
        }}
      >
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent opacity={0.68} depthWrite={false} />
      </instancedMesh>
      <primitive object={matchBall} position={[x, y, z]} />
    </group>
  )
}

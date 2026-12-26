import { useMemo } from 'react'
import { BoxGeometry, Color, Float32BufferAttribute, type Matrix4 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { boxMatrix, noRaycast } from './band'
import { paint } from './canvasTextures'
import { preloadPicture, useCrest } from './useCrest'

const MARK = '/assets/textures/georgi-asparuhov-sector-b.webp'
preloadPicture(MARK)

const BLUE = '#164897'
const SIZE = { depth: 3.2, height: 3.4, width: 10 }
const FRONT = SIZE.depth / 2
const PANES = 6
const PLINTH = 0.6

function bodyGeometry() {
  const parts: [Matrix4, string][] = []
  const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, colour: string) =>
    parts.push([boxMatrix(x, y, z, 0, sx, sy, sz), colour])
  const roof = 0.28
  box(0, -roof / 2, 0, SIZE.depth - 0.1, SIZE.height - roof, SIZE.width - 0.1, BLUE)
  box(0, SIZE.height / 2 - roof / 2, 0, SIZE.depth + 0.3, roof, SIZE.width + 0.3, '#eef1f5')
  box(0, -SIZE.height / 2 + 0.06, 0, SIZE.depth + 0.1, 0.12, SIZE.width + 0.1, '#1b2230')
  box(0, -SIZE.height / 2 - PLINTH / 2, 0, SIZE.depth, PLINTH, SIZE.width, '#8f9499')
  const geometries = parts.map(([matrix, colour]) => {
    const out = new BoxGeometry().applyMatrix4(matrix)
    const c = new Color(colour)
    const n = out.getAttribute('position').count
    out.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3))
    return out
  })
  return mergeGeometries(geometries)
}

function windowTextures() {
  const [w, h] = [2400, 280]
  const draw = (lit: boolean) => paint(w, h, (g) => {
    g.fillStyle = lit ? '#000' : '#eef1f5'
    g.fillRect(0, 0, w, h)
    const pad = 36
    const pane = (w - pad * (PANES + 1)) / PANES
    for (let i = 0; i < PANES; i++) {
      const x = pad + i * (pane + pad)
      g.fillStyle = lit ? '#2a1e12' : '#18202c'
      g.fillRect(x, 46, pane, h - 92)
      if (!lit) {
        g.fillStyle = '#2a3547'
        g.fillRect(x, 46, pane, 60)
      }
    }
  })
  return { map: draw(false), glow: draw(true) }
}

function signTexture(mark: HTMLImageElement | null) {
  return paint(2400, 440, (g) => {
    g.fillStyle = '#0f3a85'
    g.fillRect(0, 0, 2400, 440)
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, 2400, 14)
    g.fillRect(0, 426, 2400, 14)
    if (!mark) return
    const height = 380
    const width = height * mark.naturalWidth / mark.naturalHeight
    g.drawImage(mark, (2400 - width) / 2, (440 - height) / 2, width, height)
  })
}

export function GerenaKiosk({ position }: { position: [number, number, number] }) {
  const body = useMemo(bodyGeometry, [])
  const windows = useMemo(windowTextures, [])
  const mark = useCrest(MARK)
  const sign = useMemo(() => signTexture(mark), [mark])
  const band = SIZE.width - 0.4
  return (
    <group position={[position[0], position[1] + PLINTH, position[2]]}>
      <mesh geometry={body} raycast={noRaycast}>
        <meshStandardMaterial vertexColors roughness={0.65} metalness={0.1} />
      </mesh>
      <mesh position={[FRONT - 0.04, 0.78, 0]} rotation-y={Math.PI / 2} raycast={noRaycast}>
        <planeGeometry args={[band, band * 280 / 2400]} />
        <meshStandardMaterial map={windows.map} emissive="#ffb266" emissiveMap={windows.glow} emissiveIntensity={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[FRONT - 0.04, -0.62, 0]} rotation-y={Math.PI / 2} raycast={noRaycast}>
        <planeGeometry args={[band, band * 440 / 2400]} />
        <meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.18} roughness={0.55} />
      </mesh>
    </group>
  )
}

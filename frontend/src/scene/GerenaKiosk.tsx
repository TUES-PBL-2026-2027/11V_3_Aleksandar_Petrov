import { useMemo } from 'react'
import { BoxGeometry, Color, Float32BufferAttribute, type Matrix4 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { boxMatrix, noRaycast } from './band'
import { paint } from './canvasTextures'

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

function signTexture() {
  return paint(2400, 440, (g) => {
    g.fillStyle = '#0f3a85'
    g.fillRect(0, 0, 2400, 440)
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, 2400, 14)
    g.fillRect(0, 426, 2400, 14)
    g.font = '360px Impact, "Arial Narrow", sans-serif'
    g.textBaseline = 'alphabetic'
    g.lineJoin = 'miter'
    g.miterLimit = 4
    g.lineWidth = 10
    g.strokeStyle = '#ffffff'
    const word = 'СЕКТОР'
    const wordWidth = g.measureText(word).width
    const emblem = 340
    const gap = 50
    const left = (2400 - (wordWidth + gap + emblem)) / 2
    g.fillStyle = '#ffffff'
    g.fillText(word, left, 330)
    g.strokeText(word, left, 330)
    emblemMark(g, left + wordWidth + gap + emblem / 2, 220, emblem)
  })
}

function emblemMark(g: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const gold = '#d9a93a'
  const leaf = (x: number, y: number, angle: number, len: number) => {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.beginPath()
    g.ellipse(0, 0, len, len * 0.38, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
  g.fillStyle = gold
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const t = i / 8
      const a = Math.PI * (0.62 - t * 1.12)
      const r = size * 0.5
      const x = cx + side * Math.cos(a) * r * 0.98
      const y = cy + 12 - Math.sin(a) * r * 0.98
      const tangent = side * (Math.PI / 2 - a) * -1 + (side > 0 ? 0 : Math.PI)
      leaf(x, y, tangent + side * 0.5, size * 0.1)
      leaf(x - side * size * 0.05, y, tangent - side * 0.6, size * 0.08)
    }
  }
  const w = size * 0.7
  const top = cy - size * 0.42
  const bottom = cy + size * 0.5
  const shield = () => {
    g.beginPath()
    g.moveTo(cx - w / 2, top)
    g.lineTo(cx + w / 2, top)
    g.lineTo(cx + w / 2, cy + size * 0.1)
    g.quadraticCurveTo(cx + w / 2, bottom - size * 0.12, cx, bottom)
    g.quadraticCurveTo(cx - w / 2, bottom - size * 0.12, cx - w / 2, cy + size * 0.1)
    g.closePath()
  }
  shield()
  g.lineWidth = 22
  g.strokeStyle = gold
  g.stroke()
  g.save()
  shield()
  g.clip()
  g.fillStyle = '#ffffff'
  g.fillRect(cx - w, top, w * 2, bottom - top)
  g.fillStyle = '#1a4fb0'
  g.beginPath()
  g.moveTo(cx - w / 2, top)
  g.lineTo(cx + w / 2, top)
  g.lineTo(cx - w / 2, cy + size * 0.28)
  g.closePath()
  g.fill()
  g.restore()
  g.font = '230px Impact, "Arial Narrow", sans-serif'
  g.textAlign = 'center'
  g.lineWidth = 12
  g.strokeStyle = '#ffffff'
  g.fillStyle = '#0c1f4d'
  g.strokeText('Б', cx, cy + size * 0.22)
  g.fillText('Б', cx, cy + size * 0.22)
  g.textAlign = 'left'
}

export function GerenaKiosk({ position }: { position: [number, number, number] }) {
  const body = useMemo(bodyGeometry, [])
  const windows = useMemo(windowTextures, [])
  const sign = useMemo(signTexture, [])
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

import { useMemo } from 'react'
import { CanvasTexture, CylinderGeometry, Object3D, PlaneGeometry, SRGBColorSpace } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { corners } from './markings'
import { useCrest } from './useCrest'

const FLAG = { pole: 1.5, radius: 0.012, width: 0.45, height: 0.3, crest: 0.8 }
const noRaycast = () => {}

// a pole at every corner of the pitch with a small flag hung from the top, turned in along the diagonal and draped by a gentle wave
function build() {
  const cloth = new PlaneGeometry(FLAG.width, FLAG.height, 12, 4).translate(FLAG.width / 2, -FLAG.height / 2, 0)
  const pos = cloth.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) / FLAG.width
    pos.setZ(i, 0.045 * t * Math.sin(t * Math.PI * 1.6))
    pos.setY(i, pos.getY(i) - 0.04 * t * t)
  }
  cloth.computeVertexNormals()
  // the back is the same cloth with the picture turned round, so it reads the right way from behind
  const back = cloth.clone()
  const uv = back.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
  const pivot = new Object3D()
  const place = (geometry: PlaneGeometry | CylinderGeometry, [x, z]: [number, number], up: number, turn = 0) => {
    pivot.position.set(x, up, z)
    pivot.rotation.y = turn
    pivot.updateMatrix()
    return geometry.clone().applyMatrix4(pivot.matrix)
  }
  const pole = new CylinderGeometry(FLAG.radius, FLAG.radius, FLAG.pole, 8).translate(0, FLAG.pole / 2, 0)
  const at = corners()
  const turn = ([x, z]: [number, number]) => Math.atan2(Math.sign(z), -Math.sign(x))
  return {
    poles: mergeGeometries(at.map((c) => place(pole, c, 0))),
    front: mergeGeometries(at.map((c) => place(cloth, c, FLAG.pole - 0.02, turn(c)))),
    back: mergeGeometries(at.map((c) => place(back, c, FLAG.pole - 0.02, turn(c)))),
  }
}

/** white cloth with the club crest on it, both sides */
function crestTexture(crest: HTMLImageElement) {
  const cv = document.createElement('canvas')
  cv.width = 384
  cv.height = 256
  const g = cv.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, cv.width, cv.height)
  // the stitched hem round the cloth
  g.strokeStyle = '#c9ccd0'
  g.lineWidth = 14
  g.strokeRect(0, 0, cv.width, cv.height)
  const scale = Math.min((cv.height * FLAG.crest) / crest.naturalHeight, (cv.width * FLAG.crest) / crest.naturalWidth)
  const [w, h] = [crest.naturalWidth * scale, crest.naturalHeight * scale]
  g.drawImage(crest, (cv.width - w) / 2, (cv.height - h) / 2, w, h)
  const t = new CanvasTexture(cv)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function Flags() {
  const geometry = useMemo(build, [])
  const crest = useCrest()
  const map = useMemo(() => (crest ? crestTexture(crest) : null), [crest])
  // a little self-light keeps the cloth white under the floodlights
  // needsUpdate, never a key: disposing a material that is still compiling makes webgl warn
  const cloth = { map, emissive: '#b0b0b0', emissiveMap: map, roughness: 0.9 }
  return (
    <group>
      <mesh geometry={geometry.poles} raycast={noRaycast}>
        <meshStandardMaterial color="#f4f5f6" roughness={0.4} />
      </mesh>
      <mesh geometry={geometry.front} raycast={noRaycast}>
        <meshStandardMaterial {...cloth} needsUpdate={!!map} color="#ffffff" />
      </mesh>
      <mesh geometry={geometry.back} raycast={noRaycast}>
        <meshStandardMaterial {...cloth} needsUpdate={!!map} color="#ffffff" side={1} />
      </mesh>
    </group>
  )
}

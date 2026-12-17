import { CanvasTexture, SRGBColorSpace } from 'three'
import { AMBULANCE_PASSAGE, ambulanceBay } from '../demo/georgiAsparuhov'
import { rng } from '../rng'
import { pathPoint } from '../stadium/geometry'
import { stadium } from '../store'
import { GROUND, RING } from './gerenaSite'

const { a, r0 } = stadium.shape

function capsule(g: CanvasRenderingContext2D, r: number) {
  g.beginPath()
  g.moveTo(-a, -r)
  g.lineTo(a, -r)
  g.arc(a, 0, r, -Math.PI / 2, Math.PI / 2)
  g.lineTo(-a, r)
  g.arc(-a, 0, r, Math.PI / 2, Math.PI * 1.5)
  g.closePath()
}

export function groundTexture() {
  const rand = rng(1914)
  const { size, px } = GROUND
  const n = size * px
  const cv = document.createElement('canvas')
  cv.width = cv.height = n
  const g = cv.getContext('2d')!
  g.setTransform(px, 0, 0, px, n / 2, n / 2)
  const stroke = (colour: string, width: number) => {
    g.strokeStyle = colour
    g.lineWidth = width
    g.stroke()
  }

  const [inner, outer] = RING.road
  // plain concrete inside the ring road; past it the texture stays clear, so the grass shows
  capsule(g, inner)
  g.fillStyle = '#6c6f73'
  g.fill()

  const road = (path: () => void, width: number) => {
    path()
    stroke('#8e9195', width + 0.6)
    path()
    stroke('#2f3237', width)
    g.setLineDash([3, 4])
    path()
    stroke('rgba(225,228,232,0.35)', 0.18)
    g.setLineDash([])
  }
  const line = (points: number[][]) => () => {
    g.beginPath()
    for (const [x, z] of points) g.lineTo(x, z)
  }
  road(() => capsule(g, (inner + outer) / 2), outer - inner)
  // the ambulance's way out to the ring road
  const bay = pathPoint(stadium.shape, ambulanceBay.slot, (ambulanceBay.s0 + ambulanceBay.s1) / 2, 0)
  road(line([inner - r0 - 6, inner - r0 + 1].map((d) => [bay.x + bay.nx * d, bay.z + bay.nz * d])), AMBULANCE_PASSAGE.width)

  capsule(g, r0 + 2)
  g.fillStyle = '#a0a6b0'
  g.fill()

  g.setTransform(1, 0, 0, 1, 0, 0)
  const grain = g.getImageData(0, 0, n, n)
  for (let i = 0; i < grain.data.length; i += 4) {
    const k = (rand() - 0.5) * 12
    grain.data[i] += k * 0.8
    grain.data[i + 1] += k
    grain.data[i + 2] += k * 0.8
  }
  g.putImageData(grain, 0, 0)
  const t = new CanvasTexture(cv)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

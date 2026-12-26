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

export function groundTexture(slogan: HTMLImageElement | null) {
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
  g.fillStyle = '#b4b1a9'
  g.fill()

  const road = (path: () => void, width: number) => {
    path()
    // a soft shoulder, so the road has no hard edge against the grass
    stroke('rgba(172,170,160,0.3)', width + 4)
    path()
    stroke('rgba(172,170,160,0.55)', width + 2)
    path()
    stroke('#c6c6c2', width + 0.6)
    path()
    stroke('#a2a3a3', width)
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
  g.fillStyle = '#d6cdbb'
  g.fill()

  // the painted words behind the goal at the ultras' end, read from the pitch side
  if (slogan) {
    g.save()
    g.translate(-60, 0)
    g.rotate(Math.PI / 2)
    const deep = 17.4
    const wide = deep * slogan.naturalWidth / slogan.naturalHeight
    // twice: the paint is see-through in the picture and nearly white in the photo
    for (let i = 0; i < 2; i++) g.drawImage(slogan, -wide / 2, 0, wide, deep)
    g.restore()
  }

  // poured slabs: expansion joints, a drain round the foot of the stands and broad old stains
  g.save()
  capsule(g, inner)
  g.clip()
  const reach = size / 2
  g.beginPath()
  for (let k = -reach; k <= reach; k += 4.5) {
    g.moveTo(k, -reach)
    g.lineTo(k, reach)
    g.moveTo(-reach, k)
    g.lineTo(reach, k)
  }
  stroke('rgba(60,56,48,0.12)', 0.1)
  capsule(g, r0 + 2.6)
  stroke('rgba(50,46,40,0.45)', 0.35)
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(70,62,50,${0.03 + rand() * 0.06})`
    g.beginPath()
    g.ellipse((rand() - 0.5) * 2 * (a + inner), (rand() - 0.5) * 2 * inner, 0.4 + rand() * 2.5, 0.3 + rand() * 1.4, rand() * Math.PI, 0, 2 * Math.PI)
    g.fill()
  }
  g.restore()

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

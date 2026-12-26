import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import { preloadTextures } from './assets'
import { desktop } from './quality'
import { COVER, SOIL, once, type Area, type World } from './worldData'

/** the ground from above, painted from the map: a sharp picture of the neighbourhood and a coarser one out to the edge of the buildings */
export const PLAN = { near: 320, far: 960 }

// colours of the ground in the evening light
const AREA: Record<Exclude<Area['kind'], 'water'>, string> = {
  grass: '#617444', wood: '#4a5a36', field: '#8c835a', yard: '#74745e', paved: '#b2aca0', parking: '#6e6f74', canal: '#8a887c', pitch: '#679050',
  court: '#ba7b62', track: '#cd6b57', sand: '#c6b38e', rock: '#a6a093', rail: '#83786c', industrial: '#838278',
}
const LAND = ['#717557', '#50613a', '#6e794a', '#8c835a', '#7e7c71', '#a69f89', '#4d646e']

const GROUND = {
  Lawn: [2, 0.124, 0.159, 0.034],
  Wild: [2.6, 0.326, 0.302, 0.107],
  Wood: [2, 0.288, 0.248, 0.115],
  Soil: [3, 0.195, 0.132, 0.049],
  Gravel: [3, 0.294, 0.232, 0.143],
  Aerial: [15, 0.170, 0.123, 0.024],
} as const
const scans = Object.entries(GROUND)
const files = scans.map(([kind]) => `/assets/textures/ground_${kind.toLowerCase()}.webp`)
preloadTextures(files)

export function useGroundScans() {
  const textures = useLoader(TextureLoader, files)
  return useMemo(() => {
    for (const texture of textures) {
      texture.colorSpace = SRGBColorSpace
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.anisotropy = 4
    }
    return textures
  }, [textures])
}

export const groundScanUniforms = (textures: ReturnType<typeof useGroundScans>) =>
  Object.fromEntries(scans.map(([kind], i) => [`u${kind}`, { value: textures[i] }]))

export const groundScanShader = scans.map(([kind, [metres, r, g, b]]) => /* glsl */ `
uniform sampler2D u${kind};
vec3 scan${kind}(vec2 p, vec2 dx, vec2 dy) {
  float metres = ${metres.toFixed(1)};
  return ${kind === 'Aerial' ? 'textureGrad(uAerial, p / metres, dx / metres, dy / metres).rgb' : `scanGround(u${kind}, p / metres, dx / metres, dy / metres)`} / vec3(${r}, ${g}, ${b});
}`).join('')

const canvasOf = (size: number, pixel: (i: number) => [number, number, number, number]) => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) image.data.set(pixel(i), i * 4)
  ctx.putImageData(image, 0, 0)
  return canvas
}
const coverCanvas = (cover: Uint8Array, colours = LAND) => canvasOf(COVER.size, (i) => {
  const rgb = parseInt(colours[cover[i]].slice(1), 16)
  return [rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255]
})
/** fades out over the last eighth, where the land cover takes over */
const soilCanvas = (soil: Uint8Array) => canvasOf(SOIL.size, (i) => {
  const half = SOIL.size / 2
  const edge = 1 - Math.max(Math.abs(i % SOIL.size + 0.5 - half), Math.abs(Math.floor(i / SOIL.size) + 0.5 - half)) / half
  const [r, g, b] = soil.subarray(i * 3, i * 3 + 3)
  // open ground is never blue: from above that is the shade of trees
  return [r, g, Math.min(b, 0.8 * Math.min(r, g)), 255 * Math.min(1, edge * 8)]
})

/** ground that only has a general colour, which the real one can shine through */
const SOFT = new Set<Area['kind']>(['grass', 'wood', 'field', 'yard', 'industrial', 'sand', 'rock'])

/** land runs into other land over some metres, with no line between the two */
function soften(ctx: CanvasRenderingContext2D, metres: number, reach: number) {
  const small = document.createElement('canvas')
  small.width = small.height = Math.round(2 * reach / metres)
  const to = small.getContext('2d')!
  to.imageSmoothingQuality = 'high'
  to.drawImage(ctx.canvas, 0, 0, small.width, small.width)
  ctx.save()
  ctx.resetTransform()
  ctx.imageSmoothingEnabled = true
  ctx.globalAlpha = 1
  ctx.drawImage(small, 0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.restore()
}

function trace(ctx: CanvasRenderingContext2D, line: [number, number][], close = false) {
  ctx.beginPath()
  line.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)))
  if (close) ctx.closePath()
}

function pitchLines(ctx: CanvasRenderingContext2D, ring: [number, number][]) {
  // the two longest sides give the direction of the pitch
  let long = 0
  let turn = 0
  ring.forEach(([x, z], i) => {
    const [u, w] = ring[(i + 1) % ring.length]
    const length = Math.hypot(u - x, w - z)
    if (length > long) { long = length; turn = Math.atan2(w - z, u - x) }
  })
  if (long < 34) return
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const us = ring.map(([x, z]) => x * c + z * s)
  const vs = ring.map(([x, z]) => z * c - x * s)
  const box = [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)]
  const [w, h] = [box[2] - box[0], box[3] - box[1]]
  const inset = Math.min(w, h) * 0.05
  ctx.save()
  ctx.rotate(turn)
  ctx.translate(box[0] + inset, box[1] + inset)
  const [W, H] = [w - 2 * inset, h - 2 * inset]
  ctx.lineWidth = 0.3
  ctx.strokeStyle = 'rgba(214, 218, 204, 0.6)'
  ctx.strokeRect(0, 0, W, H)
  ctx.beginPath()
  ctx.moveTo(W / 2, 0)
  ctx.lineTo(W / 2, H)
  ctx.moveTo(W / 2 + H * 0.134, H / 2)
  ctx.arc(W / 2, H / 2, H * 0.134, 0, 7)
  ctx.stroke()
  for (const x of [0, W - W * 0.157]) ctx.strokeRect(x, H * 0.2, W * 0.157, H * 0.6)
  ctx.restore()
}

/** a round spot that is stamped many times */
function spot(stops: [number, string][]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [at, colour] of stops) shade.addColorStop(at, colour)
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 64, 64)
  return canvas
}

function paint(world: World, base: HTMLCanvasElement, soil: HTMLCanvasElement | null, reach: number, size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const px = size / (2 * reach)
  ctx.imageSmoothingQuality = 'high'
  const crop = COVER.size * reach / COVER.reach
  ctx.drawImage(base, COVER.size / 2 - crop / 2, COVER.size / 2 - crop / 2, crop, crop, 0, 0, size, size)
  ctx.setTransform(px, 0, 0, px, size / 2, size / 2)
  ctx.lineCap = ctx.lineJoin = 'round'
  const near = ([x, z]: [number, number]) => Math.abs(x) < reach * 1.3 && Math.abs(z) < reach * 1.3
  const areas = world.areas.filter(({ ring }) => ring.some(near))
  const fill = ({ kind, ring }: Area) => { trace(ctx, ring, true); ctx.fillStyle = AREA[kind as keyof typeof AREA]; ctx.fill() }
  for (const area of areas) {
    if (!SOFT.has(area.kind)) continue
    ctx.globalAlpha = area.kind === 'yard' || area.kind === 'industrial' ? 0.6 : 1
    fill(area)
  }
  soften(ctx, 9, reach)
  if (soil) {
    ctx.globalAlpha = 0.72
    ctx.drawImage(soil, -SOIL.reach, -SOIL.reach, 2 * SOIL.reach, 2 * SOIL.reach)
  }
  ctx.globalAlpha = 1
  for (const area of areas) {
    if (SOFT.has(area.kind) || area.kind === 'water') continue
    fill(area)
    if (area.kind === 'pitch') pitchLines(ctx, area.ring)
    if (area.kind === 'parking') { ctx.strokeStyle = '#9a9894'; ctx.lineWidth = 0.35; ctx.stroke() }
  }
  // houses and trees darken the ground they stand on
  ctx.shadowColor = 'rgba(6, 8, 14, 0.75)'
  ctx.shadowBlur = 3.2 * px
  ctx.fillStyle = '#3c3c3d'
  // all in one path: a blur for each of them takes ten times as long
  ctx.beginPath()
  for (const { ring } of world.buildings) if (ring.some(near)) { ring.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.closePath() }
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.imageSmoothingQuality = 'low'
  const shade = spot([[0.2, 'rgba(14, 18, 14, 0.5)'], [1, 'rgba(14, 18, 14, 0)']])
  const pool = spot([[0, 'rgba(120, 88, 52, 0.62)'], [0.45, 'rgba(94, 66, 38, 0.26)'], [1, 'rgba(80, 56, 32, 0)']])
  // from further off the crowns hide it
  if (px > 1.5) for (const t of world.trees) {
    if (!near([t.x, t.z])) continue
    const r = t.height * 0.34
    ctx.drawImage(shade, t.x - r, t.z - r, 2 * r, 2 * r)
  }
  // pools of light under the street lamps
  ctx.globalCompositeOperation = 'lighter'
  for (const [x, z] of world.lamps) {
    if (!near([x, z])) continue
    ctx.drawImage(pool, x - 12, z - 12, 24, 24)
  }
  // the stadium's own ground is modelled, not painted
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = '#000'
  ctx.shadowColor = '#000'
  ctx.shadowBlur = 2.5 * px
  for (const ring of world.own) { trace(ctx, ring, true); ctx.fill() }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

// four explicit weights and gravel as the remainder, so mipmaps blend land kinds.
const MATERIAL = ['#ff0000', '#00ff00', '#0000ff', '#ffffff', '#000000']
const COVER_MATERIAL = [1, 2, 1, 1, 1, 3, 4]
const AREA_MATERIAL: Record<Area['kind'], number> = {
  grass: 0, wood: 2, field: 1, yard: 3, paved: 4, parking: 4, water: 4, pitch: 0,
  court: 4, track: 3, sand: 3, rock: 4, rail: 4, industrial: 4, canal: 4,
}

function materialMap(world: World) {
  const size = desktop ? 1024 : 512
  const reach = PLAN.far
  const base = coverCanvas(world.cover, COVER_MATERIAL.map(i => MATERIAL[i]))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const crop = COVER.size * reach / COVER.reach
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(base, COVER.size / 2 - crop / 2, COVER.size / 2 - crop / 2, crop, crop, 0, 0, size, size)
  ctx.setTransform(size / (2 * reach), 0, 0, size / (2 * reach), size / 2, size / 2)
  const areas = world.areas.filter(({ ring }) => ring.some(([x, z]) => Math.abs(x) < reach * 1.3 && Math.abs(z) < reach * 1.3))
  for (const soft of [true, false]) {
    for (const { kind, ring } of areas) {
      if (SOFT.has(kind) !== soft) continue
      trace(ctx, ring, true)
      ctx.fillStyle = MATERIAL[AREA_MATERIAL[kind]]
      ctx.fill()
    }
    if (soft) soften(ctx, 26, reach)
  }
  const data = ctx.getImageData(0, 0, size, size).data
  for (let i = 0; i < data.length; i += 4) {
    const soil = Math.min(data[i], data[i + 1], data[i + 2])
    data[i] -= soil
    data[i + 1] -= soil
    data[i + 2] -= soil
    data[i + 3] = soil
  }
  const map = new DataTexture(data, size, size)
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.flipY = true
  map.needsUpdate = true
  return map
}

const size = desktop ? 2048 : 1024
export const planTextures = once((world: World) => {
  const base = coverCanvas(world.cover)
  const soil = world.soil.length ? soilCanvas(world.soil) : null
  const cover = new CanvasTexture(base)
  cover.colorSpace = SRGBColorSpace
  return { near: paint(world, base, soil, PLAN.near, size), far: paint(world, base, soil, PLAN.far, size), cover, materials: materialMap(world) }
})

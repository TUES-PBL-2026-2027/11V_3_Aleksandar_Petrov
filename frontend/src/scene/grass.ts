import { useCallback, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { RepeatWrapping, SRGBColorSpace } from 'three'
import type { CanvasTexture, Material } from 'three'
import { preloadTextures } from './assets'
import { rng } from '../rng'
import { PITCH } from '../stadium/geometry'
import { paint } from './canvasTextures'
import { TURF } from './layout'

/** the pitch plane, in whole metres round the turf */
export const AREA = { x: Math.ceil(TURF.x * 2), z: Math.ceil(TURF.z * 2) }
/** the turf colour outside the boards */
export const SURROUND = '#2b452e'
export const GRASS_NORMAL_SCALE: [number, number] = [0.5, 0.5]

// grass detail tiles every 2 m
const GRASS_TILE = 2
const GRASS_MAPS = [
  '/assets/textures/grass_color.jpg',
  '/assets/textures/grass_normal.jpg',
]
preloadTextures(GRASS_MAPS)

const hash = (i: number, j: number) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return s - Math.floor(s)
}
// the lawn asks for the same few cells a million times over, and the sine is the slow part
const cells = new Map<number, number>()
const cell = (i: number, j: number) => {
  const key = i * 65536 + j
  let value = cells.get(key)
  if (value === undefined) cells.set(key, value = hash(i, j))
  return value
}
/** smooth value noise in 0..1, one cell per unit */
export function noise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z)
  const u = x - i, v = z - j
  const fx = u * u * (3 - 2 * u), fz = v * v * (3 - 2 * v)
  const a = cell(i, j), b = cell(i + 1, j), c = cell(i, j + 1), d = cell(i + 1, j + 1)
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz
}

/** the same noise for one row of a picture at a time: `at` are the x of its columns */
export function noiseRows(at: number[]) {
  const columns = at.map((x) => { const i = Math.floor(x), u = x - i; return { i, f: u * u * (3 - 2 * u) } })
  const first = Math.min(...columns.map(({ i }) => i))
  const cols = Int32Array.from(columns, ({ i }) => i - first)
  const fades = Float64Array.from(columns, ({ f }) => f)
  const count = Math.max(...cols) + 2
  const line = (j: number) => Float64Array.from({ length: count }, (_, i) => hash(first + i, j))
  let j = NaN, upper = line(0), lower = upper
  return (z: number, out: Float64Array) => {
    const row = Math.floor(z), v = z - row
    if (row !== j) { upper = line(row); lower = line(row + 1); j = row }
    const fz = v * v * (3 - 2 * v)
    for (let k = 0; k < out.length; k++) {
      const i = cols[k], fx = fades[k]
      const a = upper[i], b = upper[i + 1], c = lower[i], d = lower[i + 1]
      out[k] = a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz
    }
  }
}

// metres one repeat of the blade picture covers up close
const BLADE_TILE = 0.8
let blades: CanvasTexture | undefined
/** short light and dark strokes of 1 to 3 cm on mid grey, repeating */
function bladeTexture() {
  if (blades) return blades
  const size = 256
  const rand = rng(2005)
  blades = paint(size, size, (g) => {
    g.fillStyle = 'rgb(128,128,128)'
    g.fillRect(0, 0, size, size)
    g.lineCap = 'round'
    for (let i = 0; i < 5200; i++) {
      const [x, z] = [rand() * size, rand() * size]
      const a = (rand() - 0.5) * 2.2
      const length = 3 + rand() * 7
      const [dx, dz] = [Math.cos(a) * length, Math.sin(a) * length]
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)'
      g.lineWidth = 1.2 + rand() * 1.4
      // drawn again across the edges so the tile has no seam
      for (const ox of x + dx > size ? [0, -size] : [0]) for (const oz of z + dz > size ? [0, -size] : z + dz < 0 ? [0, size] : [0]) {
        g.beginPath()
        g.moveTo(x + ox, z + oz)
        g.lineTo(x + ox + dx, z + oz + dz)
        g.stroke()
      }
    }
  }, false)
  return blades
}

/** the grass detail for a surface whose uvs span `span` metres, shifted by `offset` tiles so it lines up with the pitch; `stripe` is the mowing width, 0 for unmown */
export function useGrass(span: [number, number], offset: [number, number] = [0, 0], stripe = 0) {
  const [color, bump] = useTexture(GRASS_MAPS, ([albedo]) => {
    albedo.colorSpace = SRGBColorSpace
    albedo.wrapS = albedo.wrapT = RepeatWrapping
    albedo.anisotropy = 8
  })
  const [sx, sz] = span
  const [ox, oz] = offset
  const normal = useMemo(() => {
    const map = bump.clone()
    map.wrapS = map.wrapT = RepeatWrapping
    map.repeat.set(sx / GRASS_TILE, sz / GRASS_TILE)
    map.offset.set(ox, oz)
    map.anisotropy = 8
    return map
  }, [bump, sx, sz, ox, oz])
  const addGrassDetail = useCallback<Material['onBeforeCompile']>((shader) => {
    shader.uniforms.grassColorMap = { value: color }
    shader.uniforms.grassBlades = { value: bladeTexture() }
    // a uniform, so mown and unmown grass share one program
    shader.uniforms.grassStripe = { value: stripe }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTurf;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTurf = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
        uniform sampler2D grassColorMap;
        uniform sampler2D grassBlades;
        uniform float grassStripe;
        varying vec2 vTurf;`)
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        float grass = texture2D( grassColorMap, vNormalMapUv ).g;
        diffuseColor.rgb *= mix( 1.0, clamp( grass / 0.23, 0.45, 1.7 ), 0.65 );
        float footprint = length( fwidth( vTurf ) );
        float blade = texture2D( grassBlades, vTurf / ${BLADE_TILE.toFixed(2)} ).r - 0.5;
        float clump = texture2D( grassBlades, vTurf.yx / 4.7 ).r - 0.5;
        diffuseColor.rgb *= 1.0 + blade * 1.5 * ( 1.0 - smoothstep( 0.02, 0.12, footprint ) )
          + clump * 0.8 * ( 1.0 - smoothstep( 0.1, 0.6, footprint ) );
      `)
      .replace('#include <opaque_fragment>', `
        {
          vec3 toEye = normalize( vViewPosition );
          float grazing = 1.0 - abs( dot( toEye, normalize( mat3( viewMatrix ) * vec3( 0.0, 1.0, 0.0 ) ) ) );
          float mown = 0.0;
          if ( grassStripe > 0.0 ) {
            float phase = PI * ( vTurf.x + ${(PITCH.length / 2).toFixed(2)} ) / grassStripe;
            // blades bent away from the eye catch the light, towards it they look dark
            mown = clamp( sin( phase ) / max( fwidth( phase ), 0.04 ), -1.0, 1.0 ) * dot( toEye, mat3( viewMatrix ) * vec3( 1.0, 0.0, 0.0 ) );
          }
          outgoingLight *= 1.0 + 0.16 * grazing * grazing * grazing + 0.14 * mown;
        }
        #include <opaque_fragment>
      `)
  }, [color, stripe])
  return { normal, addGrassDetail }
}

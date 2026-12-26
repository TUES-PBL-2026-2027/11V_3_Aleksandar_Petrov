import { useLoader } from '@react-three/fiber'
import { RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from 'three'
import { preloadTextures } from './assets'

export type SurfaceKind = 'metal' | 'paving' | 'rubber'

// linear equivalents of the prepared albedo midtones (sRGB 176, 148 and 158)
export const SURFACE_MEAN: Record<SurfaceKind, number> = { metal: 0.434, paving: 0.296, rubber: 0.342 }

export const SURFACE_METRES: Record<SurfaceKind, number> = {
  metal: 3,
  paving: 4,
  rubber: 2,
}

type SurfaceSet = { map: Texture; normalMap: Texture; roughnessMap?: Texture }

const FILES: Record<SurfaceKind, string[]> = {
  metal: ['/assets/textures/metal_color.jpg', '/assets/textures/metal_normal.jpg', '/assets/textures/metal_roughness.jpg'],
  paving: ['/assets/textures/paving_color.jpg', '/assets/textures/paving_normal.jpg'],
  rubber: ['/assets/textures/rubber_color.jpg', '/assets/textures/rubber_normal.jpg'],
}

export const preloadSurface = (kind: SurfaceKind) => preloadTextures(FILES[kind])
preloadSurface('metal')
preloadSurface('paving')

// configure each loader result before its first GPU upload
const prepared = new WeakMap<Texture, SurfaceSet>()

function prepare(kind: SurfaceKind, textures: Texture[]): SurfaceSet {
  const [map, normalMap, roughnessMap] = textures
  const cached = prepared.get(map)
  if (cached) return cached
  const metres = SURFACE_METRES[kind]
  map.colorSpace = SRGBColorSpace
  for (const texture of textures) {
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.repeat.set(1 / metres, 1 / metres)
    texture.anisotropy = 4
  }
  const set = { map, normalMap, roughnessMap }
  prepared.set(map, set)
  return set
}

export function useSurface(kind: SurfaceKind): SurfaceSet {
  return prepare(kind, useLoader(TextureLoader, FILES[kind]))
}

import { useLayoutEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { RepeatWrapping, type Texture } from 'three'
import { COLORS } from '../colors'
import { paint } from './canvasTextures'
import { useGrain } from './grain'
import { look } from './layout'

const FILES = {
  map: '/assets/textures/concrete_color.jpg',
  normalMap: '/assets/textures/concrete_normal.jpg',
}
// real size of one Concrete034 tile in metres
const TILE = { u: 1.1, v: 0.55 }
// one repeat of the painted map: four tiles each way, one formwork panel wide and two high
const SHEET = { u: 4 * TILE.u, v: 4 * TILE.v, w: 1024, h: 512 }

/** the scanned concrete, darkened by its age, with the thin joints between formwork panels */
function castTexture(tile: CanvasImageSource) {
  const { w, h } = SHEET
  const t = paint(w, h, (g) => {
    for (let x = 0; x < w; x += w / 4) for (let y = 0; y < h; y += h / 4) g.drawImage(tile, x, y, w / 4, h / 4)
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = look.weathered ? '#b4b2ad' : '#e9e8e5'
    g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = 'rgba(40,38,34,0.3)'
    g.fillRect(0, 0, 3, h)
    g.fillStyle = 'rgba(235,232,224,0.14)'
    g.fillRect(3, 0, 2, h)
  })
  t.repeat.set(1 / SHEET.u, 1 / SHEET.v)
  return t
}

// painted once and shared by every user of the hook
const cast = new WeakMap<Texture, Texture>()
function castMap(loaded: Texture) {
  let map = cast.get(loaded)
  if (!map) cast.set(loaded, map = castTexture(loaded.image as CanvasImageSource))
  return map
}

/** the concrete of every terrace, front wall, side wall and stair, in one place. it stays fully rough, so nothing glares */
export function useConcrete() {
  const loaded = useTexture(FILES)
  const grain = useGrain()
  const textures = useMemo(() => ({ ...loaded, map: castMap(loaded.map) }), [loaded])
  useLayoutEffect(() => {
    textures.normalMap.repeat.set(1 / TILE.u, 1 / TILE.v)
    for (const tex of Object.values(textures)) {
      tex.anisotropy = 4
      tex.wrapS = tex.wrapT = RepeatWrapping
    }
  }, [textures])
  return { maps: { ...textures, ...grain('concrete') }, color: look.concrete ?? (look.weathered ? '#ffffff' : COLORS.concrete) }
}

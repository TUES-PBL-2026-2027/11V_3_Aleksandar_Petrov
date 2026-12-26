import { useLayoutEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { RepeatWrapping, type Texture } from 'three'
import { preloadTextures } from './assets'
import { COLORS } from '../colors'
import { paint } from './canvasTextures'
import { useGrain } from './grain'
import { look } from './layout'
import { preloadPicture, useCrest } from './useCrest'

const COLOR = '/assets/textures/concrete_color.jpg'
const NORMAL = '/assets/textures/concrete_normal.jpg'
preloadPicture(COLOR)
preloadTextures(NORMAL)
// real size of one Concrete034 tile in metres
const TILE = { u: 1.1, v: 0.55 }
// one repeat of the painted map: four tiles each way, one formwork panel wide and two high
const SHEET = { u: 4 * TILE.u, v: 4 * TILE.v, w: 1024, h: 512 }

/** the scanned concrete, darkened by its age, with the thin joints between formwork panels */
function castTexture(tile: HTMLImageElement | null) {
  const { w, h } = SHEET
  const t = paint(w, h, (g) => {
    if (tile) for (let x = 0; x < w; x += w / 4) for (let y = 0; y < h; y += h / 4) g.drawImage(tile, x, y, w / 4, h / 4)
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
const cast = new Map<HTMLImageElement | null, Texture>()
function castMap(tile: HTMLImageElement | null) {
  let map = cast.get(tile)
  if (!map) cast.set(tile, map = castTexture(tile))
  return map
}

/** the concrete of every terrace, front wall, side wall and stair, in one place. it stays fully rough, so nothing glares */
export function useConcrete() {
  const tile = useCrest(COLOR)
  const normalMap = useTexture(NORMAL)
  const grain = useGrain()
  const textures = useMemo(() => ({ map: castMap(tile), normalMap }), [tile, normalMap])
  useLayoutEffect(() => {
    textures.normalMap.repeat.set(1 / TILE.u, 1 / TILE.v)
    for (const tex of Object.values(textures)) {
      tex.anisotropy = 4
      tex.wrapS = tex.wrapT = RepeatWrapping
    }
  }, [textures])
  return { maps: { ...textures, ...grain('concrete') }, color: look.concrete ?? (look.weathered ? '#ffffff' : COLORS.concrete) }
}

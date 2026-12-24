import { useLayoutEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { RepeatWrapping, type Texture } from 'three'
import { COLORS } from '../colors'
import { rng } from '../rng'
import { paint } from './canvasTextures'
import { look } from './layout'

const FILES = {
  map: '/assets/textures/concrete_color.jpg',
  normalMap: '/assets/textures/concrete_normal.jpg',
}
// real size of one Concrete034 tile in metres
const TILE = { u: 1.1, v: 0.55 }
// one repeat of the weathered map in metres
const WEATHERED = { u: 4, v: 2, px: 128 }
// the newer concrete's repeat: whole Concrete034 tiles, four each way
const NEWER = { u: 4 * TILE.u, v: 4 * TILE.v, w: 1024, h: 512 }

export type ConcreteMaps = Record<keyof typeof FILES, Texture>

type Draw = (x: number, y: number) => void

/** poured concrete with a few years on it: broad damp patches, rain runoff and pores, painted to tile (features wrap round the edges) */
function wornTexture(tile: CanvasImageSource | null) {
  const [w, h] = tile ? [NEWER.w, NEWER.h] : [WEATHERED.u * WEATHERED.px, WEATHERED.v * WEATHERED.px]
  // old stands carry the full wear, newer ones about half
  const age = tile ? 0.55 : 1
  const rand = rng(1963)
  const t = paint(w, h, (g) => {
    if (tile) {
      const [tw, th] = [w * TILE.u / NEWER.u, h * TILE.v / NEWER.v]
      for (let x = 0; x < w; x += tw) for (let y = 0; y < h; y += th) g.drawImage(tile, x, y, tw, th)
    } else {
      g.fillStyle = '#888682'
      g.fillRect(0, 0, w, h)
    }
    const wrapped = (x: number, y: number, draw: Draw) => {
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) draw(x + dx, y + dy)
    }
    for (let k = 0; k < 40; k++) {
      const [x, y, r] = [rand() * w, rand() * h, 30 + rand() * 100]
      const tone = rand() < 0.7 ? `rgba(34,33,30,${(0.07 + rand() * 0.1) * age})` : `rgba(190,188,180,${0.1 * age})`
      wrapped(x, y, (cx, cy) => {
        const blot = g.createRadialGradient(cx, cy, 0, cx, cy, r)
        blot.addColorStop(0, tone)
        blot.addColorStop(1, 'rgba(0,0,0,0)')
        g.fillStyle = blot
        g.fillRect(cx - r, cy - r, r * 2, r * 2)
      })
    }
    for (const x of [0, w * 0.48]) {
      wrapped(x, 0, (cx, cy) => {
        g.fillStyle = `rgba(35,32,28,${0.27 * age})`
        g.fillRect(cx - 2, cy, 3, h)
        g.fillStyle = `rgba(229,224,210,${0.18 * age})`
        g.fillRect(cx + 1, cy, 2, h)
      })
      for (let k = 0; k < 26; k++) {
        const [u, y, len, width] = [x + (rand() - 0.5) * w * 0.16, rand() * h, (0.2 + rand() * 0.72) * h, (0.005 + rand() * 0.045) * w]
        const alpha = (0.11 + rand() * 0.18) * age
        wrapped(u, y, (cx, cy) => {
          const streak = g.createLinearGradient(0, cy, 0, cy + len)
          streak.addColorStop(0, 'rgba(26,25,22,0)')
          streak.addColorStop(0.13, `rgba(26,25,22,${alpha})`)
          streak.addColorStop(1, 'rgba(26,25,22,0)')
          g.fillStyle = streak
          g.fillRect(cx, cy, width, len)
        })
      }
    }
    const px = g.getImageData(0, 0, w, h)
    for (let i = 0; i < px.data.length; i += 4) {
      const pore = rand() < 0.006 ? -40 * age : 0
      const n = (rand() - 0.5) * 16 * age + pore
      px.data[i] += n
      px.data[i + 1] += n
      px.data[i + 2] += n
    }
    g.putImageData(px, 0, 0)
  })
  const size = tile ? NEWER : WEATHERED
  t.repeat.set(1 / size.u, 1 / size.v)
  return t
}

// painted once and shared by every user of the hook
const worn = new WeakMap<Texture, Texture>()
function wornMap(loaded: Texture) {
  let map = worn.get(loaded)
  if (!map) worn.set(loaded, map = wornTexture(look.weathered ? null : loaded.image as CanvasImageSource))
  return map
}

/**
 * the concrete of every terrace, front wall, side wall and stair, in one place: the open-air old stands get the dark weathered map,
 * the other stadiums the Concrete034 tile with lighter wear. both carry its normal map and stay fully rough, so nothing glares
 */
export function useConcrete() {
  const loaded = useTexture(FILES)
  const maps = useMemo<ConcreteMaps>(() => ({ ...loaded, map: wornMap(loaded.map) }), [loaded])
  useLayoutEffect(() => {
    maps.normalMap.repeat.set(1 / TILE.u, 1 / TILE.v)
    for (const tex of Object.values(maps)) {
      tex.anisotropy = 4
      tex.wrapS = tex.wrapT = RepeatWrapping
    }
  }, [maps])
  return { maps, color: look.concrete ?? (look.weathered ? '#ffffff' : COLORS.concrete) }
}

import { useMemo } from 'react'
import { type BufferGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { noRaycast } from './band'
import { GROUND, emptyParts } from './lautaParts'
import { LautaPartsMesh } from './LautaPartsMesh'
import { BANNER, bannerTexture, emblemTexture, pavingTexture, shieldTexture } from './lautaStandsArt'
import { FRONT, buildBody, frontRuns } from './lautaStandsBody'
import { STANDS } from './lautaStandsKit'
import { bandFace, buildStreet } from './lautaStandsStreet'
import { kit, type Point } from './standKit'
import { useCrest } from './useCrest'

const PAVED = { from: 18.2, to: 31.2, past: 4 }
const EMBLEM = { y: 7.25, size: 5.8 }

function build() {
  const parts = emptyParts()
  const banners: BufferGeometry[] = []
  const paving: BufferGeometry[] = []
  for (const stand of STANDS) {
    const k = kit(stand.slot)
    buildBody(k, parts, stand)
    buildStreet(k, parts, stand)
    for (const [from, to] of frontRuns(stand)) {
      // whole pairs, stretched to cover the run
      const pair = BANNER.name + BANNER.year
      const pairs = Math.max(1, Math.round((to - from) / pair))
      const scale = (to - from - 0.1) / (pairs * pair)
      const split = BANNER.name / pair
      let at = from + 0.05
      for (let i = 0; i < 2 * pairs; i++) {
        const w = (i % 2 ? BANNER.year : BANNER.name) * scale
        banners.push(k.card([at + w / 2, 1.28, FRONT.back - 0.02], w - 0.04, BANNER.high, 0, i % 2 ? [split, 1] : [0, split]))
        at += w
      }
    }
    const x = stand.half + PAVED.past
    paving.push(k.quad([[-x, GROUND + 0.02, PAVED.from], [x, GROUND + 0.02, PAVED.from], [x, GROUND + 0.02, PAVED.to], [-x, GROUND + 0.02, PAVED.to]]))
  }
  // pictures that face the street have their u running the other way
  const facing = (k: ReturnType<typeof kit>, w: number, y0: number, y1: number, back: (y: number) => number) => {
    const corners: Point[] = [[-w / 2, y0, back(y0)], [w / 2, y0, back(y0)], [w / 2, y1, back(y1)], [-w / 2, y1, back(y1)]]
    return k.quad(corners, [new Vector2(1, 0), new Vector2(0, 0), new Vector2(0, 1), new Vector2(1, 1)])
  }
  return {
    parts,
    banners: mergeGeometries(banners)!,
    paving: mergeGeometries(paving)!,
    emblem: facing(kit('E'), EMBLEM.size, EMBLEM.y - EMBLEM.size / 2, EMBLEM.y + EMBLEM.size / 2, (y) => bandFace(y) + 0.08),
    shield: facing(kit('S'), 3.9, 7.5, 11.9, () => 24),
  }
}

/** Бесика, Южна and Спортклуб round their seats: roofs, columns, entrances, ends and the street side */
export function LautaStands() {
  const g = useMemo(build, [])
  const maps = useMemo(() => ({ banner: bannerTexture(), paving: pavingTexture() }), [])
  const logo = useCrest()
  const crest = useMemo(() => logo && { emblem: emblemTexture(logo), shield: shieldTexture(logo) }, [logo])
  const picture = (geometry: BufferGeometry, map: typeof maps.banner, glow: number) => <mesh geometry={geometry} raycast={noRaycast}>
    <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={glow} roughness={0.85} alphaTest={0.5} side={2} />
  </mesh>
  return <>
    <LautaPartsMesh parts={g.parts} />
    {picture(g.banners, maps.banner, 0.16)}
    <mesh geometry={g.paving} raycast={noRaycast} receiveShadow>
      <meshStandardMaterial map={maps.paving} emissive="#ffffff" emissiveMap={maps.paving} emissiveIntensity={0.06} roughness={0.95} side={2} />
    </mesh>
    {crest && picture(g.emblem, crest.emblem, 0.6)}
    {crest && picture(g.shield, crest.shield, 0.3)}
  </>
}

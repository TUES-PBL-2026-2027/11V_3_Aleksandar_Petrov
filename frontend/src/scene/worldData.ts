import { useLoader } from '@react-three/fiber'
import { FileLoader } from 'three'
import { worldUrl } from '../preloadViewer'
import { currentVenue } from '../venues'

export const BUILDING_KINDS = ['house', 'panel', 'flats', 'office', 'hall', 'shed', 'church'] as const
export type BuildingKind = (typeof BUILDING_KINDS)[number]
/** in metres, corners counterclockwise in x and z */
export interface Building { kind: BuildingKind; height: number; levels: number; roof: 'flat' | 'gabled' | 'hipped'; tone: [number, number, number]; wall?: string; ring: [number, number][] }
export interface Tree { x: number; z: number; height: number; conifer: boolean }
/** nose along `turn`, from x towards z; `y` only where it stands on the stadium's own modelled ground */
export interface Car { x: number; z: number; turn: number; y?: number }
export const ROAD_KINDS = ['street', 'pavement', 'path', 'rail', 'water'] as const
export interface Road { kind: (typeof ROAD_KINDS)[number]; width: number; main: boolean; line: [number, number][] }
export const AREA_KINDS = ['grass', 'wood', 'field', 'yard', 'paved', 'parking', 'water', 'pitch', 'court', 'track', 'sand', 'rock', 'rail', 'industrial', 'canal'] as const
export interface Area { kind: (typeof AREA_KINDS)[number]; ring: [number, number][] }
export interface FarBuilding { x: number; z: number; long: number; short: number; turn: number; height: number }
/** foot, top, radius below, radius above, sides (0 a dome, 4 a square with half a side as radius), colour, x, z */
export type LandmarkPart = [number, number, number, number, number, string, number, number]
/** foot is null for one that stands on the built ground; further ones stand on its edge, scaled to look the same from the stadium */
export interface Landmark { x: number; z: number; foot: number | null; scale: number; turn: number; parts: LandmarkPart[] }
export interface World {
  buildings: Building[]; trees: Tree[]; roads: Road[]; areas: Area[]; lamps: [number, number][]; cars: Car[]; far: FarBuilding[]
  masts: { x: number; z: number; height: number; kind: string }[]
  landmarks: Landmark[]
  /** ground that belongs to the modelled stadium */
  own: [number, number][][]
  /** kinds of land on a COVER.size square over COVER.reach metres each way */
  cover: Uint8Array
  /** the same past the modelled ground, on a COVER.size square over COUNTRY metres each way */
  country: Uint8Array
  /** the real colour of the open ground, rgb on a SOIL.size square; empty where the satellite picture is no good */
  soil: Uint8Array
  axis: number[]
  /** metres above the ground right outside the stadium, out to COUNTRY */
  ground: (x: number, z: number) => number
}
export const COVER = { size: 256, reach: 3000 }
/** how far the real land goes on, metres each way */
export const COUNTRY = 17000
export const SOIL = { size: 100, reach: 600 }

/** what scripts/world.py writes */
export interface RawWorld {
  axis: number[]; land: string; buildings: [number, number, number, number, [number, number, number], string | 0, number[]][]; trees: string; roads: [number, number, number, number[]][]
  areas: [number, number[]][]; lamps: string; cars: string; masts: [number, number, number, string][]; landmarks: [number, number, number | null, number, number, LandmarkPart[]][]; own: number[][]; cover: string; country: { land: string; cover: string }; soil: string; far: string
}

const bytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
const shorts = (text: string) => new Int16Array(bytes(text).buffer)
const rows = (text: string, width: number) => {
  const flat = shorts(text)
  return Array.from({ length: flat.length / width }, (_, i) => Array.from(flat.subarray(i * width, (i + 1) * width)))
}
const points = (flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i): [number, number] => [flat[i * 2] / 10, flat[i * 2 + 1] / 10])
/** LYING in scripts/world.py */
const ON_LAND = -32768
const ROOFS = ['flat', 'gabled', 'hipped'] as const

/** height between the crossings of an uneven grid, the edge value outside it */
export function groundOf(axis: number[], land: ArrayLike<number>) {
  const n = axis.length
  const find = (v: number): [number, number] => {
    let lo = 0
    let hi = n - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (axis[mid] <= v) lo = mid
      else hi = mid
    }
    return [lo, Math.min(1, Math.max(0, (v - axis[lo]) / (axis[hi] - axis[lo])))]
  }
  return (x: number, z: number) => {
    const [i, u] = find(x)
    const [j, v] = find(z)
    const at = (a: number, b: number) => land[b * n + a] / 10
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  }
}

/** the fine heights round the stadium, running into the coarse ones of the country past their edge */
function wholeGround(raw: RawWorld) {
  const fine = groundOf(raw.axis, shorts(raw.land))
  const coarse = groundOf(Array.from({ length: 129 }, (_, i) => (i / 64 - 1) * COUNTRY), shorts(raw.country.land))
  const edge = raw.axis[raw.axis.length - 1]
  return (x: number, z: number) => {
    const past = Math.max(Math.abs(x), Math.abs(z)) / edge - 1
    if (past <= 0) return fine(x, z)
    const k = Math.min(1, past / 0.15)
    return fine(x, z) * (1 - k) + coarse(x, z) * k
  }
}

/** the close land cover is empty in its corners: the coarse one knows what lies there */
function wholeCover(cover: Uint8Array, country: Uint8Array) {
  const { size, reach } = COVER
  const coarse = (i: number) => Math.floor((((i + 0.5) / size * 2 - 1) * reach / COUNTRY + 1) / 2 * size)
  return cover.map((kind, i) => kind || country[coarse(Math.floor(i / size)) * size + coarse(i % size)])
}

export function decodeWorld(raw: RawWorld): World {
  const country = bytes(raw.country.cover)
  return {
    axis: raw.axis,
    ground: wholeGround(raw),
    buildings: raw.buildings.map(([kind, height, levels, roof, tone, wall, ring]) => ({ kind: BUILDING_KINDS[kind], height: height / 10, levels, roof: ROOFS[roof], tone, wall: wall || undefined, ring: points(ring) })),
    trees: rows(raw.trees, 3).map(([x, z, h]) => ({ x: x / 10, z: z / 10, height: (h >> 1) / 10, conifer: !!(h & 1) })),
    roads: raw.roads.map(([kind, width, main, line]) => ({ kind: ROAD_KINDS[kind], width, main: !!main, line: points(line) })),
    areas: raw.areas.map(([kind, ring]) => ({ kind: AREA_KINDS[kind], ring: points(ring) })),
    lamps: rows(raw.lamps, 2).map(([x, z]) => [x / 10, z / 10]),
    cars: rows(raw.cars, 4).map(([x, z, turn, y]) => ({ x: x / 10, z: z / 10, turn: turn * Math.PI / 180, y: y === ON_LAND ? undefined : y / 100 })),
    masts: raw.masts.map(([x, z, height, kind]) => ({ x, z, height, kind })),
    landmarks: raw.landmarks.map(([x, z, foot, scale, turn, parts]) => ({ x, z, foot, scale, turn, parts })),
    own: raw.own.map(points),
    cover: wholeCover(bytes(raw.cover), country),
    country,
    soil: bytes(raw.soil),
    far: rows(raw.far, 6).map(([x, z, long, short, turn, height]) => ({ x: x / 10, z: z / 10, long: long / 10, short: short / 10, turn: turn * Math.PI / 180, height: height / 10 })),
  }
}

const asJson = (loader: FileLoader<unknown>) => { loader.setResponseType('json') }
// before anything is drawn, or every part that waits for it is built twice
if (currentVenue) useLoader.preload(FileLoader, worldUrl(currentVenue.spec.id), asJson)
/** made once for each world: react builds a part again whenever something in it still loads */
export function once<K extends object, T>(make: (key: K) => T) {
  const made = new WeakMap<K, { value: T }>()
  return (key: K) => {
    if (!made.has(key)) made.set(key, { value: make(key) })
    return made.get(key)!.value
  }
}
const decoded = once(decodeWorld)
export function useWorld(id: string): World {
  const raw = useLoader(FileLoader, worldUrl(id), asJson) as unknown as RawWorld
  return decoded(raw)
}

/** the same number between 0 and 1 for the same input */
export const chance = (...key: number[]) => {
  const v = Math.sin(key.reduce((sum, k, i) => sum + k * [12.9898, 78.233, 37.719][i % 3], 0)) * 43758.5453
  return v - Math.floor(v)
}

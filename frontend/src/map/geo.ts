import type { Venue } from '../venues'

export interface CityCluster {
  name: string
  center: [number, number]
  bounds: [[number, number], [number, number]]
  venues: Venue[]
  satellite: 'esri' | 'google'
}

const METERS_PER_DEG_LAT = 111_320

/** Group venues by city name and compute each city's centroid and camera bounds. */
export function buildCities(list: Venue[]): CityCluster[] {
  const byCity = new Map<string, Venue[]>()
  for (const v of list) {
    const arr = byCity.get(v.spec.city)
    if (arr) arr.push(v)
    else byCity.set(v.spec.city, [v])
  }
  return [...byCity.entries()].map(([name, group]) => {
    let minLng = Infinity
    let maxLng = -Infinity
    let minLat = Infinity
    let maxLat = -Infinity
    let sumLng = 0
    let sumLat = 0
    for (const { coords: [lng, lat] } of group) {
      sumLng += lng
      sumLat += lat
      if (lng < minLng) minLng = lng
      if (lng > maxLng) maxLng = lng
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    }
    const center: [number, number] = [sumLng / group.length, sumLat / group.length]
    const minSpanLng = 0.036
    const minSpanLat = 0.024
    const halfLng = Math.max((maxLng - minLng) / 2, minSpanLng / 2)
    const halfLat = Math.max((maxLat - minLat) / 2, minSpanLat / 2)
    const midLng = (minLng + maxLng) / 2
    const midLat = (minLat + maxLat) / 2
    return {
      name,
      center,
      bounds: [
        [midLng - halfLng, midLat - halfLat],
        [midLng + halfLng, midLat + halfLat],
      ],
      venues: group,
      satellite: group.some((v) => v.satellite) ? 'esri' : 'google',
    }
  })
}

/**
 * Return the closed GeoJSON polygon for a stadium's map outline.
 * Prefers the manually traced outline matched to satellite imagery; falls back to an oriented superellipse.
 */
export function stadiumFootprintGeoJSON(venue: Venue, segments = 48) {
  if (venue.outline && venue.outline.length >= 4) {
    const first = venue.outline[0]
    const last = venue.outline[venue.outline.length - 1]
    const ring = first[0] === last[0] && first[1] === last[1] ? venue.outline : [...venue.outline, first]
    return {
      type: 'Feature' as const,
      properties: { id: venue.spec.id, name: venue.spec.name, club: venue.spec.club.name },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [ring],
      },
    }
  }
  const [lng0, lat0] = venue.coords
  const [lengthM, widthM] = venue.footprint
  const a = lengthM / 2
  const b = widthM / 2
  const rad = (venue.bearing * Math.PI) / 180
  const ux = Math.sin(rad)
  const uy = Math.cos(rad)
  const vx = Math.cos(rad)
  const vy = -Math.sin(rad)
  const metersPerDegLng = METERS_PER_DEG_LAT * Math.cos((lat0 * Math.PI) / 180)
  const exp = 2 / 2.8
  const ring: [number, number][] = []
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2
    const ct = Math.cos(t)
    const st = Math.sin(t)
    const localAlong = Math.sign(ct) * Math.pow(Math.abs(ct), exp) * a
    const localAcross = Math.sign(st) * Math.pow(Math.abs(st), exp) * b
    const eastM = localAlong * ux + localAcross * vx
    const northM = localAlong * uy + localAcross * vy
    ring.push([lng0 + eastM / metersPerDegLng, lat0 + northM / METERS_PER_DEG_LAT])
  }
  ring.push(ring[0])
  return {
    type: 'Feature' as const,
    properties: { id: venue.spec.id, name: venue.spec.name, club: venue.spec.club.name },
    geometry: {
      type: 'Polygon' as const,
      coordinates: [ring],
    },
  }
}

/** Ray-casting point-in-polygon check for [lng, lat] against a closed polygon ring. */
export function pointInRing([x, y]: [number, number], ring: [number, number][]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Distance in metres between two [lng, lat] points (equirectangular approximation, accurate within Bulgaria). */
export function distanceMeters(a: [number, number], b: [number, number]): number {
  const meanLat = ((a[1] + b[1]) / 2) * (Math.PI / 180)
  const dx = (b[0] - a[0]) * METERS_PER_DEG_LAT * Math.cos(meanLat)
  const dy = (b[1] - a[1]) * METERS_PER_DEG_LAT
  return Math.hypot(dx, dy)
}

export interface Padding { top: number; bottom: number; left: number; right: number }

const mercatorY = (lat: number) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)
const latitude = (y: number) => (Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) * 360) / Math.PI - 90

/**
 * Keeps a camera on `bounds`: never outside the view that fits them inside the padding, and never centred past their edge.
 * Zooming towards any point inside them stays free, so the map holds still under the cursor.
 */
export function keepOn(
  [[west, south], [east, north]]: [[number, number], [number, number]],
  size: { width: number; height: number },
  { top, bottom, left, right }: Padding,
  [lng, lat]: [number, number],
  zoom: number,
) {
  const width = Math.max(1, size.width - left - right)
  const height = Math.max(1, size.height - top - bottom)
  const [x0, x1, y0, y1] = [west / 360 + 0.5, east / 360 + 0.5, mercatorY(north), mercatorY(south)]
  const fitWorld = Math.min(width / (x1 - x0), height / (y1 - y0))
  const world = Math.max(512 * 2 ** zoom, fitWorld)
  const along = (at: number, from: number, to: number, room: number, shift: number) => {
    const mid = (from + to) / 2
    const reach = Math.min((to - from) / 2, (room / fitWorld - room / world) / 2)
    return Math.min(mid + reach, Math.max(mid - reach, at + shift / world)) - shift / world
  }
  return {
    center: [
      (along(lng / 360 + 0.5, x0, x1, width, (left - right) / 2) - 0.5) * 360,
      latitude(along(mercatorY(lat), y0, y1, height, (top - bottom) / 2)),
    ] as [number, number],
    zoom: Math.log2(world / 512),
  }
}

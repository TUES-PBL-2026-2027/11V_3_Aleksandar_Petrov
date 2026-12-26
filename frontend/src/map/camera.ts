import { LngLat, LngLatBounds, type LngLatBoundsLike, type Map as MapLibreMap } from 'maplibre-gl'
import { venues, type Venue } from '../venues'
import { BULGARIA_BOUNDS } from './bulgaria'
import { buildCities, distanceMeters, keepOn, type CityCluster, type Padding } from './geo'
import { footprintRings } from './mapStyle'

export const MAX_ZOOM = 18.6
const PHONE = '(max-width: 760px)'
// camera limits for picking the level after the user pans or zooms by hand
const CITY_ZOOM = 9.2
const CITY_RANGE_M = 25_000
const STADIUM_ZOOM = 15.2
const STADIUM_RANGE_M = 400
/** how much further out a level holds than where it starts, so it doesn't flip back and forth at the limit */
const ZOOM_SLACK = 0.3
// long enough for most satellite tiles to arrive on the way
const FLIGHT_MS = { country: 1400, city: 1750, stadium: 1500 }

export interface View {
  level: 'country' | 'city' | 'stadium'
  city?: CityCluster
  venue?: Venue
}

export const cities = buildCities(venues)
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** px the masthead and the bottom dock take from the map */
function insets(map: MapLibreMap) {
  const home = map.getContainer().parentElement!
  return {
    top: home.querySelector<HTMLElement>('.masthead')!.offsetHeight,
    bottom: parseFloat(getComputedStyle(home.querySelector('.dock')!).bottom),
  }
}

/** free space around a level's bounds, in px */
function padding(map: MapLibreMap, level: View['level']): Padding {
  const { top, bottom } = insets(map)
  const phone = matchMedia(PHONE).matches
  const [side, dock] = {
    country: phone ? [14, 0] : [56, 40],
    city: [phone ? 36 : 64, 20],
    stadium: [28, 96],
  }[level]
  return { top: top + side, bottom: bottom + dock, left: side, right: side }
}

/** stops hand moves at Bulgaria's edges and at the country view, for the current map size */
export function limitToBulgaria(map: MapLibreMap) {
  const { clientWidth: width, clientHeight: height } = map.getContainer()
  const space = padding(map, 'country')
  map.setTransformConstrain((lngLat, zoom) => {
    const kept = keepOn(BULGARIA_BOUNDS, { width, height }, space, [lngLat.lng, lngLat.lat], zoom)
    return { center: new LngLat(...kept.center), zoom: Math.min(MAX_ZOOM, kept.zoom) }
  })
}

/** where the camera of a view ends up, and how to get it there */
function goal(map: MapLibreMap, { level, city, venue }: View) {
  let bounds: LngLatBoundsLike = BULGARIA_BOUNDS
  if (level === 'city') bounds = city!.bounds
  if (level === 'stadium') bounds = footprintRings.get(venue!.spec.id)!.reduce((box, point) => box.extend(point), new LngLatBounds())
  const options = { padding: padding(map, level), maxZoom: { country: 9, city: 14, stadium: 17.5 }[level], pitch: 0, bearing: 0 }
  return { bounds, options }
}

export function cameraOf(map: MapLibreMap, view: View) {
  const { bounds, options } = goal(map, view)
  return map.cameraForBounds(bounds, options)!
}

/** moves the camera to a view */
export function frame(map: MapLibreMap, view: View, animate = true) {
  const { bounds, options } = goal(map, view)
  map.fitBounds(bounds, {
    ...options,
    duration: animate && !reducedMotion() ? FLIGHT_MS[view.level] : 0,
    curve: 1.25,
    essential: true,
  })
}

const nearest = <T,>(list: T[], at: (item: T) => [number, number], point: [number, number], range: number) => {
  let best: T | undefined
  for (const item of list) {
    const d = distanceMeters(at(item), point)
    if (d < range) [best, range] = [item, d]
  }
  return best
}

/** The level a hand-moved camera is looking at. */
export function viewAt(map: MapLibreMap, last: View): View {
  const zoom = map.getZoom()
  const { lng, lat } = map.getCenter()
  const { clientWidth, clientHeight } = map.getContainer()
  const inSight = (v: Venue) => {
    const { x, y } = map.project(v.coords)
    return x > 0 && x < clientWidth && y > 0 && y < clientHeight
  }
  if (zoom >= STADIUM_ZOOM - (last.level === 'stadium' ? ZOOM_SLACK : 0)) {
    const venue = nearest(venues, (v) => v.coords, [lng, lat], STADIUM_RANGE_M)
    if (venue) return { level: 'stadium', venue, city: cities.find((c) => c.venues.includes(venue)) }
  }
  if (zoom >= CITY_ZOOM - (last.level === 'country' ? 0 : ZOOM_SLACK)) {
    const city = nearest(cities.filter((c) => c.venues.some(inSight)), (c) => c.center, [lng, lat], Infinity)
      ?? nearest(cities, (c) => c.center, [lng, lat], CITY_RANGE_M)
    if (city) return { ...last, level: 'city', city }
  }
  return { ...last, level: 'country' }
}

export const same = (a: View, b: View) => a.level === b.level && a.city === b.city && a.venue === b.venue

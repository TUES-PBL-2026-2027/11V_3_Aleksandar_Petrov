import { MercatorCoordinate, type Map as MapLibreMap, type RasterTileSource } from 'maplibre-gl'
import { AERIALS } from './aerials'
import { cameraOf, type View } from './camera'

/** longest the veil may cover the map after arrival; the tiles underneath are good enough by then */
const LATE_MAX_MS = 2500
const VEIL_DELAY_MS = 220

/** maps whose Google tiles failed, so they stay on Esri */
const failed = new WeakSet<MapLibreMap>()
/** maps whose current view wants Esri */
const onEsri = new WeakSet<MapLibreMap>()

const wantsEsri = (map: MapLibreMap, next: View) =>
  failed.has(map) || (next.level !== 'country' && next.city?.satellite === 'esri')

/** fades Esri in over Google once its tiles are in, or back out; Google stays on below, so there is never a hole */
function showEsri(map: MapLibreMap, on: boolean) {
  if (!map.getLayer('esri') || onEsri.has(map) === on) return
  if (!on) {
    onEsri.delete(map)
    map.setPaintProperty('esri', 'raster-opacity', 0)
    map.once('idle', () => {
      // stop loading its tiles once the fade is over, unless it was picked again meanwhile
      if (!onEsri.has(map)) map.setLayoutProperty('esri', 'visibility', 'none')
    })
    return
  }
  onEsri.add(map)
  map.setLayoutProperty('esri', 'visibility', 'visible')
  const sub = map.on('render', () => {
    if (onEsri.has(map) && !map.isSourceLoaded('esri-world-imagery')) return
    sub.unsubscribe()
    if (onEsri.has(map)) map.setPaintProperty('esri', 'raster-opacity', 1)
  })
}

function fallBackToEsri(map: MapLibreMap) {
  if (failed.has(map)) return
  failed.add(map)
  showEsri(map, true)
}

/** loads the baked aerial overlays for a city's stadiums on demand instead of fetching all 26 on country load */
function ensureAerials(map: MapLibreMap, view: View) {
  if (!view.city || !map.getLayer('world-mask')) return
  for (const { spec: { id } } of view.city.venues) {
    const coordinates = AERIALS[id]
    const key = `aerial-${id}`
    if (!coordinates || map.getSource(key)) continue
    map.addSource(key, { type: 'image', url: `/assets/aerials/${id}.webp`, coordinates })
    map.addLayer({ id: key, type: 'raster', source: key, minzoom: 12, paint: { 'raster-fade-duration': 0 } }, 'world-mask')
  }
}

/** switches to the satellite source of the view */
export const syncSatellite = (map: MapLibreMap, next: View) => {
  showEsri(map, wantsEsri(map, next))
  ensureAerials(map, next)
}

// Auto-fallback to Esri if Google satellite tiles ever fail or rate-limit (403/429/network error).
// Ignore normal aborts/cancellations when MapLibre drops intermediate zoom tiles during flight.
export function watchGoogleErrors(map: MapLibreMap) {
  let netErrors = 0
  map.on('error', (event) => {
    const sourceId = (event as { sourceId?: string }).sourceId
    if (!sourceId?.startsWith('google') || failed.has(map)) return
    const err = event.error as { name?: string; status?: number; message?: string } | undefined
    const msg = String(err?.message || '').toLowerCase()
    if (err?.name === 'AbortError' || msg.includes('abort') || msg.includes('cancel')) return
    const status = err?.status
    const httpError = typeof status === 'number' && status >= 400
    const netError = msg.includes('failed to fetch') || msg.includes('network')
    if (!httpError && !netError) return
    netErrors += 1
    if (status === 403 || status === 429 || netErrors >= 2) fallBackToEsri(map)
  })
}

const requested = new Set<string>()

function sourceFor(map: MapLibreMap, level: View['level'], esri: boolean) {
  const id = esri ? 'esri-world-imagery' : level === 'country' ? 'google-base' : 'google-satellite'
  return map.getSource<RasterTileSource>(id)!
}

function hasVisibleTiles(map: MapLibreMap, level: View['level']) {
  const { id, tileSize, minzoom, maxzoom, roundZoom } = sourceFor(map, level, onEsri.has(map))
  const manager = map.style.tileManagers[id]
  return map.coveringTiles({ tileSize, minzoom, maxzoom, roundZoom })
    .every((coord) => manager.getTile(coord)?.hasData())
}

/** requests the tiles a view ends on before the camera gets there, so the browser cache has them by arrival */
export function prefetchView(map: MapLibreMap, view: View) {
  const { center, zoom } = cameraOf(map, view)
  const { tiles, tileSize, maxzoom } = sourceFor(map, view.level, wantsEsri(map, view))
  const { clientWidth, clientHeight } = map.getContainer()
  const z = Math.min(maxzoom, Math.round(zoom! + Math.log2(512 / tileSize)))
  const count = 2 ** z
  const mid = MercatorCoordinate.fromLngLat(center!)
  const halfX = clientWidth / 2 / (512 * 2 ** zoom!)
  const halfY = clientHeight / 2 / (512 * 2 ** zoom!)
  for (let x = Math.floor((mid.x - halfX) * count); x <= Math.floor((mid.x + halfX) * count); x++) {
    for (let y = Math.floor((mid.y - halfY) * count); y <= Math.floor((mid.y + halfY) * count); y++) {
      // MapLibre picks the host the same way
      const url = tiles[(x + y) % tiles.length].replace('{x}', `${x}`).replace('{y}', `${y}`).replace('{z}', `${z}`)
      if (requested.has(url)) continue
      requested.add(url)
      fetch(url).then((response) => {
        if (!response.ok) throw new Error(url)
        return response.arrayBuffer()
      }).catch(() => requested.delete(url))
    }
  }
}

/** Tracks a flight: `late` runs if the camera arrives before its satellite tiles, `done` once they are in. Returns a cancel. */
export function waitForTiles(map: MapLibreMap, level: View['level'], late: () => void, done: () => void) {
  let renderSub: { unsubscribe: () => void } | null = null
  let timer = 0
  let veilTimer = 0

  const cancel = () => {
    moveSub.unsubscribe()
    renderSub?.unsubscribe()
    window.clearTimeout(timer)
    window.clearTimeout(veilTimer)
  }
  const finish = () => {
    cancel()
    done()
  }
  const arrive = () => {
    moveSub.unsubscribe()
    // The final tile list is available on render. Cached tiles can still be decoding.
    renderSub = map.on('render', () => {
      if (hasVisibleTiles(map, level)) finish()
    })
    veilTimer = window.setTimeout(() => {
      if (hasVisibleTiles(map, level)) finish()
      else late()
    }, VEIL_DELAY_MS)
    map.triggerRepaint()
    timer = window.setTimeout(finish, LATE_MAX_MS)
  }

  const moveSub = map.on('moveend', arrive)
  // without animation the camera is already there
  if (!map.isMoving()) arrive()
  return cancel
}

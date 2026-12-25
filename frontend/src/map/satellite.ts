import { MercatorCoordinate, type Map as MapLibreMap, type RasterTileSource } from 'maplibre-gl'
import { cameraOf, type View } from './camera'

/** longest the veil may cover the map after arrival; the tiles underneath are good enough by then */
const LATE_MAX_MS = 2500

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

/** switches to the satellite source of the view */
export const syncSatellite = (map: MapLibreMap, next: View) => showEsri(map, wantsEsri(map, next))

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

/** requests the tiles a view ends on before the camera gets there, so the browser cache has them by arrival */
export function prefetchView(map: MapLibreMap, view: View) {
  const { center, zoom } = cameraOf(map, view)
  const { tiles, tileSize, maxzoom } = map.getSource<RasterTileSource>(wantsEsri(map, view) ? 'esri-world-imagery' : 'google-satellite')!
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
      fetch(url).catch(() => requested.delete(url))
    }
  }
}

/** Tracks a flight: `late` runs if the camera arrives before its satellite tiles, `done` once they are in. Returns a cancel. */
export function waitForTiles(map: MapLibreMap, level: View['level'], late: () => void, done: () => void) {
  let renderSub: { unsubscribe: () => void } | null = null
  let timer = 0
  // the base layer holds the country view's own tiles
  const source = () => {
    if (onEsri.has(map)) return 'esri-world-imagery'
    return level === 'country' ? 'google-base' : 'google-satellite'
  }

  const cancel = () => {
    moveSub.unsubscribe()
    renderSub?.unsubscribe()
    window.clearTimeout(timer)
  }
  const finish = () => {
    cancel()
    done()
  }
  const arrive = () => {
    moveSub.unsubscribe()
    let waiting = false
    // render fires after the tile list is updated for the final camera, and again for every tile that lands
    renderSub = map.on('render', () => {
      if (map.isSourceLoaded(source())) finish()
      else if (!waiting) {
        waiting = true
        late()
      }
    })
    map.triggerRepaint()
    timer = window.setTimeout(finish, LATE_MAX_MS)
  }

  const moveSub = map.on('moveend', arrive)
  // without animation the camera is already there
  if (!map.isMoving()) arrive()
  return cancel
}

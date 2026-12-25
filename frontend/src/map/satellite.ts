import { MercatorCoordinate, type CenterZoomBearing, type Map as MapLibreMap, type RasterTileSource } from 'maplibre-gl'
import type { View } from './camera'

/** longest the veil may cover the map after arrival; the tiles underneath are good enough by then */
const LATE_MAX_MS = 2500

/** maps whose Google tiles failed, so they stay on Esri */
const failed = new WeakSet<MapLibreMap>()
/** maps whose current view wants Google */
const onGoogle = new WeakSet<MapLibreMap>()

const wantsGoogle = (map: MapLibreMap, next: View) =>
  next.level !== 'country' && next.city?.satellite === 'google' && !failed.has(map)

/** fades Google in over Esri once its tiles are in, or back out; Esri stays on below, so there is never a hole */
function showGoogle(map: MapLibreMap, on: boolean) {
  if (!map.getLayer('google-satellite') || onGoogle.has(map) === on) return
  if (!on) {
    onGoogle.delete(map)
    map.setPaintProperty('google-satellite', 'raster-opacity', 0)
    map.once('idle', () => {
      // stop loading its tiles once the fade is over, unless it was picked again meanwhile
      if (!onGoogle.has(map)) map.setLayoutProperty('google-satellite', 'visibility', 'none')
    })
    return
  }
  onGoogle.add(map)
  map.setLayoutProperty('google-satellite', 'visibility', 'visible')
  const sub = map.on('render', () => {
    if (onGoogle.has(map) && !map.isSourceLoaded('google-satellite')) return
    sub.unsubscribe()
    if (onGoogle.has(map)) map.setPaintProperty('google-satellite', 'raster-opacity', 1)
  })
}

function fallBackToEsri(map: MapLibreMap) {
  if (failed.has(map)) return
  failed.add(map)
  showGoogle(map, false)
}

/** switches to the satellite source of the view and says whether that is Google */
export function syncGoogleLayer(map: MapLibreMap, next: View) {
  const want = wantsGoogle(map, next)
  showGoogle(map, want)
  return want
}

// Auto-fallback to Esri if Google satellite tiles ever fail or rate-limit (403/429/network error).
// Ignore normal aborts/cancellations when MapLibre drops intermediate zoom tiles during flight.
export function watchGoogleErrors(map: MapLibreMap) {
  let netErrors = 0
  map.on('error', (event) => {
    const sourceId = (event as { sourceId?: string }).sourceId
    if (sourceId !== 'google-satellite' || failed.has(map)) return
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

/** requests the tiles of the final camera at takeoff, so the browser cache has them by arrival */
export function prefetchTiles(map: MapLibreMap, { center, zoom }: CenterZoomBearing, google: boolean) {
  const { tiles, tileSize, maxzoom } = map.getSource<RasterTileSource>(google ? 'google-satellite' : 'esri-world-imagery')!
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
      fetch(url).catch(() => {})
    }
  }
}

/** Tracks a flight: `late` runs if the camera arrives before its satellite tiles, `done` once they are in. Returns a cancel. */
export function waitForTiles(map: MapLibreMap, level: View['level'], late: () => void, done: () => void) {
  let renderSub: { unsubscribe: () => void } | null = null
  let timer = 0
  // the base layer holds the country view's own tiles; a city is fine on Esri while Google loads, a stadium outline is traced on it
  const source = () => {
    if (level === 'country') return 'esri-base'
    return level === 'stadium' && onGoogle.has(map) ? 'google-satellite' : 'esri-world-imagery'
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

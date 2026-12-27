import { useEffect, useRef, useState } from 'react'
import { Map as MapLibreMap } from 'maplibre-gl'
import { BULGARIA_BOUNDS } from './bulgaria'
import { frame, limitToBulgaria, MAX_ZOOM, type View } from './camera'
import { style } from './mapStyle'
import { syncSatellite, watchGoogleErrors } from './satellite'

const LOAD_MAX_MS = 6000

/** creates the map in `container`; `map` is set once its style is in, `loaded` once the first tiles are */
export function useMapInstance(initialView: View) {
  const container = useRef<HTMLDivElement>(null)
  const start = useRef(initialView)
  const [map, setMap] = useState<MapLibreMap>()
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const initial = start.current
    const created = new MapLibreMap({
      container: container.current!,
      style,
      bounds: BULGARIA_BOUNDS,
      maxZoom: MAX_ZOOM,
      renderWorldCopies: false,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      boxZoom: false,
      locale: { 'Map.Title': 'Сателитна карта на стадионите' },
    })
    created.touchZoomRotate.disableRotation()
    created.keyboard.disableRotation()
    limitToBulgaria(created)
    created.on('resize', () => limitToBulgaria(created))
    frame(created, initial, false)

    let styleDone = false
    const onStyle = () => {
      if (styleDone) return
      styleDone = true
      setMap(created)
      syncSatellite(created, initial)
    }
    let initDone = false
    const finishInit = () => {
      if (initDone) return
      initDone = true
      onStyle()
      setLoaded(true)
    }
    const initTimer = window.setTimeout(finishInit, LOAD_MAX_MS)
    if (created.isStyleLoaded()) onStyle()
    else created.once('style.load', onStyle)
    created.once('load', () => {
      window.clearTimeout(initTimer)
      finishInit()
    })
    watchGoogleErrors(created)
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) location.reload() }
    addEventListener('pageshow', onShow)
    return () => {
      window.clearTimeout(initTimer)
      removeEventListener('pageshow', onShow)
      created.remove()
    }
  }, [])

  return { container, map, loaded }
}

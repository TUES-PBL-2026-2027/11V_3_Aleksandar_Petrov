import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { setWorkerUrl } from 'maplibre-gl'
import workerSource from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw'
import 'maplibre-gl/dist/maplibre-gl.css'
import '../home.css'
import { preloadViewer } from '../preloadViewer'
import { venues } from '../venues'
import { cities, reducedMotion } from './camera'
import { Hud } from './Hud'
import { Markers } from './Markers'
import { cityPlaces, stadiumPlaces } from './places'
import { useFootprint } from './useFootprint'
import { useMapInstance } from './useMapInstance'
import { useNavigation } from './useNavigation'

// Vite's worker bundling breaks this prebuilt file ("e is not defined") and nginx serves .mjs with a type
// browsers refuse for workers, so it ships as text and runs from a blob
setWorkerUrl(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })))

const LEAVE_MS = 260

export default function HomeMap() {
  const { container, map, loaded } = useMapInstance()
  const [hot, setHot] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const { view, buffering, late, go } = useNavigation(map, setHot, leaving)
  const { level, city, venue } = view

  const open = useCallback(() => {
    if (!map || !venue || leaving) return
    setLeaving(true)
    setTimeout(() => {
      map.remove()
      location.assign(`/?stadium=${venue.spec.id}`)
    }, reducedMotion() ? 0 : LEAVE_MS)
  }, [map, venue, leaving])

  useFootprint({ map, view, buffering, hot, setHot, leaving, open })

  const ready = loaded && !buffering

  // after the satellite tiles, so the two don't compete
  useEffect(() => {
    if (level === 'stadium' && venue && ready) preloadViewer(venue.spec.id)
  }, [level, venue, ready])

  return (
    <div className="app home" data-loading={!loaded} data-late={late} data-leaving={leaving}>
      <div className="home__map" ref={container} />
      {map && createPortal(
        <>
          <Markers map={map} kind="city" places={cityPlaces} on={level === 'country' && ready}
            onPick={(id) => go({ level: 'city', city: cities.find((c) => c.name === id) })} />
          {city && <Markers key={city.name} map={map} kind="stadium-pin" places={stadiumPlaces.get(city.name)!} on={level === 'city' && ready}
            onPick={(id) => go({ level: 'stadium', city, venue: venues.find((v) => v.spec.id === id) })} />}
        </>,
        map.getCanvasContainer(),
      )}
      <div className="home__buffer" data-on={!loaded || buffering} data-flying={loaded && buffering && !late} data-initial={!loaded} aria-hidden={ready}>
        <span className="home__spinner" />
      </div>
      <Hud view={view} ready={ready} go={go} open={open} />
      <div className="home__veil" />
    </div>
  )
}

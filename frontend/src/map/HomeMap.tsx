import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { setMaxParallelImageRequests, setWorkerUrl } from 'maplibre-gl'
import workerSource from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw'
import 'maplibre-gl/dist/maplibre-gl.css'
import '../home.css'
import type { MapTarget } from '../navigation'
import { preloadViewer } from '../preloadViewer'
import { currentVenue, venues, type Venue } from '../venues'
import { cities, reducedMotion, type View } from './camera'
import { Hud } from './Hud'
import { Markers } from './Markers'
import { cityPlaces, stadiumPlaces } from './places'
import { useFootprint } from './useFootprint'
import { useMapInstance } from './useMapInstance'
import { prefetchView } from './satellite'
import { useNavigation, viewOf } from './useNavigation'

// Vite's worker bundling breaks this prebuilt file ("e is not defined") and nginx serves .mjs with a type
// browsers refuse for workers, so it ships as text and runs from a blob
setWorkerUrl(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })))
// Google serves tiles over http/2, so the default of 16 at once only makes the last ones wait
setMaxParallelImageRequests(48)

const LEAVE_MS = 260
const stadiumUrl = ({ spec }: Venue) => `/?stadium=${spec.id}`
/** most stadiums in one city whose satellite pictures load before any is picked */
const AHEAD = 3

const DEFAULT_TARGET: MapTarget = { level: 'country' }

export default function HomeMap({ target = DEFAULT_TARGET, onOpenStadium }: { target?: MapTarget; onOpenStadium?: (venue: Venue) => void }) {
  const initialView = useMemo(() => viewOf(target), [target])
  const { container, map, loaded } = useMapInstance(initialView)
  const [hot, setHot] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const { view, buffering, late, go } = useNavigation(map, setHot, leaving, target)
  const { level, city, venue } = view

  const open = useCallback(() => {
    if (!map || !venue || leaving) return
    setLeaving(true)
    setTimeout(() => {
      map.remove()
      if (onOpenStadium) onOpenStadium(venue)
      else location.assign(stadiumUrl(venue))
    }, reducedMotion() ? 0 : LEAVE_MS)
  }, [map, venue, leaving, onOpenStadium])

  useFootprint({ map, view, buffering, hot, setHot, leaving, open })

  const ready = loaded && !buffering

  // the next steps load while the user looks around, after the satellite tiles in view so the two don't compete
  useEffect(() => {
    if (!map || !ready) return
    if (level === 'city' && city!.venues.length <= AHEAD) {
      for (const next of city!.venues) prefetchView(map, { level: 'stadium', city, venue: next })
    }
    if (level === 'stadium') preloadViewer(venue!.spec.id, venue!.club.logo)
    else preloadViewer()
  }, [map, level, city, venue, ready])

  // chrome builds the picked stadium behind the map, so opening it only has to show it
  useEffect(() => {
    if (!ready || level !== 'stadium' || currentVenue?.spec.id === venue!.spec.id) return
    const rules = document.createElement('script')
    rules.type = 'speculationrules'
    rules.text = JSON.stringify({ prerender: [{ urls: [stadiumUrl(venue!)] }] })
    document.head.append(rules)
    return () => rules.remove()
  }, [level, venue, ready])

  const picked = {
    city: (name: string): View => ({ level: 'city', city: cities.find((c) => c.name === name) }),
    stadium: (id: string): View => ({ level: 'stadium', city, venue: venues.find((v) => v.spec.id === id) }),
  }
  const aim = (next: View) => {
    if (map) prefetchView(map, next)
    if (next.venue) preloadViewer(next.venue.spec.id, next.venue.club.logo)
  }

  return (
    <div className="app home" data-loading={!loaded} data-late={late} data-leaving={leaving}>
      <div className="home__map" ref={container} />
      {map && createPortal(
        <>
          <Markers map={map} kind="city" places={cityPlaces} on={level === 'country' && ready}
            onAim={(id) => aim(picked.city(id))} onPick={(id) => go(picked.city(id))} />
          {city && <Markers key={city.name} map={map} kind="stadium-pin" places={stadiumPlaces.get(city.name)!} on={level === 'city' && ready}
            onAim={(id) => aim(picked.stadium(id))} onPick={(id) => go(picked.stadium(id))} />}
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

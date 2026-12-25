import { useEffect } from 'react'
import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import type { View } from './camera'
import { pointInRing } from './geo'
import { footprintPaint, footprintRings } from './mapStyle'

interface Footprint {
  map: MapLibreMap | undefined
  view: View
  buffering: boolean
  hot: boolean
  setHot: (hot: boolean) => void
  leaving: boolean
  open: () => void
}

/** the outline of the picked stadium: shown, lit on hover and clickable */
export function useFootprint({ map, view, buffering, hot, setHot, leaving, open }: Footprint) {
  const { level, venue } = view

  // exact polygon hit-test on the traced stadium outline so drags & wheel zoom keep working over it
  useEffect(() => {
    if (!map || !venue || level !== 'stadium' || buffering) return
    const canvas = map.getCanvas()
    const ring = footprintRings.get(venue.spec.id)!
    const hits = (event: MapMouseEvent) =>
      event.originalEvent.target === canvas && pointInRing([event.lngLat.lng, event.lngLat.lat], ring)
    const subs = [
      map.on('mousemove', (event) => setHot(hits(event))),
      map.on('mouseout', () => setHot(false)),
      map.on('click', (event) => { if (hits(event)) open() }),
    ]
    return () => {
      subs.forEach((s) => s.unsubscribe())
      setHot(false)
    }
  }, [map, venue, level, buffering, open, setHot])

  useEffect(() => {
    if (!map) return
    const activeId = level === 'stadium' && venue && !buffering ? venue.spec.id : ''
    for (const id of ['footprint-fill', 'footprint-halo', 'footprint-edge', 'footprint-line']) {
      map.setFilter(id, ['==', ['get', 'id'], activeId])
    }
  }, [map, venue, level, buffering])

  useEffect(() => {
    if (!map || leaving) return
    const paint = footprintPaint(hot)
    map.setPaintProperty('footprint-fill', 'fill-opacity', paint.fill)
    map.setPaintProperty('footprint-halo', 'line-opacity', paint.halo)
    map.setPaintProperty('footprint-line', 'line-width', paint.width)
    map.getCanvas().style.cursor = hot ? 'pointer' : ''
  }, [map, hot, leaving])
}

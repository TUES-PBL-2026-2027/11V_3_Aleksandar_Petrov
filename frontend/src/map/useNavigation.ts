import { useCallback, useEffect, useRef, useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { routeUrl, type MapTarget } from '../navigation'
import { cities, frame, same, viewAt, type View } from './camera'
import { prefetchView, syncSatellite, waitForTiles } from './satellite'

export function viewOf(target: MapTarget): View {
  if (target.level === 'city') {
    const city = cities.find((c) => c.name === target.city)
    if (city) return { level: 'city', city }
  }
  return { level: 'country' }
}

/** which level the map shows, and everything that changes it: picks, hand moves, resizes and Escape */
export function useNavigation(map: MapLibreMap | undefined, setHot: (hot: boolean) => void, leaving: boolean, target: MapTarget) {
  const [view, setView] = useState<View>(() => viewOf(target))
  // buffering lasts from the pick until the tiles are in, late only from arrival on
  const [buffering, setBuffering] = useState(false)
  const [late, setLate] = useState(false)
  // true while the camera sits where frame() put it, false once the user moves it
  const framed = useRef(true)
  const viewRef = useRef(view)
  const cancelWait = useRef<(() => void) | null>(null)
  const { level } = view

  useEffect(() => { viewRef.current = view }, [view])
  useEffect(() => () => cancelWait.current?.(), [])

  const go = useCallback((next: View, push = true) => {
    if (!map) return
    if (push) {
      const nextTarget: MapTarget = next.level === 'country' || !next.city ? { level: 'country' } : { level: 'city', city: next.city.name }
      const url = routeUrl({ screen: 'map', target: nextTarget })
      if (location.pathname + location.search !== url) history.pushState(null, '', url)
    }
    cancelWait.current?.()
    framed.current = true
    setHot(false)
    setBuffering(true)
    setLate(false)
    setView(next)
    syncSatellite(map, next)
    prefetchView(map, next)
    frame(map, next)
    cancelWait.current = waitForTiles(map, next.level, () => setLate(true), () => {
      cancelWait.current = null
      setBuffering(false)
      setLate(false)
    })
  }, [map, setHot])

  // sync back/forward history changes while the map stays mounted
  useEffect(() => {
    const next = viewOf(target)
    if (map && !same(viewRef.current, next)) go(next, false)
  }, [target, map, go])

  // keep the level & active satellite layer in step when the user moves the map by hand
  useEffect(() => {
    if (!map) return
    const sub = map.on('move', (event) => {
      if (!event.originalEvent) return
      framed.current = false
      if (cancelWait.current) {
        cancelWait.current()
        cancelWait.current = null
        setBuffering(false)
        setLate(false)
      }
      setView((last) => {
        const next = viewAt(map, last)
        if (same(last, next)) return last
        syncSatellite(map, next)
        return next
      })
    })
    return () => sub.unsubscribe()
  }, [map])

  useEffect(() => {
    if (!map) return
    const sub = map.on('resize', () => { if (framed.current) frame(map, view, false) })
    return () => sub.unsubscribe()
  }, [map, view])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || leaving) return
      if (level === 'stadium') go({ ...view, level: 'city' })
      if (level === 'city') go({ ...view, level: 'country' })
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [go, leaving, level, view])

  return { view, buffering, late, go }
}

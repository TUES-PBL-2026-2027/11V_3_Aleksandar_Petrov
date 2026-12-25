import { useCallback, useEffect, useRef, useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { frame, same, viewAt, type View } from './camera'
import { prefetchTiles, syncGoogleLayer, waitForTiles } from './satellite'

/** which level the map shows, and everything that changes it: picks, hand moves, resizes and Escape */
export function useNavigation(map: MapLibreMap | undefined, setHot: (hot: boolean) => void, leaving: boolean) {
  const [view, setView] = useState<View>({ level: 'country' })
  // buffering lasts from the pick until the tiles are in, late only from arrival on
  const [buffering, setBuffering] = useState(false)
  const [late, setLate] = useState(false)
  // true while the camera sits where frame() put it, false once the user moves it
  const framed = useRef(true)
  const cancelWait = useRef<(() => void) | null>(null)
  const { level } = view

  useEffect(() => () => cancelWait.current?.(), [])

  const go = useCallback((next: View) => {
    if (!map) return
    cancelWait.current?.()
    framed.current = true
    setHot(false)
    setBuffering(true)
    setLate(false)
    setView(next)
    const wantGoogle = syncGoogleLayer(map, next)
    prefetchTiles(map, frame(map, next), wantGoogle)
    cancelWait.current = waitForTiles(map, next.level, () => setLate(true), () => {
      setBuffering(false)
      setLate(false)
    })
  }, [map, setHot])

  // keep the level & active satellite layer in step when the user moves the map by hand
  useEffect(() => {
    if (!map) return
    const sub = map.on('move', (event) => {
      if (!event.originalEvent) return
      framed.current = false
      setView((last) => {
        const next = viewAt(map, last)
        if (same(last, next)) return last
        syncGoogleLayer(map, next)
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

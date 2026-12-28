import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { parseRoute, routeUrl, type AppRoute, type MapTarget } from './navigation'
import { loadScenery } from './scene/scenery'
import { worldUrl } from './preloadViewer'
import { currentVenue, type Venue } from './venues'

const Viewer = lazy(async () => {
  const id = currentVenue!.spec.id
  const world = document.createElement('link')
  world.rel = 'preload'
  world.as = 'fetch'
  world.crossOrigin = 'anonymous'
  world.href = worldUrl(id)
  document.head.append(world)

  const [{ default: Viewer }, { assetsReady }, scenery] = await Promise.all([
    import('./Viewer'), import('./scene/assets'), loadScenery(id),
    import('./scene/signFont').then(({ signFontReady }) => signFontReady()),
  ])
  // Build once the files that give the scene its shape are ready.
  await assetsReady()
  return { default: ({ onMap }: { onMap?: (target: MapTarget) => void }) => <Viewer scenery={scenery} onMap={onMap} /> }
})
const HomeMap = lazy(() => import('./map/HomeMap'))

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRoute(location.search))

  useEffect(() => {
    const onPop = () => {
      const next = parseRoute(location.search)
      if (next.screen === 'viewer' && next.stadium !== currentVenue?.spec.id) {
        location.reload()
        return
      }
      setRoute(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const goMap = useCallback((target: MapTarget) => {
    const next: AppRoute = { screen: 'map', target }
    history.pushState(null, '', routeUrl(next))
    setRoute(next)
  }, [])

  const openStadium = useCallback((venue: Venue) => {
    const next: AppRoute = { screen: 'viewer', stadium: venue.spec.id }
    const url = routeUrl(next)
    if (currentVenue && venue.spec.id === currentVenue.spec.id) {
      history.pushState(null, '', url)
      void import('./store').then(({ useStore }) => useStore.getState().goOverview())
      setRoute(next)
      return
    }
    location.assign(url)
  }, [])

  if (route.screen === 'viewer' && currentVenue) {
    return <Suspense fallback={<div className="wordmark opening">Трибуна</div>}><Viewer onMap={goMap} /></Suspense>
  }
  const target: MapTarget = route.screen === 'map' ? route.target : { level: 'country' }
  return <Suspense fallback={<div className="wordmark opening">Трибуна</div>}><HomeMap target={target} onOpenStadium={openStadium} /></Suspense>
}

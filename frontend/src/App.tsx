import { lazy, Suspense } from 'react'
import { loadScenery } from './scene/scenery'
import { currentVenue, worldUrl } from './venues'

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
  return { default: () => <Viewer scenery={scenery} /> }
})
const HomeMap = lazy(() => import('./map/HomeMap'))

export default function App() {
  if (currentVenue) return <Suspense fallback={<div className="wordmark opening">Трибуна</div>}><Viewer /></Suspense>
  return <Suspense fallback={<div className="wordmark opening">Трибуна</div>}><HomeMap /></Suspense>
}

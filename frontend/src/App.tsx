import { lazy, Suspense } from 'react'
import { currentVenue } from './venues'

const Viewer = lazy(() => import('./Viewer'))
const HomeMap = lazy(() => import('./map/HomeMap'))

export default function App() {
  if (currentVenue) return <Suspense fallback={<div className="wordmark opening">Трибуна</div>}><Viewer /></Suspense>
  return <Suspense fallback={<div className="wordmark opening">Трибуна</div>}><HomeMap /></Suspense>
}

import { COUNTRY } from '../navigation'
import { RouteNav, type RouteStep } from '../ui/RouteNav'
import type { View } from './camera'
import { crest } from './places'

interface HudProps {
  view: View
  ready: boolean
  go: (next: View) => void
  open: () => void
}

/** masthead, breadcrumb and the selected-stadium card over the map */
export function Hud({ view, ready, go, open }: HudProps) {
  const { level, city, venue } = view
  const route: RouteStep[] = [{ key: 'country', label: COUNTRY, onClick: () => go({ ...view, level: 'country' }) }]
  if (city) route.push({ key: 'city', label: city.name, onClick: () => go({ ...view, level: 'city' }) })
  if (venue && level === 'stadium') route.push({ key: 'stadium', label: venue.spec.name })

  return (
    <div className="overlay">
      <header className="masthead">
        <button type="button" className="home__brand wordmark fade" aria-label="Трибуна, към картата на България" onClick={() => go({ ...view, level: 'country' })}>
          Трибуна
        </button>
      </header>
      {level !== 'country' && <RouteNav steps={route} label="Избор на стадион" />}
      <div className="dock">
        <aside className="ticket home-card" data-on={level === 'stadium' && ready} inert={level !== 'stadium' || !ready} aria-label="Избран стадион">
          {venue && <>
            <span className="home-card__crest">{crest(venue)}</span>
            <div className="home-card__text">
              <h2>{venue.spec.name}</h2>
              <p>{venue.spec.club.name}</p>
            </div>
            <button type="button" className="btn btn--primary" onClick={open}>Отвори 3D изглед</button>
          </>}
        </aside>
      </div>
    </div>
  )
}

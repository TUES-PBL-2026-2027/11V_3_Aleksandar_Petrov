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
  const route: { label: string; to: View }[] = [{ label: 'България', to: { ...view, level: 'country' } }]
  if (city) route.push({ label: city.name, to: { ...view, level: 'city' } })
  if (venue && level === 'stadium') route.push({ label: venue.spec.name, to: view })

  return (
    <div className="overlay">
      <header className="masthead">
        <button type="button" className="home__brand wordmark fade" aria-label="Трибуна, към картата на България" onClick={() => go({ ...view, level: 'country' })}>
          Трибуна
        </button>
      </header>
      {level !== 'country' && (
        <nav className="route fade" aria-label="Избор на стадион">
          <ol className="route__path">
            {route.map(({ label, to }, i) => (
              <li key={label}>
                {i > 0 && <Chevron />}
                {i === route.length - 1
                  ? <span className="route__step" aria-current="step">{label}</span>
                  : <button type="button" className="route__step" onClick={() => go(to)}>{label}</button>}
              </li>
            ))}
          </ol>
        </nav>
      )}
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

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

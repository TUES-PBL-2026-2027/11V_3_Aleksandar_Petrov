import type { ReactNode } from 'react'
import type { Venue } from '../venues'
import { cities } from './camera'

export interface Place {
  id: string
  coords: [number, number]
  label: string
  body: ReactNode
}

export const crest = ({ spec }: Venue) => <img key={spec.id} src={spec.club.logo} alt="" draggable={false} />

export const cityPlaces: Place[] = cities.map((city) => ({
  id: city.name,
  coords: city.center,
  label: `${city.name}, ${city.venues.length} ${city.venues.length === 1 ? 'стадион' : 'стадиона'}`,
  body: <>
    <span className="city__crests">{city.venues.map(crest)}</span>
    <span className="city__name">{city.name}</span>
  </>,
}))

export const stadiumPlaces = new Map(cities.map((city) => [city.name, city.venues.map((venue): Place => ({
  id: venue.spec.id,
  coords: venue.coords,
  label: `${venue.spec.name}, ${venue.spec.club.name}`,
  body: <span className="stadium-pin__crest">{crest(venue)}</span>,
}))]))

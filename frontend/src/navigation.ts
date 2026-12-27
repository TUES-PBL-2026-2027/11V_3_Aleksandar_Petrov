import { venues } from './venues'

export const COUNTRY = 'България'
export type MapTarget = { level: 'country' } | { level: 'city'; city: string }
export type AppRoute = { screen: 'viewer'; stadium: string } | { screen: 'map'; target: MapTarget }

const cityNames = new Set(venues.map((v) => v.spec.city))

export function parseRoute(search: string): AppRoute {
  const params = new URLSearchParams(search)
  const stadium = params.get('stadium')
  if (stadium && venues.some((v) => v.spec.id === stadium)) return { screen: 'viewer', stadium }
  const city = params.get('city')
  if (city && cityNames.has(city)) return { screen: 'map', target: { level: 'city', city } }
  return { screen: 'map', target: { level: 'country' } }
}

export function routeUrl(route: AppRoute): string {
  if (route.screen === 'viewer') return `/?stadium=${encodeURIComponent(route.stadium)}`
  if (route.target.level === 'city') return `/?city=${encodeURIComponent(route.target.city)}`
  return '/'
}

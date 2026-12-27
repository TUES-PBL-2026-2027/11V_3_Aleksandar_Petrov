import { describe, expect, it } from 'vitest'
import { parseRoute, routeUrl } from './navigation'

describe('navigation routes', () => {
  it('parses stadium, city, country and unknown params', () => {
    expect(parseRoute('?stadium=spartak-varna')).toEqual({ screen: 'viewer', stadium: 'spartak-varna' })
    expect(parseRoute('?city=%D0%92%D0%B0%D1%80%D0%BD%D0%B0')).toEqual({ screen: 'map', target: { level: 'city', city: 'Варна' } })
    expect(parseRoute('')).toEqual({ screen: 'map', target: { level: 'country' } })
    expect(parseRoute('?stadium=nonexistent')).toEqual({ screen: 'map', target: { level: 'country' } })
    expect(parseRoute('?city=Несъществуващ')).toEqual({ screen: 'map', target: { level: 'country' } })
  })

  it('builds canonical urls that round-trip cleanly', () => {
    for (const r of [
      { screen: 'viewer', stadium: 'spartak-varna' } as const,
      { screen: 'map', target: { level: 'city', city: 'Варна' } } as const,
      { screen: 'map', target: { level: 'country' } } as const,
    ]) {
      const url = routeUrl(r)
      expect(parseRoute(url.includes('?') ? url.slice(url.indexOf('?')) : '')).toEqual(r)
    }
  })
})

import { describe, expect, it } from 'vitest'
import { venues } from '../venues'
import { BULGARIA_BOUNDS, BULGARIA_RING, WORLD_MASK_GEOJSON } from './bulgaria'
import { buildCities, distanceMeters, keepOn, pointInRing, stadiumFootprintGeoJSON } from './geo'

describe('map geo data', () => {
  it('groups venues by city with sensible bounds and satellite provider', () => {
    const cities = buildCities(venues)
    expect(cities.map((c) => c.name)).toEqual(['София', 'Пловдив', 'Разград', 'Варна', 'Перник', 'Бургас', 'Стара Загора', 'Русе', 'Кърджали', 'Добрич', 'Велико Търново', 'Враца', 'Монтана', 'Ловеч', 'Габрово', 'Благоевград', 'Пазарджик', 'Дупница', 'Горна Оряховица'])
    const sofia = cities.find((c) => c.name === 'София')!
    const plovdiv = cities.find((c) => c.name === 'Пловдив')!
    expect(sofia.venues.map(({ spec }) => spec.id)).toEqual(expect.arrayContaining([
      'balgarska-armia', 'georgi-asparuhov', 'vasil-levski', 'aleksandar-shalamanov', 'lokomotiv-sofia', 'bistritsa',
    ]))
    expect(sofia.satellite).toBe('esri')
    expect(plovdiv.venues).toHaveLength(2)
    expect(plovdiv.satellite).toBe('google')
    expect(cities.find((c) => c.name === 'Разград')!.venues).toHaveLength(1)
    expect(cities.find((c) => c.name === 'Варна')!.venues).toHaveLength(2)
    for (const c of cities) {
      expect(c.bounds[1][0] - c.bounds[0][0]).toBeGreaterThanOrEqual(0.035)
      expect(c.bounds[1][1] - c.bounds[0][1]).toBeGreaterThanOrEqual(0.023)
    }
  })

  it('keeps every venue inside Bulgaria bounds and reflects real Sofia proximity', () => {
    const [[minLng, minLat], [maxLng, maxLat]] = BULGARIA_BOUNDS
    for (const v of venues) {
      expect(v.coords[0]).toBeGreaterThan(minLng)
      expect(v.coords[0]).toBeLessThan(maxLng)
      expect(v.coords[1]).toBeGreaterThan(minLat)
      expect(v.coords[1]).toBeLessThan(maxLat)
    }
    const armia = venues.find((v) => v.spec.id === 'balgarska-armia')!
    const vasil = venues.find((v) => v.spec.id === 'vasil-levski')!
    const dist = distanceMeters(armia.coords, vasil.coords)
    expect(dist).toBeGreaterThan(450)
    expect(dist).toBeLessThan(600)
  })

  it('provides a closed hand-traced stadium outline containing each venue centre', () => {
    for (const v of venues) {
      expect(v.outline && v.outline.length).toBeGreaterThanOrEqual(12)
      const feature = stadiumFootprintGeoJSON(v)
      const ring = feature.geometry.coordinates[0]
      expect(ring[0]).toEqual(ring[ring.length - 1])
      expect(pointInRing(v.coords, ring)).toBe(true)
      expect(pointInRing([v.coords[0] + 0.01, v.coords[1] + 0.01], ring)).toBe(false)
    }
  })

  it('provides a closed Bulgaria border ring and world mask with hole', () => {
    expect(BULGARIA_RING.length).toBeGreaterThan(100)
    expect(BULGARIA_RING[0]).toEqual(BULGARIA_RING[BULGARIA_RING.length - 1])
    expect(WORLD_MASK_GEOJSON.geometry.coordinates).toHaveLength(2)
  })
})

describe('keepOn', () => {
  const size = { width: 1440, height: 900 }
  const padding = { top: 128, bottom: 64, left: 56, right: 56 }
  const keep = (center: [number, number], zoom: number) => keepOn(BULGARIA_BOUNDS, size, padding, center, zoom)

  it('stops zooming out and centres at the country view', () => {
    const home = keep([25.4, 42.7], 0)
    expect(home.zoom).toBeGreaterThan(6)
    expect(keep([151, -33], 0)).toEqual(home)
    expect(home.center[0]).toBeCloseTo(25.4647, 3)
  })

  it('stops panning at the borders and leaves the inside alone', () => {
    const [lng, lat] = keep([151, -33], 12).center
    expect(lng).toBeLessThan(28.5854)
    expect(lat).toBeGreaterThan(41.2)
    const sofia = keep([23.33, 42.69], 12)
    expect(sofia.center[0]).toBeCloseTo(23.33, 6)
    expect(sofia.center[1]).toBeCloseTo(42.69, 6)
    expect(sofia.zoom).toBe(12)
  })
})

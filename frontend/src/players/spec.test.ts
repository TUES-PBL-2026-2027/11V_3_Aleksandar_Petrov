import { describe, expect, it } from 'vitest'
import { balgarskaArmia } from '../demo/balgarskaArmia'
import { georgiAsparuhov } from '../demo/georgiAsparuhov'
import { hristoBotev } from '../demo/hristoBotev'
import { huvepharmaArena } from '../demo/huvepharmaArena'
import { lauta } from '../demo/lauta'
import { spartakVarna } from '../demo/spartakVarna'
import { ticha } from '../demo/ticha'
import { vasilLevski } from '../demo/vasilLevski'
import { DEFAULT_HOME_KIT, MIN_KIT_SEPARATION, kitDistance, matchKits } from './spec'

const VENUES = [
  balgarskaArmia,
  georgiAsparuhov,
  hristoBotev,
  huvepharmaArena,
  lauta,
  spartakVarna,
  ticha,
  vasilLevski,
]

function shirtPairs(shirts: string[]) {
  const pairs: [string, string][] = []
  for (let i = 0; i < shirts.length; i++) {
    for (let j = i + 1; j < shirts.length; j++) pairs.push([shirts[i], shirts[j]])
  }
  return pairs
}

describe('match kit palettes', () => {
  it.each(VENUES.map((v) => [v.id, v] as const))('%s defines homeKit and separates all four shirts', (_id, venue) => {
    const homeKit = venue.dressing?.homeKit
    expect(homeKit).toBeDefined()
    expect(homeKit!.shirt).toMatch(/^#[0-9a-f]{6}$/i)
    expect(homeKit!.shorts).toMatch(/^#[0-9a-f]{6}$/i)
    expect(homeKit!.socks).toMatch(/^#[0-9a-f]{6}$/i)

    const kits = matchKits(homeKit)
    expect(kits.home.outfield).toMatchObject(homeKit!)
    const shirts = [
      kits.home.outfield.shirt,
      kits.away.outfield.shirt,
      kits.home.gk.shirt,
      kits.away.gk.shirt,
    ]
    for (const [a, b] of shirtPairs(shirts)) {
      expect(kitDistance(a, b)).toBeGreaterThanOrEqual(MIN_KIT_SEPARATION)
    }
    expect(matchKits(homeKit)).toEqual(kits)
  })

  it('falls back to the generic default home kit when missing', () => {
    const kits = matchKits(undefined)
    expect(kits.home.outfield).toMatchObject(DEFAULT_HOME_KIT)
    const shirts = [
      kits.home.outfield.shirt,
      kits.away.outfield.shirt,
      kits.home.gk.shirt,
      kits.away.gk.shirt,
    ]
    for (const [a, b] of shirtPairs(shirts)) {
      expect(kitDistance(a, b)).toBeGreaterThanOrEqual(MIN_KIT_SEPARATION)
    }
  })
})

import { describe, expect, it } from 'vitest'
import { catalog, clubOf } from '../catalog'
import { kits } from '../demo/clubs'
import { drawMatch } from '../match'
import { rng } from '../rng'
import type { Club } from '../stadium/types'
import { MIN_KIT_SEPARATION, kitDistance, matchKits } from './spec'

const crests = Object.keys(import.meta.glob('/public/assets/logos/*'))
const all = Object.keys(catalog.clubs).map(clubOf)
const rivals = (home: Club) => all.filter((club) => club.league === home.league && club !== home)

describe('clubs', () => {
  it.each(all.map((club) => [club.name, club] as const))('%s has a crest and at least two whole kits', (_name, club) => {
    expect(crests).toContain(`/public${club.logo}`)
    expect(club.kits.length).toBeGreaterThanOrEqual(2)
    for (const kit of club.kits) for (const colour of [kit.shirt, kit.shorts, kit.socks]) expect(colour).toMatch(/^#[0-9a-f]{6}$/)
  })

  it.each(all.map((club) => [club.name, club] as const))('%s is told apart from every rival and both goalkeepers', (_name, home) => {
    for (const away of rivals(home)) {
      const kits = matchKits(home.kits, away.kits)
      const shirts = [kits.home.outfield, kits.away.outfield, kits.home.gk, kits.away.gk].map((kit) => kit.shirt)
      shirts.forEach((a, i) => shirts.slice(i + 1).forEach((b) =>
        expect(kitDistance(a, b), `${home.name} ${a} - ${away.name} ${b}`).toBeGreaterThanOrEqual(MIN_KIT_SEPARATION)))
    }
  })

  it('visitors keep their home kit unless it looks like the hosts\'', () => {
    expect(matchKits(kits.levski, kits.cskaSofia).away.outfield).toMatchObject(kits.cskaSofia[0])
    const derby = matchKits(kits.cska1948, kits.cskaSofia)
    expect(derby.home.outfield).toMatchObject(kits.cska1948[0])
    expect(derby.away.outfield).toMatchObject(kits.cskaSofia[1])
    // both of Рилски's kits are blue, so here the hosts change
    expect(matchKits(kits.montana, kits.rilski).home.outfield).toMatchObject(kits.montana[1])
  })
})

describe('the match of a visit', () => {
  it('is against the given rival, with a clock within the match and a score to go with it', () => {
    const rand = rng(1)
    for (let i = 0; i < 500; i++) {
      const rival = all[i % all.length]
      const { opponent, seconds, time, score } = drawMatch(rival, rand)
      expect(opponent).toBe(rival)
      expect(time).toMatch(/^([0-8]\d:[0-5]\d|90:00)$/)
      expect(seconds).toBeLessThanOrEqual(5400)
      for (const goals of score) expect(goals).toBeLessThanOrEqual(4)
    }
    expect(drawMatch(all[0], () => 0).score).toEqual([0, 0])
  })
})

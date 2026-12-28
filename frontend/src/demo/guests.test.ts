import { expect, it } from 'vitest'
import type { StadiumSpec } from '../stadium/build'
import { shopStadium } from '../testCatalog'

const files = import.meta.glob<Record<string, unknown>>(['./*.ts', '!./*.test.ts'], { eager: true })
const specs = Object.values(files).flatMap((module) =>
  Object.values(module).filter((value): value is StadiumSpec => !!value && typeof value === 'object' && 'ring' in value && 'seed' in value))

it.each(specs.map((spec): [string, StadiumSpec] => [spec.id, spec]))('%s sells visitors one sector, not named after them', (_id, spec) => {
  const stadium = shopStadium(spec)
  const guests = stadium.stands.filter((s) => s.guests)
  expect(guests).toHaveLength(1)
  expect(stadium.stands.some((s) => s.name.includes('Гости'))).toBe(false)
  // every block is in one sector and none is lost
  expect(stadium.stands.flatMap((s) => s.blockIds).sort()).toEqual(stadium.blocks.map((b) => b.id).sort())
  for (const { id: standId, blockIds } of guests) {
    const blocks = stadium.blocks.filter((b) => b.standId === standId)
    expect(blocks.map((b) => b.id).sort()).toEqual([...blockIds].sort())
    expect(new Set(blocks.map((b) => b.price)).size).toBe(1)
  }
})
it('covers all 26 stadiums', () => expect(specs).toHaveLength(26))

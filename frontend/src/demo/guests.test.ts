import { expect, it } from 'vitest'
import { buildStadium, type StadiumSpec } from '../stadium/build'

const files = import.meta.glob<Record<string, unknown>>('./*.ts', { eager: true })
const specs = Object.entries(files).filter(([path]) => !path.includes('.test.')).flatMap(([, module]) =>
  Object.values(module).filter((value): value is StadiumSpec => !!value && typeof value === 'object' && 'ring' in value && 'seed' in value))

it.each(specs.map((spec): [string, StadiumSpec] => [spec.id, spec]))('%s sells visitors a sector keeping its parent name', (_id, spec) => {
  const stadium = buildStadium(spec)
  const guests = stadium.stands.filter((s) => s.guests)
  expect(guests).toHaveLength(1)
  const specGuest = spec.stands.find((s): s is Extract<typeof spec.stands[number], { within: string; guests?: string[] }> => 'guests' in s && !!s.guests)!
  const parent = spec.stands.find((s): s is Extract<typeof spec.stands[number], { name: string }> => s.id === specGuest.within && 'name' in s)!
  expect(parent).toBeDefined()
  expect(guests[0].name).toBe(parent.name)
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

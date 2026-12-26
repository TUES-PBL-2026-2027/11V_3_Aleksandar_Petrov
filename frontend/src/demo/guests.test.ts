import { expect, it } from 'vitest'
import { buildStadium, type StadiumSpec } from '../stadium/build'

const files = import.meta.glob<Record<string, unknown>>('./*.ts', { eager: true })
const specs = Object.entries(files).filter(([path]) => !path.includes('.test.')).flatMap(([, module]) =>
  Object.values(module).filter((value): value is StadiumSpec => !!value && typeof value === 'object' && 'ring' in value && 'seed' in value))

// no source gives these a fixed visitors' sector, see memory/away-sectors.md
const NONE = ['aleksandar-shalamanov', 'vasil-levski', 'minyor', 'lazur', 'ivaylo', 'lokomotiv-sofia', 'bonchuk', 'yantra']

it.each(specs.map((spec): [string, StadiumSpec] => [spec.id, spec]))('%s sells the visitors a sector of their own where the real one does', (id, spec) => {
  const stadium = buildStadium(spec)
  const guests = stadium.stands.filter((s) => s.guests)
  expect(guests).toHaveLength(NONE.includes(id) ? 0 : 1)
  // every block is in one sector and none is lost
  expect(stadium.stands.flatMap((s) => s.blockIds).sort()).toEqual(stadium.blocks.map((b) => b.id).sort())
  for (const { id: standId, blockIds } of guests) {
    const blocks = stadium.blocks.filter((b) => b.standId === standId)
    expect(blocks.map((b) => b.id).sort()).toEqual([...blockIds].sort())
    expect(new Set(blocks.map((b) => b.price)).size).toBe(1)
  }
  if (spec.dressing?.awayFence) expect(guests).toHaveLength(1)
})
it('covers all 26 stadiums', () => expect(specs).toHaveLength(26))

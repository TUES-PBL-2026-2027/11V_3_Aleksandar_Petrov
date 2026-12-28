import { expect, it } from 'vitest'
import { yantra } from '../demo/yantra'
import { buildStadium } from './build'
import { applySale } from './sale'

it('takes every seat of a closed sector, the taken runs elsewhere, and everything without a match', () => {
  const sector = (code: string, closed: boolean, blocks: string[], price?: number) => ({
    code, name: code, closed, guests: false, blocks: blocks.map((id) => ({ code: id, price, vip: id === 'B-1', standing: false })),
  })
  const all = buildStadium(yantra).blocks.map((b) => b.id)
  const [open, shut] = [all.filter((id) => id !== 'B-1'), ['B-1']]
  const bowl = buildStadium(yantra)
  const stands = applySale(bowl, { match: { id: 1, awayClubSlug: 'hebar' }, sectors: [sector('X', false, open, 5), sector('Y', true, shut, 5)], taken: { 'A-1': [[1, 2, 3]] } })
  const seats = (id: string) => bowl.blocks.find((b) => b.id === id)!.seats
  expect(stands.map((s) => [s.id, s.blockIds.length])).toEqual([['X', open.length], ['Y', 1]])
  expect(seats('B-1').every((s) => s.status === 'sold')).toBe(true)
  expect(seats('A-1').filter((s) => s.status === 'sold').map((s) => [s.row, s.number])).toEqual([[1, 2], [1, 3]])

  const dark = buildStadium(yantra)
  expect(applySale(dark, { match: null, sectors: [sector('X', false, open), sector('GUESTS', false, shut)], taken: {} }).map((s) => [s.id, s.blockIds])).toEqual([['X', open], ['GUESTS', shut]])
  expect(dark.blocks.find((b) => b.id === 'B-1')).toMatchObject({ standId: 'GUESTS', vip: true, price: 0 })
  expect(dark.blocks.every((b) => b.seats.every((s) => s.status === 'sold'))).toBe(true)

  expect(() => applySale(buildStadium(yantra), { match: { id: 1, awayClubSlug: 'hebar' }, sectors: [sector('X', false, shut, 5)], taken: {} })).toThrow('no sector for block')
})

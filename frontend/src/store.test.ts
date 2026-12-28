import { beforeEach, expect, it } from 'vitest'
import { MAX_SEATS, blockById, soldOutStands, standById, stadium, useStore } from './store'

const state = useStore.getState
const { goBlock, goStand, goOverview, step, back, selectSeat, viewFromSeat, addSelected, removeFromCart, setSeats } = state()
const seats = blockById.get('B-5')!.seats
setSeats([[seats[0].id, 'held'], [seats[1].id, 'sold']])
const free = seats.filter((s) => s.status === 'free').map((s) => s.id)
const other = blockById.get('A-3')!.seats.find((s) => s.status === 'free')!.id

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true)
})

it('retraces the selected seat through each level without losing the cart', () => {
  const seatId = free[0]
  goBlock('B-5')
  selectSeat(seatId)
  addSelected()
  viewFromSeat()
  for (const level of ['block', 'stand', 'overview']) {
    step(-1)
    expect(state().level).toBe(level)
  }
  for (const level of ['stand', 'block', 'seat']) {
    step(1)
    expect(state().level).toBe(level)
  }
  expect(state()).toMatchObject({ standId: 'B', blockId: 'B-5', seatId, cart: [seatId] })
})

it('does not open a stale seat after dismissal or a sector change', () => {
  goBlock('B-5')
  selectSeat(free[0])
  back()
  step(1)
  expect(state()).toMatchObject({ level: 'block', seatId: null })
  goStand('A')
  step(1)
  expect(state()).toMatchObject({ level: 'stand', standId: 'A', blockId: null })
})

it('toggles seats individually in selection order, rejecting invalid, unavailable and off-block seats', () => {
  goBlock('B-5')
  selectSeat('unknown')
  selectSeat(other)
  selectSeat(seats.find((s) => s.status === 'held')!.id)
  selectSeat(seats.find((s) => s.status === 'sold')!.id)
  free.slice(0, 3).forEach(selectSeat)
  selectSeat(free[1])
  expect(state().selected).toEqual([free[0], free[2]])
  selectSeat(free[1])
  expect(state().selected).toEqual([free[0], free[2], free[1]])
  selectSeat(null)
  expect(state().selected).toEqual([])
})

it('previews each pending ticket without losing the group or allowing changes from the seat', () => {
  goBlock('B-5')
  const group = free.slice(0, 3)
  group.forEach(selectSeat)
  for (const id of group) {
    viewFromSeat(id)
    expect(state()).toMatchObject({ level: 'seat', seatId: id, match: { seatId: id } })
    selectSeat(free[4])
    addSelected()
    back()
    expect(state()).toMatchObject({ level: 'block', selected: group, cart: [], match: { seatId: id } })
    state().endMatch()
  }
  addSelected()
  addSelected()
  group.forEach(selectSeat)
  expect(state()).toMatchObject({ selected: [], cart: group })
})

it('counts tickets across blocks towards the same limit and releases capacity on removal', () => {
  goBlock('A-3')
  selectSeat(other)
  addSelected()
  goBlock('B-5')
  free.slice(0, MAX_SEATS + 1).forEach(selectSeat)
  expect(state().selected).toEqual(free.slice(0, MAX_SEATS - 1))
  removeFromCart(other)
  selectSeat(free[MAX_SEATS - 1])
  addSelected()
  selectSeat(free[MAX_SEATS])
  expect(state()).toMatchObject({ selected: [], cart: free.slice(0, MAX_SEATS) })
})

it('keeps pending seats across blocks and adds or removes them from any level except seat view', () => {
  goBlock('A-3')
  selectSeat(other)
  goBlock('B-5')
  selectSeat(free[0])
  expect(state().selected).toEqual([other, free[0]])
  goOverview()
  expect(state().selected).toEqual([other, free[0]])
  goBlock('B-5')
  viewFromSeat(other)
  expect(state()).toMatchObject({ level: 'seat', blockId: 'A-3', selected: [other, free[0]] })
  selectSeat(other)
  addSelected()
  expect(state().cart).toEqual([])
  step(-1)
  goStand('B')
  selectSeat(other)
  expect(state().selected).toEqual([free[0]])
  addSelected()
  expect(state()).toMatchObject({ selected: [], cart: [free[0]] })
})

it('opens a sector with one block straight on that block, and goes back to the stadium from it', () => {
  const { blockIds } = standById.get('B')!
  const rest = blockIds.filter((id) => id !== 'B-5')
  blockIds.splice(0, blockIds.length, 'B-5')
  goStand('B')
  expect(state()).toMatchObject({ level: 'block', blockId: 'B-5' })
  back()
  expect(state().level).toBe('overview')
  step(1)
  expect(state()).toMatchObject({ level: 'block', blockId: 'B-5' })
  blockIds.push(...rest)
})

it('marks a sector sold out only when every block in it is', () => {
  const [first, second] = stadium.stands
  const blocks = new Set([...first.blockIds, ...second.blockIds.slice(1)])
  expect([...soldOutStands(stadium.blocks, blocks)]).toEqual([first.id])
})

it('drops a selected seat somebody else takes and keeps sold-out blocks and sectors current', () => {
  goBlock('B-5')
  selectSeat(free[0])
  selectSeat(free[1])
  useStore.getState().setHover({ kind: 'seat', id: free[1], x: 1, y: 1 })
  setSeats([[free[1], 'held'], ['no-such-seat', 'sold']])
  expect(state()).toMatchObject({ selected: [free[0]], seatId: free[0], hover: null, revisions: { 'B-5': expect.any(Number) } })

  const blocks = standById.get('B')!.blockIds.map((id) => blockById.get(id)!)
  const open = blocks.flatMap((b) => b.seats).filter((s) => s.status === 'free').map((s) => s.id)
  setSeats(open.map((id) => [id, 'sold']))
  expect(state().soldOut.has('B-5')).toBe(true)
  expect(state().standSoldOut.has('B')).toBe(true)
  expect(state()).toMatchObject({ selected: [], seatId: null })

  setSeats(open.map((id) => [id, 'free']))
  expect(state().soldOut.has('B-5')).toBe(false)
  expect(state().standSoldOut.has('B')).toBe(false)
})

// last: it leaves a whole sector sold
it('goes back to the stadium from a block whose whole sector sold out meanwhile', () => {
  goBlock('B-5')
  setSeats(standById.get('B')!.blockIds.flatMap((id) => blockById.get(id)!.seats.map((s): [string, 'sold'] => [s.id, 'sold'])))
  step(-1)
  expect(state()).toMatchObject({ level: 'overview', standId: null, blockId: null })
})

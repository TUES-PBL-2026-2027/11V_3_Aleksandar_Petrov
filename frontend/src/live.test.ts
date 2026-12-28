import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Sale } from './catalog'
import { watchSeats } from './live'
import { sale, stadium } from './store'

const stomp = vi.hoisted(() => ({
  connect: () => {},
  say: (() => {}) as (seatCode: string, status: string) => void,
  forceDisconnect: vi.fn(),
  deactivate: vi.fn(),
}))
vi.mock('@stomp/stompjs', () => ({
  Client: class {
    forceDisconnect = stomp.forceDisconnect
    deactivate = stomp.deactivate
    constructor({ onConnect }: { onConnect: () => void }) { stomp.connect = onConnect }
    activate() {}
    subscribe(_: string, listen: (message: { body: string }) => void) {
      stomp.say = (seatCode, status) => listen({ body: JSON.stringify({ seatCode, status }) })
    }
  },
}))

let calls: { url: string; signal: AbortSignal; answer: (body: unknown, status?: number) => void }[]
const reload = vi.fn()
const settle = () => new Promise((done) => setTimeout(done))
const block = stadium.blocks.find((b) => b.seats.filter((s) => s.status === 'free').length > 3)!
const [a, b, c] = block.seats.filter((s) => s.status === 'free')
const states = () => [a, b, c].map((s) => s.status)
/** the sale the page was opened with, with these seats of the block taken besides */
const now = (...seats: typeof a[]): Sale => ({
  ...sale, taken: { ...sale.taken, [block.id]: seats.map((s) => [s.row, s.number, s.number]) },
})
let stop: () => void

beforeEach(() => {
  calls = []
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  for (const seat of [a, b, c]) seat.status = 'free'
  vi.stubGlobal('location', { protocol: 'http:', host: 'site', reload })
  vi.stubGlobal('fetch', (url: string, { signal }: { signal: AbortSignal }) => new Promise((resolve) => {
    calls.push({ url, signal, answer: (body, status = 200) => resolve({ status, ok: status === 200, json: async () => body }) })
  }))
  stop = watchSeats(sale.match!.id)
  stomp.connect()
})
afterEach(() => { stop(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

it('lets only the newest of overlapping reloads apply, with what arrived during it on top', async () => {
  stomp.connect()
  expect(calls[0].signal.aborted).toBe(true)
  stomp.say(b.id, 'HELD')
  calls[1].answer(now(a))
  await settle()
  calls[0].answer(now(c))
  await settle()
  expect(states()).toEqual(['sold', 'held', 'free'])
  stomp.say(a.id, 'FREE')
  expect(a.status).toBe('free')
  expect(reload).not.toHaveBeenCalled()
})

it('drops the connection after a failed reload, so the next connect loads again', async () => {
  stomp.say(a.id, 'SOLD')
  calls[0].answer(null, 500)
  await settle()
  expect(stomp.forceDisconnect).toHaveBeenCalledOnce()
  expect(a.status).toBe('sold')
  stomp.connect()
  calls[1].answer(now(b))
  await settle()
  expect(states()).toEqual(['free', 'sold', 'free'])
})

it('changes nothing once stopped', async () => {
  stomp.say(a.id, 'SOLD')
  stop()
  expect(calls[0].signal.aborted).toBe(true)
  expect(stomp.deactivate).toHaveBeenCalled()
  calls[0].answer({ ...now(b), match: null })
  await settle()
  expect(states()).toEqual(['free', 'free', 'free'])
  expect(reload).not.toHaveBeenCalled()
})

it.each<[string, (next: Sale) => void]>([
  ['another match', (next) => { next.match!.id++ }],
  ['another opponent', (next) => { next.match!.awayClubSlug = 'x' }],
  ['a closed sector', (next) => { next.sectors[0].closed = true }],
  ['another price', (next) => { next.sectors[0].blocks[0].price! += 1 }],
  ['one sector fewer', (next) => { next.sectors.pop() }],
])('reloads the page on %s', async (_, change) => {
  const next = structuredClone(now(a))
  change(next)
  calls[0].answer(next)
  await settle()
  expect(reload).toHaveBeenCalledOnce()
  expect(states()).toEqual(['free', 'free', 'free'])
})

it('keeps the page for the same sale listed in another order', async () => {
  const next = structuredClone(now(a))
  next.sectors.reverse().forEach((sector) => sector.blocks.reverse())
  calls[0].answer(next)
  await settle()
  expect(reload).not.toHaveBeenCalled()
  expect(states()).toEqual(['sold', 'free', 'free'])
})

it('reloads the page once the match is gone', async () => {
  calls[0].answer(null, 404)
  await settle()
  expect(calls[1].url).toMatch(/\/sectors$/)
  calls[1].answer(sale.sectors)
  await settle()
  expect(reload).toHaveBeenCalledOnce()
})

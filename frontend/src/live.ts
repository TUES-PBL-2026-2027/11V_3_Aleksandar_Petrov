import { Client } from '@stomp/stompjs'
import { loadSale, type Sale } from './catalog'
import { takenIn } from './stadium/sale'
import type { SeatStatus } from './stadium/types'
import { sale, stadium, useStore } from './store'

type Change = [seatId: string, status: SeatStatus]

/** what the page was built from, apart from the taken seats: any change to it takes a new page */
const shape = ({ match, sectors }: Sale) => JSON.stringify([match?.id, match?.awayClubSlug, sectors.map(({ code, name, closed, guests, blocks }) =>
  [code, name, closed, guests, blocks.map((b) => [b.code, b.price, b.vip, b.standing]).sort()]).sort()])

/** keeps the seats of the match on sale current; returns how to stop */
export function watchSeats(matchId: number) {
  /** the newest load of the whole state, with what arrives meanwhile, to apply on top of it */
  let loading: { waiting: Change[]; abort: AbortController } | null = null
  const apply = (changes: Change[]) => useStore.getState().setSeats(changes)

  // after every connect, so nothing said while there was no connection is lost
  const reload = async () => {
    loading?.abort.abort()
    const mine = loading = { waiting: [] as Change[], abort: new AbortController() }
    try {
      const next = await loadSale(stadium.id, mine.abort.signal)
      // a later connect or the end of watching took over
      if (loading !== mine) return
      if (shape(next) !== shape(sale)) return location.reload()
      const taken = takenIn(next)
      apply(stadium.blocks.flatMap((block) => block.seats.map((seat): Change =>
        [seat.id, !taken(block, seat) ? 'free' : seat.status === 'free' ? 'sold' : seat.status])))
    } catch (error) {
      if (loading !== mine) return
      console.error(error)
      // stomp connects again after its delay, and that loads again
      client.forceDisconnect()
    }
    loading = null
    apply(mine.waiting)
  }

  const client = new Client({
    brokerURL: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
    onConnect: () => {
      client.subscribe(`/topic/matches/${matchId}/seats`, ({ body }) => {
        const { seatCode, status } = JSON.parse(body) as { seatCode: string; status: 'FREE' | 'HELD' | 'SOLD' }
        const change: Change = [seatCode, status.toLowerCase() as SeatStatus]
        if (loading) loading.waiting.push(change)
        else apply([change])
      })
      void reload()
    },
  })
  client.activate()
  return () => {
    loading?.abort.abort()
    loading = null
    void client.deactivate()
  }
}

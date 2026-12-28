import { clubOf } from './catalog'
import type { Club } from './stadium/types'
import { sale, stadium } from './store'

export interface Match {
  opponent: Club
  seconds: number
  /** the clock as shown on the boards */
  time: string
  /** home goals, then away */
  score: [number, number]
}

const pad = (n: number) => String(n).padStart(2, '0')
const CHANCES = 4
// around 2.6 goals in a full match, and no more than one digit of the oldest board can show
const CONVERSION = 0.33

/** a moment of the match against `opponent` */
export function drawMatch(opponent: Club, rand: () => number): Match {
  const seconds = Math.floor(rand() * 5401)
  const goals = () => Array.from({ length: CHANCES }, rand).filter((r) => r < CONVERSION * seconds / 5400).length
  return {
    opponent,
    seconds,
    time: `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`,
    score: [goals(), goals()],
  }
}

/** today's match: the page loads once per visit, so it stays the same until the next one */
export const match: Match = sale.match
  ? drawMatch(clubOf(sale.match.awayClubSlug), Math.random)
  // nothing on sale: the boards keep an unnamed visitor at the start
  : { opponent: { ...stadium.club, name: 'Гости', logo: '' }, seconds: 0, time: '00:00', score: [0, 0] }

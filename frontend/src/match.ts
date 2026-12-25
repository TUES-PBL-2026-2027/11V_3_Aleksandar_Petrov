import { clubs } from './demo/clubs'
import type { Club } from './stadium/types'
import { stadium } from './store'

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

/** a moment of a match against a random club of the same league */
export function drawMatch(home: Club, rand: () => number): Match {
  const rivals = Object.values<Club>(clubs).filter((club) => club.league === home.league && club !== home)
  const seconds = Math.floor(rand() * 5401)
  const goals = () => Array.from({ length: CHANCES }, rand).filter((r) => r < CONVERSION * seconds / 5400).length
  return {
    opponent: rivals[Math.floor(rand() * rivals.length)],
    seconds,
    time: `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`,
    score: [goals(), goals()],
  }
}

/** today's match: the page loads once per visit, so it stays the same until the next one */
export const match = drawMatch(stadium.club, Math.random)

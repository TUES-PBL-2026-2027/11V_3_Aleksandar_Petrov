// the catalog the backend starts with stands in for the api in tests
import { catalog, clubOf, type ClubRow, type Sale, type StadiumRow } from './catalog'
import { buildStadium, type StadiumSpec } from './stadium/build'
import { applySale } from './stadium/sale'
import type { SeatRun } from './stadium/seatRuns'
import type { Stadium } from './stadium/types'

interface Entry {
  slug: string
  club: string
  name: string
  city: string
  sectors: (Sale['sectors'][number] & { blocks: { code: string; price: number; vip: boolean; standing: boolean; seats: SeatRun[] }[] })[]
  match: { away: string; soldOut: string[] }
}

// globs, not imports: the image is built without the backend folder next to it
const clubs = Object.values(import.meta.glob<ClubRow[]>('../../backend/src/main/resources/catalog/clubs.json', { eager: true, import: 'default' })).flat()
const files = import.meta.glob<Entry>('../../backend/src/main/resources/catalog/stadiums/*.json', { eager: true, import: 'default' })
const entries = Object.fromEntries(Object.values(files).map((entry) => [entry.slug, entry]))

function saleOf(slug: string): Sale {
  const { sectors, match } = entries[slug]
  const soldOut = sectors.flatMap((s) => s.blocks).filter((b) => match.soldOut.includes(b.code))
  return { match: { id: 1, awayClubSlug: match.away }, sectors, taken: Object.fromEntries(soldOut.map((b) => [b.code, b.seats])) }
}

/** a stadium as the site shows it */
export function shopStadium(spec: StadiumSpec): Stadium {
  const bowl = buildStadium(spec)
  const stands = applySale(bowl, saleOf(spec.id))
  const { name, city, club } = entries[spec.id]
  return { ...bowl, stands, name, city, club: clubOf(club) }
}

catalog.clubs = Object.fromEntries(clubs.map((club) => [club.slug, club]))
catalog.stadiums = Object.fromEntries(Object.values(entries).map((e, i): [string, StadiumRow] =>
  [e.slug, { id: i + 1, slug: e.slug, clubSlug: e.club, name: e.name, city: e.city }]))
// the store builds the first venue when no address picks one
catalog.sale = saleOf('balgarska-armia')

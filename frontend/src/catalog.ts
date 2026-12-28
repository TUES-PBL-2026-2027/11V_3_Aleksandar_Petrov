import { kits, neutralKits } from './demo/clubs'
import type { SeatRun } from './stadium/seatRuns'
import type { Club } from './stadium/types'

export interface ClubRow { slug: string; name: string; city: string; league: 1 | 2; logoUrl: string }
export interface StadiumRow { id: number; slug: string; clubSlug: string; name: string; city: string }
export interface Sector {
  code: string
  name: string
  closed: boolean
  guests: boolean
  /** in clockwise order; no price when no match is on sale */
  blocks: { code: string; price?: number; vip: boolean; standing: boolean }[]
}
/** what the shop sells of one stadium right now */
export interface Sale {
  /** null: no match on sale */
  match: { id: number; awayClubSlug: string } | null
  sectors: Sector[]
  taken: Record<string, SeatRun[]>
}

/** everything the shop knows that the page needs, filled before the modules that read it are imported */
export const catalog = {
  clubs: {} as Record<string, ClubRow>,
  stadiums: {} as Record<string, StadiumRow>,
  /** of the stadium the page was opened on */
  sale: null as Sale | null,
}

function found<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`the catalog has no ${what}`)
  return value
}

export const stadiumRow = (slug: string) => found(catalog.stadiums[slug], `stadium ${slug}`)

export function clubOf(slug: string): Club {
  const { name, league, logoUrl } = found(catalog.clubs[slug], `club ${slug}`)
  return { name, league, logo: logoUrl, kits: (kits as Record<string, Club['kits']>)[slug] ?? neutralKits }
}

/** null for a 404, an error for every other failure */
async function find<T>(url: string, stop?: AbortSignal): Promise<T | null> {
  const timeout = AbortSignal.timeout(15_000)
  // AbortSignal.any is missing before Safari 17.4, where a dropped load runs to its end
  const signal = stop && 'any' in AbortSignal ? AbortSignal.any([stop, timeout]) : timeout
  const response = await fetch(url, { signal })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return await response.json() as T
}

const get = async <T>(url: string, stop?: AbortSignal) => found(await find<T>(url, stop) ?? undefined, url)
const currentSale = (slug: string, stop?: AbortSignal) => find<Sale>(`/api/matches/current?stadium=${encodeURIComponent(slug)}`, stop)

async function notOnSale(slug: string, stop?: AbortSignal): Promise<Sale> {
  return { match: null, sectors: await get<Sector[]>(`/api/stadiums/${stadiumRow(slug).id}/sectors`, stop), taken: {} }
}

export const loadSale = async (slug: string, stop?: AbortSignal) => await currentSale(slug, stop) ?? notOnSale(slug, stop)

const bySlug = <T extends { slug: string }>(rows: T[]) => Object.fromEntries(rows.map((row) => [row.slug, row]))

export async function loadCatalog(stadium: string | null) {
  const [clubs, stadiums, sale] = await Promise.all([
    get<ClubRow[]>('/api/clubs'),
    get<StadiumRow[]>('/api/stadiums'),
    stadium ? currentSale(stadium) : null,
  ])
  catalog.clubs = bySlug(clubs)
  catalog.stadiums = bySlug(stadiums)
  // an address naming no stadium of ours ends up on the map
  if (stadium && catalog.stadiums[stadium]) catalog.sale = sale ?? await notOnSale(stadium)
}

import { venues, worldUrl } from './venues'

/** the lazy scenery chunk of scenery.ts per stadium, checked by preloadViewer.test.js */
export const SCENERY: Record<string, string> = {
  'aleksandar-shalamanov': 'Slavia',
  'lokomotiv-sofia': 'Lokomotiv',
  'bistritsa': 'Bistritsa',
  'minyor': 'Minyor',
  'lazur': 'Lazur',
  'beroe': 'Beroe',
  'dunav': 'Dunav',
  'arda': 'Arda',
  'druzhba': 'Druzhba',
  'ivaylo': 'Ivaylo',
  'hristo-botev-vratsa': 'HristoBotevVratsa',
  'ogosta': 'Ogosta',
  'lovech': 'Lovech',
  'yantra': 'Yantra',
  'pirin': 'Pirin',
  'hebar': 'Hebar',
  'bonchuk': 'Bonchuk',
  'lokomotiv-go': 'LokomotivGo',
  'georgi-asparuhov': 'Gerena',
  'vasil-levski': 'NationalStadium',
  'hristo-botev': 'HristoBotev',
  'huvepharma-arena': 'Huvepharma',
  'hristo-bonev': 'Lauta',
  'ticha': 'Ticha',
  'spartak-varna': 'Spartak',
}

/** written at build time by vite.config.ts */
interface Manifest { viewer: string[]; lazy: Record<string, string[]> }

const started = new Set<string>()
let manifest: Promise<Manifest> | undefined

async function get(url: string) {
  const response = await fetch(url, { priority: 'low' })
  if (!response.ok) throw new Error(url)
  return response
}

/** fills the http cache with what every stadium loads at startup and, given an id, with its own files, without evaluating any of it */
export function preloadViewer(stadiumId?: string): void {
  const venue = venues.find(({ spec }) => spec.id === stadiumId)
  if (import.meta.env.DEV || (stadiumId && !venue)) return
  manifest ??= get('/viewer-manifest.json').then((r) => r.json() as Promise<Manifest>)
  manifest.then(({ viewer, lazy }) => {
    for (const url of [...viewer, ...venue ? [...lazy[SCENERY[venue.spec.id]] ?? [], venue.spec.club.logo, worldUrl(venue.spec.id)] : []]) {
      if (!url || started.has(url)) continue
      started.add(url)
      // the body has to be read or the browser may not keep it
      get(url).then((r) => r.arrayBuffer()).catch(() => started.delete(url))
    }
  }).catch(() => { manifest = undefined })
}

/** what stands round a stadium, written by scripts/world.py */
export const worldUrl = (id: string) => `/assets/world/${id}.json`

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

async function get(url: string, priority: RequestPriority) {
  const response = await fetch(url, { priority })
  if (!response.ok) throw new Error(url)
  return response
}

/** fills the http cache with files of the build, without evaluating any of them */
function preload(files: (manifest: Manifest) => (string | undefined)[], priority: RequestPriority = 'low'): void {
  if (import.meta.env.DEV) return
  manifest ??= get('/viewer-manifest.json', priority).then((r) => r.json() as Promise<Manifest>)
  manifest.then((built) => {
    for (const url of files(built)) {
      if (!url || started.has(url)) continue
      started.add(url)
      // the body has to be read or the browser may not keep it
      get(url, priority).then((r) => r.arrayBuffer()).catch(() => started.delete(url))
    }
  }).catch(() => { manifest = undefined })
}

/** what every stadium loads at startup and, given an id, its own files */
const viewerFiles = ({ viewer, lazy }: Manifest, stadiumId?: string) =>
  [...viewer, ...stadiumId ? [...lazy[SCENERY[stadiumId]] ?? [], worldUrl(stadiumId)] : []]

/** ahead of the user picking a stadium */
export const preloadViewer = (stadiumId?: string, logo?: string) => preload((built) => [...viewerFiles(built, stadiumId), logo])

// the page is waiting for these. pictures stay out: they would take the line from what the scene is built from
export const startStadium = (stadiumId: string) => preload((built) =>
  viewerFiles(built, stadiumId).filter((url) => !/\.(jpg|png|webp)$/.test(url)), 'auto')

export const startMap = () => preload(({ lazy }) => lazy.HomeMap, 'auto')

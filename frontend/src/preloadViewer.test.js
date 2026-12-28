import { readFile } from 'node:fs/promises'
import { afterEach, expect, test, vi } from 'vitest'
import { preloadViewer, SCENERY, startMap, startStadium } from './preloadViewer'
import { venues } from './venues'

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

test('SCENERY covers exactly the chunks of scenery.ts', async () => {
  const scene = await readFile(new URL('./scene/scenery.ts', import.meta.url), 'utf8')
  const lazy = [...scene.matchAll(/import\('\.\/(\w+)'\)/g)].map((m) => m[1])
  expect(Object.values(SCENERY).sort()).toEqual(lazy.sort())
  for (const id of Object.keys(SCENERY)) expect(venues.map((v) => v.spec.id)).toContain(id)
})

test('downloads each file once, retries failures, and the map files alone', async () => {
  vi.stubEnv('DEV', false)
  let broken = true
  const fetch = vi.fn(async (url) => ({
    ok: !(broken && url === '/assets/a.js'),
    json: async () => ({ viewer: ['/assets/a.js'], lazy: { Gerena: ['/assets/g.js'], HomeMap: ['/assets/m.js'], Ticha: ['/assets/t.js', '/assets/textures/t.webp'] } }),
    arrayBuffer: async () => new ArrayBuffer(0),
  }))
  vi.stubGlobal('fetch', fetch)
  const run = async (id, logo) => { preloadViewer(id, logo); await new Promise((f) => setTimeout(f)) }
  const urls = () => fetch.mock.calls.map(([url]) => url)

  await run('georgi-asparuhov', '/assets/logos/levski.svg')
  expect(urls()).toEqual(['/viewer-manifest.json', '/assets/a.js', '/assets/g.js', '/assets/world/georgi-asparuhov.json', '/assets/logos/levski.svg'])
  broken = false
  await run('georgi-asparuhov', '/assets/logos/levski.svg')
  await run('georgi-asparuhov')
  expect(urls().slice(5)).toEqual(['/assets/a.js'])
  startMap()
  await new Promise((f) => setTimeout(f))
  expect(urls().slice(6)).toEqual(['/assets/m.js'])
  startStadium('ticha')
  await new Promise((f) => setTimeout(f))
  // no logo, no pictures
  expect(urls().slice(7)).toEqual(['/assets/t.js', '/assets/world/ticha.json'])
})

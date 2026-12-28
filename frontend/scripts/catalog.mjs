// rewrites the seat runs in backend/src/main/resources/catalog/stadiums from what the 3d code builds;
// everything else in those files is edited by hand. run after a stand changes shape: npm run catalog
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const dir = new URL('../../backend/src/main/resources/catalog/stadiums/', import.meta.url)
const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
})
try {
  const { venues } = await vite.ssrLoadModule('/src/venues.ts')
  const { buildStadium } = await vite.ssrLoadModule('/src/stadium/build.ts')
  const { seatRuns } = await vite.ssrLoadModule('/src/stadium/seatRuns.ts')

  const problems = []
  const files = venues.map(({ spec }) => {
    const name = `${spec.id}.json`
    const text = readFileSync(new URL(name, dir), 'utf8')
    const codes = JSON.parse(text).sectors.flatMap((sector) => sector.blocks.map((block) => block.code))
    const built = new Map(buildStadium(spec).blocks.map((block) => [block.id, block.seats]))
    for (const code of codes) if (!built.has(code)) problems.push(`${name}: block ${code} is not in the 3d stadium`)
    for (const code of built.keys()) if (!codes.includes(code)) problems.push(`${name}: block ${code} of the 3d stadium is missing`)

    let next = 0
    const rewritten = text.replace(/"seats"\s*:\s*\[(?:\s*\[[^[\]]*\]\s*,?)*\s*\]/g, () => {
      const seats = built.get(codes[next++])
      return `"seats": ${JSON.stringify(seatRuns(seats ?? [])).replaceAll(',', ', ')}`
    })
    if (next !== codes.length) problems.push(`${name}: every block needs one "seats" list`)
    return { name, text, rewritten }
  })
  for (const name of readdirSync(dir)) if (!files.some((file) => file.name === name)) problems.push(`${name}: no such stadium in src/venues.ts`)
  if (problems.length) throw new Error(`nothing written\n${problems.join('\n')}`)

  const changed = files.filter((file) => file.text !== file.rewritten)
  for (const { name, rewritten } of changed) writeFileSync(new URL(name, dir), rewritten)
  console.log(changed.length ? `rewrote ${changed.map((file) => file.name).join(', ')}` : 'nothing changed')
} finally {
  await vite.close()
}

import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** lists what the viewer and each of its lazy chunks download, for src/preloadViewer.ts */
function viewerManifest(): Plugin {
  return {
    name: 'viewer-manifest',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const chunks = new Map(Object.values(bundle).flatMap((c) => c.type === 'chunk' ? [[c.fileName, c] as const] : []))
      const lazyRoots = new Set<string>()
      // a chunk, its static imports, their css and the public models and textures their code names
      const collect = (root: string) => {
        const files = new Set<string>()
        const seen = new Set<string>()
        const walk = (name: string) => {
          const chunk = chunks.get(name)
          // the entry chunk is already loaded by whoever preloads
          if (!chunk || chunk.isEntry || seen.has(name)) return
          seen.add(name)
          files.add(`/${name}`)
          chunk.viteMetadata?.importedCss.forEach((css) => files.add(`/${css}`))
          for (const [asset] of chunk.code.matchAll(/\/assets\/(?:models|textures|logos)\/[\w./-]+\.\w+/g)) files.add(asset)
          chunk.dynamicImports.forEach((lazy) => lazyRoots.add(lazy))
          chunk.imports.forEach(walk)
        }
        walk(root)
        return [...files]
      }
      const viewer = [...chunks.values()].find((c) => c.moduleIds.some((id) => id.endsWith('/src/Viewer.tsx')))
      if (!viewer) this.error('no chunk holds src/Viewer.tsx')
      const files = collect(viewer.fileName)
      const lazy = Object.fromEntries([...lazyRoots].map((name) => [chunks.get(name)!.name, collect(name)]))
      this.emitFile({ type: 'asset', fileName: 'viewer-manifest.json', source: JSON.stringify({ viewer: files, lazy }) })
    },
  }
}

export default defineConfig({
  plugins: [react(), viewerManifest()],
  server: { allowedHosts: ['.ts.net'] },
})

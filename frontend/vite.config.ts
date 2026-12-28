/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** the app is imported once the catalog is in, so the page asks for its code alongside the catalog */
function preloadApp(): Plugin {
  return {
    name: 'preload-app',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle }) {
        const chunks = Object.values(bundle!).flatMap((c) => c.type === 'chunk' ? [c] : [])
        const app = chunks.find((c) => c.moduleIds.some((id) => id.endsWith('/src/App.tsx')))
        if (!app) throw new Error('no chunk holds src/App.tsx')
        return [app.fileName, ...app.imports.filter((name) => !chunks.find((c) => c.fileName === name)?.isEntry)]
          .map((name) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${name}` }, injectTo: 'head' as const }))
      },
    },
  }
}

/** lists what the viewer and each of its lazy chunks download, for src/preloadViewer.ts */
function viewerManifest(): Plugin {
  return {
    name: 'viewer-manifest',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const chunks = new Map(Object.values(bundle).flatMap((c) => c.type === 'chunk' ? [[c.fileName, c] as const] : []))
      const lazyRoots = new Set([...chunks.values()].flatMap((c) => c.dynamicImports))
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
          for (const [asset] of chunk.code.matchAll(/\/assets\/(?:models|textures|logos|world)\/[\w./-]+\.\w+/g)) files.add(asset)
          chunk.imports.forEach(walk)
        }
        walk(root)
        return [...files]
      }
      const viewer = [...chunks.values()].find((c) => c.moduleIds.some((id) => id.endsWith('/src/Viewer.tsx')))
      if (!viewer) this.error('no chunk holds src/Viewer.tsx')
      const files = collect(viewer.fileName)
      const lazy = Object.fromEntries([...lazyRoots].map((name) => [chunks.get(name)!.name, collect(name)]))
      if (!lazy.HomeMap) this.error('no lazy chunk is named HomeMap')
      this.emitFile({ type: 'asset', fileName: 'viewer-manifest.json', source: JSON.stringify({ viewer: files, lazy }) })
    },
  }
}

export default defineConfig(({ mode }) => {
  const backend = loadEnv(mode, '.', 'API_').API_URL ?? 'http://localhost:8082'
  return {
    plugins: [react(), preloadApp(), viewerManifest()],
    server: {
      allowedHosts: ['.ts.net'],
      proxy: { '/api': backend, '/ws': { target: backend, ws: true } },
    },
    test: { setupFiles: './src/testCatalog.ts' },
  }
})

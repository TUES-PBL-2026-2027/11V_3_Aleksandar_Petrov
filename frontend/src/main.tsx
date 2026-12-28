import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import './styles.css'
import { loadCatalog } from './catalog'
import { startMap, startStadium } from './preloadViewer'
import { LoadError } from './ui/LoadError'

// no StrictMode: drei <Html> loses labels on its double mount
// block browser zoom (ctrl/cmd + wheel, trackpad pinch, ctrl/cmd +/-/0) so the 3D view keeps its framing
addEventListener('wheel', (e) => e.ctrlKey && e.preventDefault(), { passive: false })
addEventListener('gesturestart', (e) => e.preventDefault())
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0'].includes(e.key)) e.preventDefault()
})

const root = createRoot(document.getElementById('root')!)
root.render(<div className="wordmark opening">Трибуна</div>)
// the screen's files download while the data does
const stadium = new URLSearchParams(location.search).get('stadium')
if (stadium) startStadium(stadium)
else startMap()
// the shop's data comes first: venues, store and match read it as they load
loadCatalog(stadium)
  .then(() => import('./App'))
  .then(({ default: App }) => root.render(<App />))
  .catch((error: unknown) => {
    console.error(error)
    root.render(<LoadError />)
  })

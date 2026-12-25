import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import './styles.css'
import App from './App'

// no StrictMode: drei <Html> loses labels on its double mount
// block browser zoom (ctrl/cmd + wheel, trackpad pinch, ctrl/cmd +/-/0) so the 3D view keeps its framing
addEventListener('wheel', (e) => e.ctrlKey && e.preventDefault(), { passive: false })
addEventListener('gesturestart', (e) => e.preventDefault())
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0'].includes(e.key)) e.preventDefault()
})

createRoot(document.getElementById('root')!).render(<App />)

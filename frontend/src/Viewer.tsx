import { Scene } from './scene/Scene'
import { Overlay } from './ui/Overlay'

export default function Viewer() {
  return <div className="app"><Scene /><Overlay /></div>
}

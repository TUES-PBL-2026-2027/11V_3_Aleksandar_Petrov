import type { ComponentType } from 'react'
import type { MapTarget } from './navigation'
import { Scene } from './scene/Scene'
import { Overlay } from './ui/Overlay'

export default function Viewer({ scenery, onMap }: { scenery?: ComponentType; onMap?: (target: MapTarget) => void }) {
  return <div className="app"><Scene scenery={scenery} /><Overlay onMap={onMap} /></div>
}

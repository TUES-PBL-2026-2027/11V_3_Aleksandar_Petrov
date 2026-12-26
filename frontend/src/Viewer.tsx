import type { ComponentType } from 'react'
import { Scene } from './scene/Scene'
import { Overlay } from './ui/Overlay'

export default function Viewer({ scenery }: { scenery?: ComponentType }) {
  return <div className="app"><Scene scenery={scenery} /><Overlay /></div>
}

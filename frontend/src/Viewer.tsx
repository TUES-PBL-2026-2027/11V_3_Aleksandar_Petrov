import { useEffect, type ComponentType } from 'react'
import type { MapTarget } from './navigation'
import { watchSeats } from './live'
import { Scene } from './scene/Scene'
import { sale } from './store'
import { Overlay } from './ui/Overlay'

export default function Viewer({ scenery, onMap }: { scenery?: ComponentType; onMap?: (target: MapTarget) => void }) {
  useEffect(() => sale.match ? watchSeats(sale.match.id) : undefined, [])
  return <div className="app"><Scene scenery={scenery} /><Overlay onMap={onMap} /></div>
}

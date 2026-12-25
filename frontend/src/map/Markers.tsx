import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { insets } from './camera'
import { solveCallouts, type CalloutBadge, type SafeRect } from './callouts'
import type { Place } from './places'

interface MarkersProps {
  map: MapLibreMap
  kind: 'city' | 'stadium-pin'
  places: Place[]
  on: boolean
  onPick: (id: string) => void
}

/** Badges pinned to the map. Positions go straight to the DOM on every map frame, never through state. */
export function Markers({ map, kind, places, on, onPick }: MarkersProps) {
  const list = useRef<HTMLUListElement>(null)

  useLayoutEffect(() => {
    const nodes = [...list.current!.children].map((item) => {
      const [svg, dot, badge] = item.children as unknown as [SVGElement, HTMLElement, HTMLElement]
      return { svg, lines: [...svg.children], dot, badge, width: 0 }
    })
    let box: CalloutBadge
    let rect: SafeRect

    const sync = () => {
      const snap = map.isMoving() ? (v: number) => v : Math.round
      const anchors = places.map(({ id, coords }, i) => ({ id, ...map.project(coords), halfW: nodes[i].width / 2 }))
      for (const [i, c] of solveCallouts(anchors, box, rect).entries()) {
        const { svg, lines, dot, badge, width } = nodes[i]
        badge.style.transform = `translate3d(${snap(c.badgeX - width / 2)}px, ${snap(c.badgeY - box.top)}px, 0)`
        const showLeader = kind === 'stadium-pin' && c.hasLeader
        dot.style.opacity = showLeader ? '1' : '0'
        dot.style.pointerEvents = showLeader ? 'auto' : 'none'
        svg.style.opacity = showLeader ? '1' : '0'
        if (showLeader) {
          dot.style.transform = `translate3d(${snap(c.anchorX)}px, ${snap(c.anchorY)}px, 0)`
          for (const line of lines) {
            line.setAttribute('x1', c.anchorX.toFixed(1))
            line.setAttribute('y1', c.anchorY.toFixed(1))
            line.setAttribute('x2', c.lineEndX.toFixed(1))
            line.setAttribute('y2', c.lineEndY.toFixed(1))
          }
        }
      }
    }
    const measure = () => {
      let height = 0
      for (const node of nodes) {
        node.width = node.badge.offsetWidth
        height = Math.max(height, node.badge.offsetHeight)
      }
      if (kind === 'city') {
        box = { top: height / 2, bottom: height / 2, radius: 0, leader: 0 }
      } else {
        const radius = nodes[0].badge.querySelector<HTMLElement>('.stadium-pin__crest')!.offsetWidth / 2
        box = { top: radius, bottom: radius, radius, leader: 26 }
      }
      const { top, bottom } = insets(map)
      const { clientWidth, clientHeight } = map.getContainer()
      rect = { minX: 8, maxX: clientWidth - 8, minY: top + 8, maxY: clientHeight - bottom }
      sync()
    }

    measure()
    let mounted = true
    document.fonts.ready.then(() => { if (mounted) measure() })
    const subs = [map.on('render', sync), map.on('moveend', sync), map.on('resize', measure)]
    return () => {
      mounted = false
      subs.forEach((s) => s.unsubscribe())
    }
  }, [map, kind, places])

  return (
    <ul className="markers" ref={list} data-on={on} inert={!on}>
      {places.map(({ id, label, body }, i) => (
        <li key={id} className="marker" style={{ '--i': i } as CSSProperties}>
          <svg className="marker__leader" aria-hidden="true"><line /><line /></svg>
          <span className="marker__dot" aria-hidden="true" onClick={() => onPick(id)} />
          <div className="marker__badge">
            <button type="button" className={kind} aria-label={label} onClick={() => onPick(id)}>{body}</button>
          </div>
        </li>
      ))}
    </ul>
  )
}

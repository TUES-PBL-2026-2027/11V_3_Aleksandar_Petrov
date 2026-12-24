import { useFrame } from '@react-three/fiber'
import { memo, useCallback, useLayoutEffect, useRef } from 'react'
import { Matrix4, Vector3 } from 'three'
import { formatPrice } from '../format'
import { SLOTS, pathPoint, rowDepth, slotLength } from '../stadium/geometry'
import { blockById, minPrice, stadium, standSoldOut, useStore, type Hover } from '../store'

type Label = {
  id: string
  name: string
  price: string
  closed?: boolean
  position: Vector3
}

type Pin = {
  element: HTMLDivElement
  leader: HTMLSpanElement
  position: Vector3
  width: number
  height: number
  x: number
  y: number
  shown: boolean
  leaderTransform: string
}

const pins = new Map<Element, Pin>()
const placed: Pin[] = []
const gap = 6
let bounds: DOMRectReadOnly | undefined
const projected = new Vector3()
const previousView = new Matrix4()
const previousProjection = new Matrix4()
let surfaceElement: HTMLDivElement | null = null
let dirty = true
const { goStand, setHover } = useStore.getState()
let observer: ResizeObserver | undefined

function observe(element: Element) {
  observer ??= new ResizeObserver((entries) => {
    dirty = true
    for (const { target, contentRect } of entries) {
      const pin = pins.get(target)
      if (pin) {
        pin.width = Math.ceil(contentRect.width)
        pin.height = Math.ceil(contentRect.height)
      } else if (target === surfaceElement) {
        bounds = target.getBoundingClientRect()
      }
    }
  })
  observer.observe(element)
}

function setVisibility(pin: Pin, shown: boolean) {
  if (pin.shown === shown) return
  pin.shown = shown
  pin.element.style.visibility = shown ? 'visible' : 'hidden'
}

export function LabelProjector() {
  useFrame(({ camera, size }) => {
    if (!bounds || !pins.size) return
    if (!dirty && previousView.equals(camera.matrixWorldInverse) && previousProjection.equals(camera.projectionMatrix)) return
    dirty = false
    previousView.copy(camera.matrixWorldInverse)
    previousProjection.copy(camera.projectionMatrix)
    const { left, top, width, height } = bounds
    placed.length = 0
    for (const pin of pins.values()) {
      projected.copy(pin.position).project(camera)
      if (!pin.width || projected.z < -1 || projected.z > 1 || !Number.isFinite(projected.x + projected.y)) {
        setVisibility(pin, false)
        continue
      }

      const anchorX = Math.round(((projected.x + 1) * size.width) / 2 - left)
      const anchorY = Math.round(((1 - projected.y) * size.height) / 2 - top)
      const x = Math.round(Math.max(0, Math.min(width - pin.width, anchorX - pin.width / 2)))
      const y = Math.round(Math.max(0, Math.min(height - pin.height, anchorY - pin.height / 2)))
      const fits = (x: number, y: number) =>
        x >= 0 && x + pin.width <= width && y >= 0 && y + pin.height <= height &&
        !placed.some((other) =>
          x < other.x + other.width + gap && x + pin.width + gap > other.x &&
          y < other.y + other.height + gap && y + pin.height + gap > other.y,
        )

      const freeX = x
      let freeY: number | undefined
      for (let step = 0; step <= 12; step++) {
        const offset = Math.ceil(step / 2) * (pin.height + gap) * (step % 2 ? -1 : 1)
        if (!fits(x, y + offset)) continue
        freeY = y + offset
        break
      }

      setVisibility(pin, freeY !== undefined)
      if (freeY === undefined) continue
      if (pin.x !== freeX || pin.y !== freeY) {
        pin.x = freeX
        pin.y = freeY
        pin.element.style.transform = `translate(${freeX}px, ${freeY}px)`
      }
      placed.push(pin)

      const dx = Math.max(0, Math.min(width, anchorX)) - freeX - pin.width / 2
      const dy = Math.max(0, Math.min(height, anchorY)) - freeY - pin.height / 2
      const inside = Math.abs(dx) <= pin.width / 2 && Math.abs(dy) <= pin.height / 2
      const line = inside ? 'none' : `rotate(${Math.atan2(dy, dx)}rad) scaleX(${Math.hypot(dx, dy)})`
      if (pin.leaderTransform !== line) {
        pin.leaderTransform = line
        pin.leader.style.transform = line
        pin.leader.hidden = inside
      }
    }
  })
  return null
}

const sectors: Label[] = stadium.stands.map((stand) => {
  const blocks = stand.blockIds.map((id) => blockById.get(id)!)
  const top = Math.max(...blocks.map(b => b.tier))
  const upper = blocks.filter(b => b.tier === top)
  const middle = stadium.id === 'vasil-levski' && stand.id === 'A'
    ? blockById.get('A-lodge-2')!
    : upper[Math.floor(upper.length / 2)]
  const [x, y, z] = middle.centroid
  const position = new Vector3(x, y + 16, z)
  if (stadium.id === 'georgi-asparuhov' && stand.id === 'V') {
    const centre = upper.find((block) => block.slot === 'S')!
    const back = rowDepth(centre.profile, centre.profile.rows)
    const p = pathPoint(stadium.shape, 'S', 0.5, back)
    position.set(p.x, y + 15, p.z)
  }
  if (stadium.id === 'georgi-asparuhov' && stand.id === 'B') {
    const spans = upper.slice().sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || a.s0 - b.s0).map((block) => {
      const d = rowDepth(block.profile, block.profile.rows / 2)
      const length = slotLength(stadium.shape, block.slot, d) * (block.s1 - block.s0)
      return { block, d, length }
    })
    let distance = spans.reduce((total, span) => total + span.length, 0) / 2
    for (const { block, d, length } of spans) {
      if (distance <= length) {
        const s = block.s0 + (block.s1 - block.s0) * (distance / length)
        const point = pathPoint(stadium.shape, block.slot, s, d)
        position.set(point.x, y + 16, point.z)
        break
      }
      distance -= length
    }
  }
  return {
    id: stand.id, name: stand.name, price: stand.closed ? 'Затворено' : standSoldOut.has(stand.id) ? 'Разпродадено' : `От ${formatPrice(minPrice(stand.id))}`, closed: standSoldOut.has(stand.id),
    position,
  }
})

export function Labels() {
  const labels = useStore((s) => (s.labelsReady && s.level === 'overview' ? sectors : undefined))
  const surface = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = surface.current!
    surfaceElement = element
    observe(element)
    return () => {
      observer?.unobserve(element)
      surfaceElement = null
      bounds = undefined
    }
  }, [])
  return (
    <div className="label-surface" ref={surface}>
      {labels?.map((label, index) => <MapLabel key={label.id} label={label} index={index} />)}
    </div>
  )
}

const MapLabel = memo(function MapLabel({ label, index }: { label: Label; index: number }) {
  const hot = useStore((s) => s.hover?.kind === 'stand' && s.hover.id === label.id)
  const leader = useRef<HTMLSpanElement>(null)
  const attach = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    pins.set(element, {
      element, leader: leader.current!, position: label.position,
      width: 0, height: 0, x: -1, y: -1, shown: false, leaderTransform: 'none',
    })
    observe(element)
    return () => {
      observer?.unobserve(element)
      pins.delete(element)
      dirty = true
    }
  }, [label.position])
  const hover: Hover = { kind: 'stand', id: label.id, x: -1, y: -1 }
  return (
    <div className="pin" ref={attach}>
      <span className="pin__leader" ref={leader} hidden aria-hidden="true" />
      <button
        type="button"
        className={`tag fade tag--sector${hot ? ' is-hot' : ''}`}
        style={{ animationDelay: `${Math.min(index, 6) * 12}ms` }}
        disabled={label.closed}
        aria-label={`${label.name}, ${label.price}`}
        onClick={() => goStand(label.id)}
        onPointerEnter={() => !label.closed && setHover(hover)}
        onPointerLeave={() => setHover(null)}
        onFocus={() => !label.closed && setHover(hover)}
        onBlur={() => setHover(null)}
      >
        <span className="tag__name">{label.name}</span>
        <span className="tag__price">{label.price}</span>
      </button>
    </div>
  )
})

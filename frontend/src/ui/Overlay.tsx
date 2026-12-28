import { useEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type MouseEvent } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { COLORS } from '../colors'
import { formatPrice } from '../format'
import { COUNTRY, routeUrl, type MapTarget } from '../navigation'
import type { Stand } from '../stadium/types'
import { MAX_SEATS, blockById, freePlaces, onSale, seatById, stadium, onlyBlock, standById, useStore } from '../store'
import { Labels } from './Labels'
import { RouteNav, type RouteStep } from './RouteNav'
import { blockLabel } from './blockLabel'
import { buildStandMap } from './blockMap'

function StandName({ stand }: { stand: Stand }) {
  return stand.guests ? <><span className="guests-mark">Гости</span> {stand.name}</> : <>{stand.name}</>
}
const standText = (stand: Stand) => stand.guests ? `Гости · ${stand.name}` : stand.name

const STATUS_ITEMS = [
  [COLORS.available, 'Свободно'],
  [COLORS.held, 'Запазено'],
  [COLORS.sold, 'Разпродадено'],
  [COLORS.mine, 'Твое'],
]
const ORDER_LIMIT = `До ${MAX_SEATS} места на поръчка`
const totalPrice = (ids: string[]) => ids.reduce((sum, id) => sum + seatById.get(id)!.block.price, 0)
const { back, step, goOverview, goStand, goBlock, selectSeat, setCartOpen, addSelected, removeFromCart, viewFromSeat, setHover } = useStore.getState()
const clearHover = () => setHover(null)

function ticketName(id: string) {
  const { seat, block } = seatById.get(id)!
  return block.standing ? `Правостоящ · №${seat.number}` : `Ред ${seat.row - (block.rowOffset ?? 0)} · Място ${seat.number}`
}

export function Overlay({ onMap }: { onMap?: (target: MapTarget) => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || useStore.getState().cartOpen || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
      if (event.key === 'Escape') back()
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        if (!event.repeat) step(event.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const onBrandClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!onMap || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    onMap({ level: 'country' })
  }

  return (
    <div className="overlay" onPointerEnter={clearHover}>
      <header className="masthead">
        <a className="identity fade" href="/" aria-label="Всички стадиони" onClick={onBrandClick}>
          <span className="wordmark">Трибуна</span>
          <span className="venue">{stadium.name} <Icon name="next" /></span>
        </a>
      </header>
      <Location onMap={onMap} />
      <CartButton />
      <div className="labels"><Labels /></div>
      <div className="dock">
        {!onSale && <p className="legend fade">Все още няма мач в продажба</p>}
        <BlockStrip />
        <SeatLegend />
        <SeatCard />
      </div>
      <Tooltip />
      <CartPopup />
    </div>
  )
}

function Icon({ name }: { name: 'back' | 'cart' | 'close' | 'next' }) {
  const paths = {
    back: 'M11 5l-7 7 7 7M4 12h16',
    cart: 'M3 4h2.5L8 16h10l3-9H6M9 20h.01M17 20h.01',
    close: 'M6 6l12 12M18 6 6 18',
    next: 'm9 6 6 6-6 6',
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Button({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`btn ${className}`} {...props} />
}

function Location({ onMap }: { onMap?: (target: MapTarget) => void }) {
  const { level, standId, blockId } = useStore(useShallow(({ level, standId, blockId }) => ({
    level, standId, blockId,
  })))
  const goMap = (target: MapTarget) => {
    if (onMap) onMap(target)
    else location.assign(routeUrl({ screen: 'map', target }))
  }
  const parts: RouteStep[] = [
    { key: 'country', label: COUNTRY, onClick: () => goMap({ level: 'country' }) },
    { key: 'city', label: stadium.city, onClick: () => goMap({ level: 'city', city: stadium.city }) },
    { key: 'stadium', label: stadium.name, onClick: level === 'overview' ? undefined : goOverview },
  ]
  if (standId) parts.push({ key: standId, label: <StandName stand={standById.get(standId)!} />, onClick: () => goStand(standId) })
  if (blockId && !onlyBlock(standId!)) parts.push({ key: blockId, label: blockLabel(blockById.get(blockId)!) })

  return <RouteNav steps={parts} label="Избор на място" />
}

function CartButton() {
  const cart = useStore((s) => s.cart)
  return (
    <Button className="cart-button fade" onClick={() => setCartOpen(true)} aria-haspopup="dialog">
      <Icon name="cart" />
      <span>Количка</span>
      <span className="cart-button__count num" key={cart.length}>{cart.length}</span>
      {cart.length > 0 && <span className="cart-button__total num">{formatPrice(totalPrice(cart))}</span>}
    </Button>
  )
}

function BlockStrip() {
  const standId = useStore((s) => (s.level === 'stand' && s.labelsReady ? s.standId : null))
  const hoveredId = useStore((s) => (s.hover?.kind === 'block' ? s.hover.id : null))
  const soldOut = useStore((s) => s.soldOut)
  // a sold-out block needs more room for its text
  const map = useMemo(() => standId && soldOut ? buildStandMap(stadium, standId) : null, [standId, soldOut])
  if (!standId || !map) return null
  const stand = standById.get(standId)!
  const gridTemplateColumns = map.tracks.map((w) => `${w.toFixed(3)}fr`).join(' ')
  return (
    <nav className={`block-strip fade${map.rows > 1 ? ' block-strip--stacked' : ''}${stand.guests ? ' block-strip--guests' : ''}`} aria-label={`${standText(stand)} – блокове`} onPointerLeave={clearHover}>
      {stand.guests && <span className="block-strip__guests">Гости · {stand.name}</span>}
      <div className="block-strip__rail">
        <div
          className="block-strip__grid"
          style={{ gridTemplateColumns, minWidth: `${map.minWidth}px` }}
        >
          {map.cells.map(({ block, colStart, colEnd, rowStart, rowEnd }) => {
            const closed = soldOut.has(block.id)
            const hot = hoveredId === block.id
            const shortName = block.vip ? `ВИП ${block.label}` : block.label
            return (
              <button
                key={block.id}
                type="button"
                className={`block-strip__cell${block.vip ? ' block-strip__cell--vip' : ''}${hot ? ' is-hot' : ''}`}
                style={{ gridColumn: `${colStart} / ${colEnd}`, gridRow: `${rowStart} / ${rowEnd}` }}
                disabled={closed}
                aria-label={`${blockLabel(block)}, ${closed ? 'Разпродадено' : formatPrice(block.price)}`}
                onClick={() => goBlock(block.id)}
                onPointerEnter={() => !closed && setHover({ kind: 'block', id: block.id, x: -1, y: -1 })}
                onFocus={() => !closed && setHover({ kind: 'block', id: block.id, x: -1, y: -1 })}
                onBlur={clearHover}
              >
                <span className="block-strip__name">{shortName}</span>
                <span className="block-strip__price num">{closed ? 'Разпродадено' : formatPrice(block.price)}</span>
              </button>
            )
          })}
        </div>
      </div>
    </nav>
  )
}

function SeatLegend() {
  const block = useStore((s) => s.level === 'block' && s.blockId ? blockById.get(s.blockId) : null)
  const selected = useStore((s) => s.selected)
  const cart = useStore((s) => s.cart)
  // redraws the free count when others take or free a place
  useStore((s) => block && s.revisions[block.id])
  if (!block) return null
  if (block.standing) return (
    <div className="legend standing fade" aria-live="polite">
      <strong>Правостоящи</strong>
      <span>{freePlaces(block, selected, cart).length} свободни</span>
      <span>{formatPrice(block.price)}</span>
    </div>
  )
  return (
    <ul className="legend fade" aria-label="Наличност на местата">
      {STATUS_ITEMS.map(([color, label]) => (
        <li key={label}><span style={{ backgroundColor: color }} aria-hidden="true" />{label}</li>
      ))}
    </ul>
  )
}

function SeatCard() {
  const preview = useStore((s) => s.level === 'seat' ? s.seatId : null)
  const selected = useStore((s) => s.selected)
  if (preview) {
    const { block } = seatById.get(preview)!
    return (
      <aside className="ticket ticket--preview fade num" aria-label={block.vip ? `Изглед от мястото, ${blockLabel(block)}` : 'Изглед от мястото'}>
        <strong>{ticketName(preview)}</strong>
        <strong>{formatPrice(block.price)}</strong>
        <Button className="btn--primary" onClick={back}>
          <Icon name="back" /> {block.standing ? 'Към трибуната' : 'Към местата'}
        </Button>
      </aside>
    )
  }
  return selected.length ? <TicketList selected={selected} /> : null
}

function TicketList({ selected }: { selected: string[] }) {
  const count = useStore((s) => s.cart.length) + selected.length
  const [expanded, setExpanded] = useState(true)
  const list = useRef<HTMLOListElement>(null)
  const last = selected[selected.length - 1]
  useEffect(() => {
    if (expanded && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [expanded, last])
  return (
    <aside className="ticket fade num" aria-label="Избрани билети">
      <div className="ticket__rows" data-open={expanded} inert={!expanded}>
        <div className="ticket__clip">
        <ol className="ticket-list" id="selected-tickets" ref={list}>
          {selected.map((id, index) => {
            const { block } = seatById.get(id)!
            const ticket = `Билет ${index + 1}`
            const previewLabel = block.standing ? 'Изглед оттук' : 'Изглед от мястото'
            const stand = standById.get(block.standId)!
            return (
              <li key={id} className="fade">
                <span className="ticket__where">{ticket} · <StandName stand={stand} /> · {blockLabel(block)}</span>
                <strong>{ticketName(id)}</strong>
                <strong>{formatPrice(block.price)}</strong>
                <button type="button" className="ticket__view" onClick={() => viewFromSeat(id)} aria-label={`${previewLabel}, ${ticket}`}>
                  {previewLabel}
                </button>
                <button type="button" className="icon-button" onClick={() => selectSeat(id)} aria-label={`Премахни ${ticket}`}>
                  <Icon name="close" />
                </button>
              </li>
            )
          })}
        </ol>
        </div>
      </div>
      <div className="ticket__actions">
        <div className="ticket__total">
          <button type="button" className="ticket__summary" aria-controls="selected-tickets" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            <span>Общо</span>
            <strong>{formatPrice(totalPrice(selected))}</strong>
            <Icon name="next" />
          </button>
          <span className="ticket__count" aria-live="polite" aria-label={ORDER_LIMIT}>{count} от {MAX_SEATS} билета</span>
        </div>
        <Button className="btn--primary ticket__add" onClick={addSelected}>Добави в количката</Button>
      </div>
    </aside>
  )
}

function CartPopup() {
  const open = useStore((s) => s.cartOpen)
  const cart = useStore((s) => s.cart)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      className="cart-dialog"
      ref={ref}
      aria-labelledby="cart-title"
      onCancel={(event) => {
        event.preventDefault()
        setCartOpen(false)
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) setCartOpen(false)
      }}
    >
      <div className="cart-panel">
        <div className="cart-panel__head">
          <h2 id="cart-title">Количка</h2>
          <button type="button" className="icon-button" onClick={() => setCartOpen(false)} aria-label="Затвори количката">
            <Icon name="close" />
          </button>
        </div>
        {cart.length === 0 ? (
          <p className="cart-panel__empty">Все още няма избрани места.</p>
        ) : (
          <>
            <ul className="cart-list">
              {cart.map((id) => {
                const { block } = seatById.get(id)!
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className="cart-list__seat"
                      onClick={() => viewFromSeat(id)}
                    >
                      <span><StandName stand={standById.get(block.standId)!} /> · {blockLabel(block)}</span>
                      <strong>{ticketName(id)}</strong>
                    </button>
                    <span className="num">{formatPrice(block.price)}</span>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => removeFromCart(id)}
                      aria-label={`Премахни ${blockLabel(block)}, ${ticketName(id)}`}
                    >
                      <Icon name="close" />
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="cart-panel__total">
              <span>Общо</span>
              <strong className="num">{formatPrice(totalPrice(cart))}</strong>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}

function Tooltip() {
  const id = useStore((s) => {
    const h = s.hover
    return h?.kind === 'block' && h.x >= 0 ? h.id : null
  })
  const closed = useStore((s) => !!id && s.soldOut.has(id))
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!id) return
    const tip = ref.current!
    const move = ({ hover }: ReturnType<typeof useStore.getState>) => {
      if (hover?.id !== id) return
      const x = Math.max(8, Math.min(hover.x + 14, innerWidth - 134))
      const y = Math.max(8, Math.min(hover.y + 16, innerHeight - 132))
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
    }
    move(useStore.getState())
    return useStore.subscribe(move)
  }, [id])
  if (!id) return null
  const block = blockById.get(id)!
  return (
    <div className={`tip${closed ? ' tip--closed' : ''}`} ref={ref}>
      <strong>{blockLabel(block)}</strong>
      <span className="num">{closed ? 'Разпродадено' : formatPrice(block.price)}</span>
    </div>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'

const NARROW_QUERY = '(max-width: 760px)'

export interface RouteStep {
  key: string
  label: ReactNode
  onClick?: () => void
}

function useNarrow() {
  const [narrow, setNarrow] = useState(() => typeof matchMedia === 'function' && matchMedia(NARROW_QUERY).matches)
  useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const mq = matchMedia(NARROW_QUERY)
    const sync = () => setNarrow(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return narrow
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** single owner of the top/bottom breadcrumb bar, shared by the satellite map and the 3D viewer */
export function RouteNav({ steps, label }: { steps: RouteStep[]; label: string }) {
  const narrow = useNarrow()
  const [open, setOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const collapse = narrow && steps.length > 3
  const hidden = collapse ? steps.slice(0, -2) : []
  const visible = collapse ? steps.slice(-2) : steps
  const idKey = steps.map((s) => s.key).join('\0')

  useEffect(() => {
    setOpen(false)
  }, [idKey, collapse])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  return (
    <nav className="route fade" ref={navRef} aria-label={label}>
      <ol className="route__path">
        {collapse && (
          <li className="route__collapsed">
            <button
              type="button"
              className="route__step route__more"
              aria-label="Пълен път"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              •••
            </button>
            {open && (
              <ul className="route__menu fade" role="menu">
                {hidden.map((step) => (
                  <li key={step.key} role="none">
                    <button
                      type="button"
                      role="menuitem"
                      className="route__menu-item"
                      onClick={() => {
                        setOpen(false)
                        step.onClick?.()
                      }}
                    >
                      {step.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )}
        {visible.map(({ key, label: text, onClick }, i) => {
          const last = i === visible.length - 1
          return (
            <li key={key} className={last ? 'route__item route__item--current' : 'route__item'}>
              {(i > 0 || collapse) && <Chevron />}
              {last || !onClick
                ? <span className="route__step" aria-current={last ? 'step' : undefined}><span className="route__text">{text}</span></span>
                : <button type="button" className="route__step" onClick={onClick}><span className="route__text">{text}</span></button>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

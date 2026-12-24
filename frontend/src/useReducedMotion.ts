import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'

export const useReducedMotion = () =>
  useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
  )

import { useEffect, useState } from 'react'
import { stadium } from '../store'

/** the home club crest as a loaded image, or null while loading or when the stadium has no logo */
export function useCrest(url = stadium.logo) {
  const [crest, setCrest] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!url) return
    const image = new Image()
    image.onload = () => setCrest(image)
    image.src = url
  }, [url])
  return crest
}

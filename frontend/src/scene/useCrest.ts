import { useEffect, useState } from 'react'
import { stadium } from '../store'

/** a club crest, the home one by default, as a loaded image, or null while loading */
export function useCrest(url = stadium.club.logo) {
  const [crest, setCrest] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const image = new Image()
    image.onload = () => setCrest(image)
    image.src = url
  }, [url])
  return crest
}

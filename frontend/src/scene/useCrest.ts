import { useEffect, useState } from 'react'
import { DefaultLoadingManager } from 'three'
import { stadium } from '../store'

const loaded = new Map<string, HTMLImageElement>()
function load(url: string, done: () => void) {
  const image = new Image()
  // decode() would wait for the page to be on screen, and it may be built ahead of that
  image.onload = () => { loaded.set(url, image); done() }
  image.onerror = done
  image.src = url
}

/** fetches a picture before the scene is built, so whatever carries it is painted once */
export function preloadPicture(url: string) {
  DefaultLoadingManager.itemStart(url)
  load(url, () => DefaultLoadingManager.itemEnd(url))
}
preloadPicture(stadium.club.logo)

/** a picture to paint on a canvas, the home crest by default, or null while loading */
export function useCrest(url = stadium.club.logo) {
  const [, setCount] = useState(0)
  useEffect(() => { if (!loaded.has(url)) load(url, () => setCount((n) => n + 1)) }, [url])
  return loaded.get(url) ?? null
}

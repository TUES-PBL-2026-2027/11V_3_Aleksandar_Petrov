import { useLoader } from '@react-three/fiber'
import { DefaultLoadingManager, ImageBitmapLoader, LoadingManager, Texture, TextureLoader } from 'three'

// browsers read the options they know as soon as they are called
let turns = false
if (typeof createImageBitmap === 'function') createImageBitmap(new ImageData(1, 1), { get imageOrientation() { turns = true; return 'flipY' as const } }).catch(() => {})

const pictures = new LoadingManager()
let letPicturesGo = () => {}
const dataFirst = new Promise<void>((go) => { letPicturesGo = go })

// pictures are unpacked off the main thread, so sending one to the graphics card is a plain copy.
// they are handed over before they arrive: the scene and its shaders get ready while they download
if (turns) TextureLoader.prototype.load = function (url, onLoad) {
  const texture = new Texture<HTMLImageElement>()
  // a bitmap can't be turned over on its way there
  texture.flipY = false
  const loader = new ImageBitmapLoader(pictures)
  pictures.itemStart(url)
  // the models and the land are small and everything is built from them, so the big pictures don't share the line with them
  void dataFirst.then(() => loader.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).load(url, (image) => {
    texture.image = image as unknown as HTMLImageElement
    texture.needsUpdate = true
  }, undefined, console.error)).then(() => pictures.itemEnd(url))
  onLoad?.(texture)
  return texture
}

/** asks for the pictures of a useTexture or useLoader before the scene is built; the list has to be the same one */
export const preloadTextures = (files: string | string[]) => useLoader.preload(TextureLoader, files)

const settled = (manager: LoadingManager) => new Promise<void>((done) => {
  manager.itemStart('gate')
  manager.onLoad = done
  manager.itemEnd('gate')
})

/** once the pictures of the materials are there, so the first frame has all of them */
export const picturesReady = () => settled(pictures)

/** once every other file asked for so far is there */
export async function assetsReady() {
  await settled(DefaultLoadingManager)
  letPicturesGo()
  // the loaders hand their files over a moment later
  await new Promise((done) => setTimeout(done))
}

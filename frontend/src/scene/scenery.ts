import type { ComponentType } from 'react'

/** a stadium with scenery of its own; the others get the shared roof and facade */
const SCENERY: Record<string, () => Promise<ComponentType>> = {
  'aleksandar-shalamanov': () => import('./Slavia').then((m) => m.Slavia),
  'lokomotiv-sofia': () => import('./Lokomotiv').then((m) => m.Lokomotiv),
  'bistritsa': () => import('./Bistritsa').then((m) => m.Bistritsa),
  'minyor': () => import('./Minyor').then((m) => m.Minyor),
  'lazur': () => import('./Lazur').then((m) => m.Lazur),
  'beroe': () => import('./Beroe').then((m) => m.Beroe),
  'dunav': () => import('./Dunav').then((m) => m.Dunav),
  'arda': () => import('./Arda').then((m) => m.Arda),
  'druzhba': () => import('./Druzhba').then((m) => m.Druzhba),
  'ivaylo': () => import('./Ivaylo').then((m) => m.Ivaylo),
  'hristo-botev-vratsa': () => import('./HristoBotevVratsa').then((m) => m.HristoBotevVratsa),
  'ogosta': () => import('./Ogosta').then((m) => m.Ogosta),
  'lovech': () => import('./Lovech').then((m) => m.Lovech),
  'yantra': () => import('./Yantra').then((m) => m.Yantra),
  'pirin': () => import('./Pirin').then((m) => m.Pirin),
  'hebar': () => import('./Hebar').then((m) => m.Hebar),
  'bonchuk': () => import('./Bonchuk').then((m) => m.Bonchuk),
  'lokomotiv-go': () => import('./LokomotivGo').then((m) => m.LokomotivGo),
  'georgi-asparuhov': () => import('./Gerena').then((m) => m.Gerena),
  'vasil-levski': () => import('./NationalStadium').then((m) => m.NationalStadium),
  'hristo-botev': () => import('./HristoBotev').then((m) => m.HristoBotev),
  'huvepharma-arena': () => import('./Huvepharma').then((m) => m.Huvepharma),
  'hristo-bonev': () => import('./Lauta').then((m) => m.Lauta),
  'ticha': () => import('./Ticha').then((m) => m.Ticha),
  'spartak-varna': () => import('./Spartak').then((m) => m.Spartak),
}

export const loadScenery = async (id: string): Promise<ComponentType | undefined> => SCENERY[id]?.()

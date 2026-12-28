import { clubOf, stadiumRow } from './catalog'
import type { StadiumSpec } from './stadium/build'
import type { Club } from './stadium/types'
import type { horizons } from './demo/horizons'
import { aleksandarShalamanov } from './demo/aleksandarShalamanov'
import { balgarskaArmia } from './demo/balgarskaArmia'
import { bistritsa } from './demo/bistritsa'
import { georgiAsparuhov } from './demo/georgiAsparuhov'
import { hristoBotev } from './demo/hristoBotev'
import { huvepharmaArena } from './demo/huvepharmaArena'
import { lazur } from './demo/lazur'
import { beroe } from './demo/beroe'
import { dunav } from './demo/dunav'
import { arda } from './demo/arda'
import { druzhba } from './demo/druzhba'
import { ivaylo } from './demo/ivaylo'
import { hristoBotevVratsa } from './demo/hristoBotevVratsa'
import { ogosta } from './demo/ogosta'
import { lovech } from './demo/lovech'
import { yantra } from './demo/yantra'
import { pirin } from './demo/pirin'
import { hebar } from './demo/hebar'
import { bonchuk } from './demo/bonchuk'
import { lokomotivGo } from './demo/lokomotivGo'
import { lauta } from './demo/lauta'
import { lokomotivSofia } from './demo/lokomotivSofia'
import { minyor } from './demo/minyor'
import { spartakVarna } from './demo/spartakVarna'
import { ticha } from './demo/ticha'
import { vasilLevski } from './demo/vasilLevski'
import { STADIUM_OUTLINES } from './map/outlines'

/** where a stadium stands and what it looks like */
interface Site {
  spec: StadiumSpec
  coords: [number, number]
  /** compass direction of the scene's +x */
  bearing: number
  /** whose mountains stand on the horizon */
  horizon: keyof typeof horizons
  footprint: [number, number]
  outline?: [number, number][]
  /** Google's picture shows the stadium as it was before, so its city is on Esri */
  satellite?: 'esri'
}

/** a site with what the catalog says about it */
export interface Venue extends Site {
  readonly name: string
  readonly city: string
  readonly club: Club
}

const sites: Site[] = [
  { spec: balgarskaArmia, coords: [23.33977, 42.68417], bearing: 44.3, horizon: 'sofia', footprint: [182, 154], outline: STADIUM_OUTLINES['balgarska-armia'], satellite: 'esri' },
  { spec: georgiAsparuhov, coords: [23.36326, 42.70537], bearing: 337, horizon: 'sofia', footprint: [212, 168], outline: STADIUM_OUTLINES['georgi-asparuhov'] },
  { spec: vasilLevski, coords: [23.33525, 42.68756], bearing: 49.1, horizon: 'sofia', footprint: [258, 188], outline: STADIUM_OUTLINES['vasil-levski'] },
  { spec: hristoBotev, coords: [24.76450, 42.13996], bearing: 1, horizon: 'plovdiv', footprint: [176, 138], outline: STADIUM_OUTLINES['hristo-botev'] },
  { spec: huvepharmaArena, coords: [26.52761, 43.53462], bearing: 43, horizon: 'razgrad', footprint: [176, 128], outline: STADIUM_OUTLINES['huvepharma-arena'] },
  { spec: lauta, coords: [24.77162, 42.13385], bearing: 334.4, horizon: 'plovdiv', footprint: [172, 136], outline: STADIUM_OUTLINES['hristo-bonev'] },
  { spec: ticha, coords: [27.93126, 43.21573], bearing: 326.3, horizon: 'varna', footprint: [170, 118], outline: STADIUM_OUTLINES['ticha'] },
  { spec: spartakVarna, coords: [27.912359, 43.218643], bearing: 324.6, horizon: 'varna', footprint: [194, 134], outline: STADIUM_OUTLINES['spartak-varna'] },
  { spec: aleksandarShalamanov, coords: [23.2720031, 42.6752154], bearing: 19.83, horizon: 'sofia', footprint: [220, 165], outline: STADIUM_OUTLINES['aleksandar-shalamanov'] },
  { spec: lokomotivSofia, coords: [23.314676, 42.737599], bearing: 21.63, horizon: 'sofia', footprint: [234, 188], outline: STADIUM_OUTLINES['lokomotiv-sofia'] },
  { spec: bistritsa, coords: [23.363386, 42.5912112], bearing: 338.86, horizon: 'sofia', footprint: [150, 116], outline: STADIUM_OUTLINES['bistritsa'] },
  { spec: minyor, coords: [23.0233793, 42.606581], bearing: 32.93, horizon: 'pernik', footprint: [224, 154], outline: STADIUM_OUTLINES['minyor'] },
  { spec: lazur, coords: [27.4703942, 42.5124159], bearing: 80.62, horizon: 'burgas', footprint: [214, 150], outline: STADIUM_OUTLINES['lazur'] },
  { spec: beroe, coords: [25.6153362, 42.4327461], bearing: 57.08, horizon: 'staraZagora', footprint: [246, 184], outline: STADIUM_OUTLINES['beroe'] },
  { spec: dunav, coords: [25.9630470, 43.8480459], bearing: 348.72, horizon: 'ruse', footprint: [212, 156], outline: STADIUM_OUTLINES['dunav'] },
  { spec: arda, coords: [25.3780409, 41.6411902], bearing: 357.86, horizon: 'kardzhali', footprint: [210, 156], outline: STADIUM_OUTLINES['arda'] },
  { spec: druzhba, coords: [27.8268245, 43.5560202], bearing: 35.47, horizon: 'dobrich', footprint: [204, 138], outline: STADIUM_OUTLINES['druzhba'] },
  { spec: ivaylo, coords: [25.6202680, 43.0772107], bearing: 98.3, horizon: 'velikoTarnovo', footprint: [244, 166], outline: STADIUM_OUTLINES['ivaylo'] },
  { spec: hristoBotevVratsa, coords: [23.5687143, 43.2008366], bearing: 25.45, horizon: 'vratsa', footprint: [212, 155], outline: STADIUM_OUTLINES['hristo-botev-vratsa'] },
  { spec: ogosta, coords: [23.2254399, 43.3984079], bearing: 317.25, horizon: 'montana', footprint: [195, 120], outline: STADIUM_OUTLINES['ogosta'] },
  { spec: lovech, coords: [24.7247634, 43.1430614], bearing: 30.4, horizon: 'lovech', footprint: [160, 133], outline: STADIUM_OUTLINES['lovech'] },
  { spec: yantra, coords: [25.3197037, 42.8602161], bearing: 327.7, horizon: 'gabrovo', footprint: [195, 135], outline: STADIUM_OUTLINES['yantra'] },
  { spec: pirin, coords: [23.1001585, 42.0267087], bearing: 46.3, horizon: 'blagoevgrad', footprint: [204, 126], outline: STADIUM_OUTLINES['pirin'] },
  { spec: hebar, coords: [24.3226949, 42.2107841], bearing: 158.4, horizon: 'pazardzhik', footprint: [190, 126], outline: STADIUM_OUTLINES['hebar'] },
  { spec: bonchuk, coords: [23.1356665, 42.2753776], bearing: 4.2, horizon: 'dupnitsa', footprint: [212, 138], outline: STADIUM_OUTLINES['bonchuk'] },
  { spec: lokomotivGo, coords: [25.6804779, 43.1235813], bearing: 359.2, horizon: 'gornaOryahovitsa', footprint: [212, 152], outline: STADIUM_OUTLINES['lokomotiv-go'] },
]

// read on use, so the catalog script can load the specs with no data
export const venues: Venue[] = sites.map((site) => ({
  ...site,
  get name() { return stadiumRow(site.spec.id).name },
  get city() { return stadiumRow(site.spec.id).city },
  get club() { return clubOf(stadiumRow(site.spec.id).clubSlug) },
}))

const id = new URLSearchParams(globalThis.location?.search).get('stadium')
export const currentVenue = venues.find(({ spec }) => spec.id === id)

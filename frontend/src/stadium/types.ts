export type SeatStatus = 'free' | 'held' | 'sold'

export type SlotId = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'

export interface Seat {
  id: string
  row: number
  number: number
  x: number
  y: number
  z: number
  rotY: number
  status: SeatStatus
  color: number
}

/**
 * a slot cut through a terrace at a block boundary, open to the concourse behind: it starts `row` rows up, is `rows` rows long
 * and the rows above it run on over its roof. all widths in metres
 */
export interface Portal {
  row: number
  rows: number
  /** half the slot's width, side walls included */
  half: number
  /** the stairs on both sides of it, and down the two ends of the terrace */
  stair: number
}

/** what a terrace with open slots has at a block's edge: its outer stair or a slot */
export type Edge = 'end' | 'portal'

export interface TierProfile {
  d0: number
  h0: number
  rows: number
  rowDepth: number
  rise: number
  fascia: number
  openBack?: boolean
  /** metres of flat walkway between the front wall and the first row */
  apron?: number
  /** half the width of a stair between two blocks; defaults to AISLE_HALF */
  aisle?: number
  /** metres from chair to chair, when this terrace's chairs stand closer or wider than the rest */
  seat?: number
  /** every other row stands half a seat further along */
  stagger?: boolean
  /** paint of this terrace's stairs, when it differs from the rest of its stand */
  aislePaint?: string
  /** the stand's entrances are open slots instead of boxes built into the stairs */
  portal?: Portal
}

/** a strip of a block that loses its lowest rows; an open one has no front wall either, a `top` one loses its highest rows */
export interface Cutout { s0: number; s1: number; rows: number; open?: boolean; top?: boolean }

export interface Block {
  standing?: boolean
  id: string
  label: string
  /** a vip box: called ВИП, with its own price */
  vip: boolean
  standId: string
  tier: number
  /** the terrace this block is built on: a tier, or a row range of one when a stand skips rows */
  profile: TierProfile
  price: number
  /** a vomitory opens at this block's start edge */
  vomitory: boolean | 'middle'
  /** on a terrace with open slots: the start and end edge */
  edges?: [Edge, Edge]
  /** width in metres of the stair at the start and end edge where it is not the terrace's own; 0: the seats run on into the next slot */
  ends?: [number | undefined, number | undefined]
  slot: SlotId
  s0: number
  s1: number
  seats: Seat[]
  rowOffset?: number
  cutouts?: Cutout[]
  /** metres each of the lowest rows stops short of the block edge at s = at */
  inset?: { at: number; rows: number[] }
  centroid: [number, number, number]
  normal: [number, number]
}

export interface Stand {
  id: string
  name: string
  /** not in use in real life: nothing on sale, labelled as closed */
  closed?: boolean
  /** the visitors' sector */
  guests?: boolean
  blockIds: string[]
}

export interface BowlShape {
  centerZ?: number
  northHalfLength?: number
  /** a bend that is not the quarter circle between two straights: where it starts along x and its own r0; the straights beside it run up to it */
  bends?: Partial<Record<SlotId, { x: number; r0: number; endX?: number; backInset?: { from: number; to: number; metres: number } }>>
  a: number
  b: number
  r0: number
}

/** the colours and finishes a stadium sets for the shared scenery */
export interface Look {
  /** painted stairs, per stand where they differ */
  aisle: string | Partial<Record<SlotId, string>>
  /** the front walls stay bare concrete */
  bareWalls: boolean
  /** old terraces with dark, stained concrete */
  weathered: boolean
  /** tint of the terrace concrete, where it is paler than the usual one */
  concrete?: string
  /** backs of the pitch boards */
  boardBack?: string
  trim: string
  /** gate posts and everything in the club's colour */
  club: string
  screen: string
  seats: { pad: string; back: string }
  /** `clear` makes the back see-through too, `frame` paints the steel */
  shelter: { color: string; opacity: number; clear?: boolean; frame?: string }
}

/** outfield shirt, shorts and socks colours */
export interface KitColours {
  shirt: string
  shorts: string
  socks: string
}

/** the typefaces of `scene/signFont.ts` */
export type SignFace = 'wide' | 'plain' | 'condensed' | 'tall' | 'round' | 'soft' | 'slab' | 'serif' | 'block'

export interface Club {
  name: string
  /** 1 is Първа лига, 2 is Втора лига */
  league: 1 | 2
  /** the crest's address */
  logo: string
  /** home, away and maybe a third */
  kits: KitColours[]
}

/** what keeps the visitors apart, heights in metres */
export interface AwayFence {
  kind: 'mesh' | 'bars'
  colour: string
  /** along the front of the sector */
  front?: number
  /** up the stairs at its two outer ends, clockwise; 0 for none */
  sides: [number, number]
  /** along the back of the sector */
  back?: number
  /** wire mesh stretched over the top of the cage, closing it from above */
  top?: boolean
  /** the height the front stands on, when it is not the top of the front wall, and how far before the wall */
  base?: number
  lead?: number
  /** the gate in the front: its colour, and where along the front from 0 to 1 */
  gate?: string
  gateAt?: number
  /** a net over the fence on one side */
  net?: { at: 'front' | 'start' | 'end'; height: number; colour: string }
}

/** optional scene settings; every field has a default derived from the stands */
export interface Dressing {
  openAir?: boolean
  /** horizontal space clear of the structures facing a sector */
  sectorCameraBounds?: { x: [number, number]; z: [number, number] }
  /** blocks and sectors with something in front of them: how many degrees the camera steps round to its right (- is left), and how far down it looks */
  views?: Record<string, { yaw?: number; tilt?: number }>
  tunnelSlot?: SlotId
  /** the stand with a hospitality level instead of a ribbon screen */
  boxStand: string
  ribbonSlots: SlotId[]
  videoCorners: SlotId[]
  gates: { slot: SlotId; s: number }[]
  /** openings in the front railing for entrances at pitch level, `width` in metres */
  frontRecesses?: { slot: SlotId; s: number; width: number }[]
  awayFence: AwayFence
  /** metres of each team shelter along the wall; defaults to 8 */
  dugoutLength: number
  /** metres from halfway to a team shelter, and its seats: how many rows, metres between chairs */
  dugoutFrom: number
  fourthOfficial?: boolean
  /** an old track apron: the shelters stand this far from the touchline and the technical areas end on the asphalt */
  dugoutSetback: number
  dugoutSeats: { rows: number; pitch: number }
  /** the stand the team shelters are in front of, when it is not the tunnel's */
  dugoutSlot: SlotId
  /** metres from the pitch lines to the boards around it */
  boardsOff: number
  /** the same behind the goals, where it differs */
  boardsEnds: number
  /** the boards behind the goals run unbroken this far to each side of the goal's middle, short of a track */
  boardsEndsHalf: number
  /** sides of the pitch without boards */
  boardless: SlotId[]
  /** half the size of the lawn, when it runs on past the boards to the stands; `outline` cuts it to a shape inside that */
  turf: { x: number; z: number; outline?: [x: number, z: number][] }
  look: Look
  /** typefaces its signs use besides the wide one, loaded before anything is painted */
  signFaces: SignFace[]
  /** the stadium's own scenery builds the fence on the front walls */
  ownFence: boolean
  /** lowest rows cut back for the track in three steps: the block, and where the cut starts and each step's width as fractions of it */
  trackCut: { block: string; from: number; step: number }
}

export interface Stadium {
  id: string
  name: string
  city: string
  shape: BowlShape
  tiers: TierProfile[]
  roof: { inner: number; outer: number; hInner: number; hOuter: number }
  stands: Stand[]
  blocks: Block[]
  /** the home club */
  club: Club
  dressing?: Partial<Dressing>
}

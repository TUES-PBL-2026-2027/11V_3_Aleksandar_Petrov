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

export interface TierProfile {
  d0: number
  h0: number
  rows: number
  rowDepth: number
  rise: number
  fascia: number
  openBack?: boolean
  /** half the width of a stair between two blocks; defaults to AISLE_HALF */
  aisle?: number
  /** paint of this terrace's stairs, when it differs from the rest of its stand */
  aislePaint?: string
  /** the stand's entrances are open slots instead of boxes built into the stairs */
  portal?: Portal
}

/** a strip of a block that loses its lowest rows; an open one has no front wall either */
export interface Cutout { s0: number; s1: number; rows: number; open?: boolean }

export interface Block {
  standing?: boolean
  id: string
  label: string
  kind?: 'lodge'
  standId: string
  tier: number
  /** the terrace this block is built on: a tier, or a row range of one when a stand skips rows */
  profile: TierProfile
  price: number
  /** a vomitory opens at this block's start edge */
  vomitory: boolean | 'middle'
  slot: SlotId
  s0: number
  s1: number
  seats: Seat[]
  cutouts?: Cutout[]
  /** metres each of the lowest rows stops short of the block edge at s = at */
  inset?: { at: number; rows: number[] }
  centroid: [number, number, number]
  normal: [number, number]
}

export interface Stand {
  id: string
  name: string
  blockIds: string[]
}

export interface BowlShape {
  northHalfLength?: number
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
  trim: string
  /** gate posts and everything in the club's colour */
  club: string
  screen: string
  seats: { pad: string; back: string }
  /** `clear` makes the back see-through too */
  shelter: { color: string; opacity: number; clear?: boolean }
}

/** optional scene settings; every field has a default derived from the stands */
export interface Dressing {
  openAir?: boolean
  tunnelSlot?: SlotId
  /** the stand with a hospitality level instead of a ribbon screen */
  boxStand: string
  ribbonSlots: SlotId[]
  videoCorners: SlotId[]
  gates: { slot: SlotId; s: number }[]
  awayBlocks: string[]
  /** metres of each team shelter along the wall; defaults to 8 */
  dugoutLength: number
  /** metres from halfway to a team shelter, and its seats: how many rows, metres between chairs */
  dugoutFrom: number
  /** an old track apron: the shelters stand this far from the touchline and the technical areas end on the asphalt */
  dugoutSetback: number
  dugoutSeats: { rows: number; pitch: number }
  look: Look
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
  /** home club crest shown on the video screens (asset URL) */
  logo?: string
  dressing?: Partial<Dressing>
}

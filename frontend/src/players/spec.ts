import type { KitColours } from '../stadium/types'

export type Team = 'home' | 'away'
export type Role = 'gk' | 'outfield'

export type PoseName =
  | 'stand'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'kickFollowThrough'
  | 'gkDive'
  | 'gkReady'
  | 'jumpHeader'
  | 'cross'
  | 'pass'
  | 'handsOnHead'
  | 'pray'
  | 'crouchHandsOnKnees'
  | 'celebrateArmsUp'
  | 'celebrateKneeSlide'
  | 'celebrateHug'
  | 'jumpOnTeammate'
  | 'lieFaceDown'
  | 'sitDejected'
  | 'pointing'

export interface PoseParams {
  phase?: number
  mirror?: boolean
  /** relative head yaw in radians (positive turns left, +X), clamped in poseRig */
  headYaw?: number
  /** relative head pitch in radians (positive looks down), clamped in poseRig */
  headPitch?: number
}

export interface PlayerSpec {
  id: string
  team: Team
  role: Role
  /** squad shirt number: 1 for keeper, 2..11 for outfield */
  number?: number
  x: number
  z: number
  rotY: number
  height: number
  skin: string
  hair: string
  pose: PoseName
  poseParams?: PoseParams
  lift?: number
}

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface Scenario {
  players: PlayerSpec[]
  ball: Vec3
}

export interface Kit extends KitColours {
  gloves: string
}

export type MatchKits = Record<Team, { outfield: Kit; gk: Kit }>

/** fallback home kit when a stadium spec omits dressing.homeKit */
export const DEFAULT_HOME_KIT: KitColours = {
  shirt: '#1f4fbf',
  shorts: '#f2f2f2',
  socks: '#1f4fbf',
}

/** minimum OKLab Euclidean distance required between any two of the four match shirts */
export const MIN_KIT_SEPARATION = 0.25

const AWAY_CANDIDATES: readonly KitColours[] = [
  { shirt: '#f2f3f5', shorts: '#1a2030', socks: '#f2f3f5' },
  { shirt: '#1a2030', shorts: '#1a2030', socks: '#1a2030' },
  { shirt: '#1c52c7', shorts: '#f2f3f5', socks: '#1c52c7' },
  { shirt: '#c82032', shorts: '#f2f3f5', socks: '#c82032' },
  { shirt: '#f0c419', shorts: '#181a1f', socks: '#f0c419' },
]

const GK_CANDIDATES: readonly Kit[] = [
  { shirt: '#eb641c', shorts: '#1b1d22', socks: '#eb641c', gloves: '#f2f3f5' },
  { shirt: '#d6288a', shorts: '#1b1d22', socks: '#d6288a', gloves: '#f2f3f5' },
  { shirt: '#1eb8dc', shorts: '#1b1d22', socks: '#1eb8dc', gloves: '#f2f3f5' },
  { shirt: '#6a32c9', shorts: '#1b1d22', socks: '#6a32c9', gloves: '#f2f3f5' },
  { shirt: '#9be024', shorts: '#1b1d22', socks: '#9be024', gloves: '#f2f3f5' },
  { shirt: '#1c2029', shorts: '#1c2029', socks: '#1c2029', gloves: '#f2f3f5' },
  { shirt: '#eceff4', shorts: '#1c2029', socks: '#eceff4', gloves: '#1c2029' },
  { shirt: '#f2c618', shorts: '#1b1d22', socks: '#f2c618', gloves: '#f2f3f5' },
]

function srgbToLinear(channel: number) {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function oklab(hex: string): [number, number, number] {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex
  const n = Number.parseInt(clean, 16)
  const r = srgbToLinear((n >> 16) & 255)
  const g = srgbToLinear((n >> 8) & 255)
  const b = srgbToLinear(n & 255)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

/** perceptual Euclidean distance between two sRGB hex colours in OKLab */
export function kitDistance(a: string, b: string): number {
  const [la, aa, ba] = oklab(a)
  const [lb, ab, bb] = oklab(b)
  return Math.hypot(la - lb, aa - ab, ba - bb)
}

/** high-contrast shirt number colour for any jersey hex */
export function numberColour(shirt: string): string {
  return oklab(shirt)[0] > 0.72 ? '#16181e' : '#f4f5f7'
}

/**
 * deterministically selects away and both goalkeeper kits from the home kit,
 * maximizing the weakest OKLab separation across all six shirt pairs
 */
export function matchKits(homeKit?: KitColours): MatchKits {
  const home = homeKit ?? DEFAULT_HOME_KIT
  let bestMin = -1
  let bestSum = -1
  let bestAway = AWAY_CANDIDATES[0]
  let bestHomeGk = GK_CANDIDATES[0]
  let bestAwayGk = GK_CANDIDATES[1]

  for (const away of AWAY_CANDIDATES) {
    const ha = kitDistance(home.shirt, away.shirt)
    for (let i = 0; i < GK_CANDIDATES.length; i++) {
      const hg = GK_CANDIDATES[i]
      const hhg = kitDistance(home.shirt, hg.shirt)
      const ahg = kitDistance(away.shirt, hg.shirt)
      for (let j = 0; j < GK_CANDIDATES.length; j++) {
        if (i === j) continue
        const ag = GK_CANDIDATES[j]
        const hag = kitDistance(home.shirt, ag.shirt)
        const aag = kitDistance(away.shirt, ag.shirt)
        const gg = kitDistance(hg.shirt, ag.shirt)
        const min = Math.min(ha, hhg, ahg, hag, aag, gg)
        const sum = ha + hhg + ahg + hag + aag + gg
        if (min > bestMin + 1e-9 || (Math.abs(min - bestMin) <= 1e-9 && sum > bestSum)) {
          bestMin = min
          bestSum = sum
          bestAway = away
          bestHomeGk = hg
          bestAwayGk = ag
        }
      }
    }
  }

  return {
    home: { outfield: { ...home, gloves: '#f2f3f5' }, gk: bestHomeGk },
    away: { outfield: { ...bestAway, gloves: '#f2f3f5' }, gk: bestAwayGk },
  }
}

export const SKINS = ['#e9bf9c', '#d9a47a', '#be8453', '#8f5a30', '#5e3c24']
export const HAIRS = ['#191411', '#36261a', '#5f4329', '#a88744', '#262426']

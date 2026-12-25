export interface CalloutAnchor {
  id: string
  x: number
  y: number
  /** half the badge width in px */
  halfW: number
}

/** badge size in px around its reference point, shared by every badge in one solve */
export interface CalloutBadge {
  top: number
  bottom: number
  /** crest circle around the reference point, the caption hangs below it */
  radius: number
  /** visible leader length once badges have to separate, 0 only slides overlapping badges the shorter way apart */
  leader: number
}

export interface SafeRect {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

export interface Callout {
  id: string
  anchorX: number
  anchorY: number
  badgeX: number
  badgeY: number
  hasLeader: boolean
  lineEndX: number
  lineEndY: number
}

const GAP = 8
const DEADZONE = 6
/** overlap in px at which the leader is fully pulled out */
const FULL_PULL = 24
const RADIAL_PASSES = 80
const SHORT_WAY_PASSES = 160
const MAX_PASSES = 400
const TOLERANCE = 0.05
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

const smoothstep = (t: number) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

/** Distance to push two badges apart along (dx, dy) until their boxes clear, 0 when they already do. */
function overlap(dx: number, dy: number, width: number, height: number) {
  const scale = Math.min(width / Math.abs(dx), height / Math.abs(dy))
  return scale > 1 ? (scale - 1) * Math.hypot(dx, dy) : 0
}

/** Distance from the badge centre to its caption's outer edge along unit (vx, vy). */
const captionExit = (vx: number, vy: number, halfW: number, bottom: number) =>
  Math.min(bottom / vy, halfW / Math.abs(vx))

/**
 * Lay out crests around their projected anchors. Every step is a continuous function of the anchors,
 * so badges glide back onto them while the map zooms in. The result keeps the input order.
 */
export function solveCallouts(anchors: CalloutAnchor[], badge: CalloutBadge, rect: SafeRect): Callout[] {
  const { top, bottom, radius, leader } = badge
  const height = top + bottom + GAP
  const radialPasses = leader > 0 ? RADIAL_PASSES : 0
  const wide = rect.maxX - rect.minX > rect.maxY - rect.minY
  const out = anchors.map(({ id, x, y }): Callout => (
    { id, anchorX: x, anchorY: y, badgeX: x, badgeY: y, hasLeader: false, lineEndX: x, lineEndY: y }
  ))
  // pairs are visited in id order, so the layout never depends on the input order
  const order = anchors.map((_, i) => i).sort((a, b) => (anchors[a].id < anchors[b].id ? -1 : 1))

  // pull crowded crests out, away from their neighbours
  if (leader > 0) {
    for (const [rank, i] of order.entries()) {
      const a = anchors[i]
      let px = 0
      let py = 0
      for (const [otherRank, j] of order.entries()) {
        if (i === j) continue
        const b = anchors[j]
        let dx = a.x - b.x
        let dy = a.y - b.y
        const d = Math.hypot(dx, dy)
        if (d < 1e-6) {
          const angle = Math.min(rank, otherRank) * GOLDEN_ANGLE
          const side = rank < otherRank ? -1 : 1
          dx = Math.cos(angle) * side * 1e-6
          dy = Math.sin(angle) * side * 1e-6
        }
        const weight = smoothstep(overlap(dx, dy, a.halfW + b.halfW + GAP, height) / FULL_PULL)
        const length = Math.hypot(dx, dy)
        px += (dx / length) * weight
        py += (dy / length) * weight
      }
      const pull = Math.hypot(px, py)
      if (pull === 0) continue
      // a crest pushed upwards has to clear its own caption before the leader shows
      const vx = -px / pull
      const vy = -py / pull
      const edge = vy > 0
        ? radius + (captionExit(vx, vy, a.halfW, bottom) - radius) * smoothstep(vy * 2)
        : radius
      const reach = (edge + leader) / Math.max(1, pull)
      out[i].badgeX += px * reach
      out[i].badgeY += py * reach
    }
  }

  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let worst = 0
    for (let m = 0; m < order.length; m++) {
      const i = order[m]
      for (let n = m + 1; n < order.length; n++) {
        const j = order[n]
        let dx = out[j].badgeX - out[i].badgeX
        let dy = out[j].badgeY - out[i].badgeY
        if (Math.hypot(dx, dy) < 1e-6) {
          dx = Math.cos(m * GOLDEN_ANGLE) * 1e-6
          dy = Math.sin(m * GOLDEN_ANGLE) * 1e-6
        }
        const width = anchors[i].halfW + anchors[j].halfW + GAP
        const push = overlap(dx, dy, width, height)
        if (push === 0) continue
        worst = Math.max(worst, push)
        // wedged against the safe rect: slide the shorter way out, then along the roomier side
        if (pass >= radialPasses) {
          const shiftX = (width - Math.abs(dx)) / 2
          const shiftY = (height - Math.abs(dy)) / 2
          if (pass < SHORT_WAY_PASSES ? shiftX < shiftY : wide) {
            out[i].badgeX -= (Math.sign(dx) || 1) * shiftX
            out[j].badgeX += (Math.sign(dx) || 1) * shiftX
          } else {
            out[i].badgeY -= (Math.sign(dy) || 1) * shiftY
            out[j].badgeY += (Math.sign(dy) || 1) * shiftY
          }
          continue
        }
        const half = push / 2 / Math.hypot(dx, dy)
        out[i].badgeX -= dx * half
        out[i].badgeY -= dy * half
        out[j].badgeX += dx * half
        out[j].badgeY += dy * half
      }
    }
    // an anchor that leaves the safe rect takes its badge along instead of pinning it to the edge
    for (const [i, { x, y, halfW }] of anchors.entries()) {
      const c = out[i]
      const badgeX = Math.max(Math.min(rect.minX, x) + halfW, Math.min(Math.max(rect.maxX, x) - halfW, c.badgeX))
      const badgeY = Math.max(Math.min(rect.minY, y) + top, Math.min(Math.max(rect.maxY, y) - bottom, c.badgeY))
      // clamping can create a new overlap, so it needs another pass
      worst = Math.max(worst, Math.abs(badgeX - c.badgeX), Math.abs(badgeY - c.badgeY))
      c.badgeX = badgeX
      c.badgeY = badgeY
    }
    if (worst < TOLERANCE) break
  }

  for (const [i, c] of out.entries()) {
    const dx = c.anchorX - c.badgeX
    const dy = c.anchorY - c.badgeY
    const offset = Math.hypot(dx, dy)
    c.hasLeader = offset > DEADZONE
    if (!c.hasLeader) continue
    const vx = dx / offset
    const vy = dy / offset
    // stop at the caption when the line comes in through it, at the crest circle otherwise
    const exit = vy > 0 ? captionExit(vx, vy, anchors[i].halfW, bottom) : 0
    const edge = Math.min(offset, exit * vy > radius ? exit : radius)
    c.lineEndX = c.badgeX + vx * edge
    c.lineEndY = c.badgeY + vy * edge
  }
  return out
}

import { PITCH } from '../stadium/geometry'
import { HAIRS, SKINS, type PlayerSpec, type PoseName, type Role, type Scenario, type Team } from './spec'

export type ScenarioId = 'penalty' | 'kickoff' | 'cross' | 'buildup' | 'celebration'

const IDS: ScenarioId[] = ['penalty', 'kickoff', 'cross', 'buildup', 'celebration']

export const pickScenario = (rand: () => number): ScenarioId => IDS[Math.floor(rand() * IDS.length)]

const HL = PITCH.length / 2
const HW = PITCH.width / 2
const TAU = Math.PI * 2
const BOX = { depth: 16.5, half: 20.16 }
const SPOT = 11
const BALL_R = 0.11
const CENTRE = { x: 0, z: 0 }

interface Pt {
  x: number
  z: number
}

const faceDir = (dx: number, dz: number) => Math.atan2(dx, dz)
const faceTo = (a: Pt, b: Pt) => faceDir(b.x - a.x, b.z - a.z)
const local = (d: number, u: number, v: number): Pt => ({ x: d * u, z: d * v })
const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v))

/** signed angle wrap to (-pi, pi] */
function wrapAngle(a: number) {
  let d = (a + Math.PI) % TAU
  if (d < 0) d += TAU
  return d - Math.PI
}

type Shape = [number, number][]

const DEF: Shape = [[-33, -24], [-34, -8], [-34, 8], [-33, 24]]
const MID4: Shape = [[-17, -26], [-18, -9], [-18, 9], [-17, 26]]
const MID3: Shape = [[-19, -16], [-20, 0], [-19, 16]]
const FWD2: Shape = [[-11, -7], [-11, 7]]
const FWD3: Shape = [[-11, -22], [-10.5, 0], [-11, 22]]

function makeCtx(rand: () => number) {
  const players: PlayerSpec[] = []
  const nextOutfield: Record<Team, number> = { home: 2, away: 2 }
  const r = (a: number, b: number) => a + (b - a) * rand()
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]
  const sign = () => (rand() < 0.5 ? 1 : -1)
  const team = () => (rand() < 0.5 ? (['home', 'away'] as const) : (['away', 'home'] as const))

  const add = (
    t: Team,
    role: Role,
    x: number,
    z: number,
    rotY: number,
    pose: PoseName,
    o: { lift?: number; mirror?: boolean } = {},
  ) => {
    const number = role === 'gk' ? 1 : nextOutfield[t]++
    const player: PlayerSpec = {
      id: `${t}${players.filter((p) => p.team === t).length + 1}`,
      team: t,
      role,
      number,
      x,
      z,
      rotY,
      height: r(1.75, 2),
      skin: pick(SKINS),
      hair: pick(HAIRS),
      pose,
      poseParams: { phase: r(0, TAU), mirror: o.mirror ?? rand() < 0.5 },
      lift: o.lift,
    }
    players.push(player)
    return player
  }

  const free = (cx: number, cz: number, rx: number, rz: number, ok: (x: number, z: number) => boolean = () => true, minD = 1.4): Pt => {
    let best: Pt | undefined
    let bestD = -1
    for (let i = 0; i < 80; i++) {
      const x = clamp(cx + r(-rx, rx), HL - 0.5)
      const z = clamp(cz + r(-rz, rz), HW - 0.5)
      if (!ok(x, z)) continue
      const d = Math.min(...players.map((p) => Math.hypot(p.x - x, p.z - z)), Infinity)
      if (d >= minD) return { x, z }
      if (d > bestD) {
        bestD = d
        best = { x, z }
      }
    }
    if (!best) throw new Error('no valid player position')
    return best
  }

  const crowd = (
    t: Team,
    n: number,
    c: Pt,
    rx: number,
    rz: number,
    poses: readonly PoseName[],
    look: (p: Pt) => number,
    ok?: (x: number, z: number) => boolean,
  ) => {
    for (let i = 0; i < n; i++) {
      const p = free(c.x, c.z, rx, rz, ok)
      add(t, 'outfield', p.x, p.z, look(p) + r(-0.3, 0.3), pick(poses))
    }
  }

  const shape = (t: Team, d: number, s: Shape, poses: readonly PoseName[], look: number) => {
    for (const [u, v] of s) {
      const p = local(d, u + r(-1.2, 1.2), v + r(-1.5, 1.5))
      add(t, 'outfield', p.x, p.z, look + r(-0.25, 0.25), pick(poses))
    }
  }

  return { players, r, pick, sign, team, add, free, crowd, shape, rand }
}

type Ctx = ReturnType<typeof makeCtx>

const nearBall = (b: Pt) => (p: Pt) => faceTo(p, b)

/** turns each upright player's head smoothly toward the action focus (ball or celebration focal point) */
function aimHeads(players: PlayerSpec[], focus: Pt & { y: number }) {
  const skip = new Set<PoseName>(['lieFaceDown', 'sitDejected', 'celebrateHug', 'celebrateKneeSlide'])
  for (const p of players) {
    if (skip.has(p.pose)) continue
    const dx = focus.x - p.x
    const dz = focus.z - p.z
    const dist = Math.hypot(dx, dz)
    if (dist < 0.6) continue
    const relYaw = wrapAngle(faceDir(dx, dz) - p.rotY)
    // only glance toward targets within a natural forward/sideways field of view
    const headYaw = Math.abs(relYaw) < 1.35 ? clamp(relYaw * 0.72, 0.58) : 0
    const eyeY = (p.lift ?? 0) + p.height * 0.91
    const rawPitch = -Math.atan2(focus.y - eyeY, Math.max(dist, 1.5))
    const headPitch = clamp(rawPitch * 0.55, 0.28)
    p.poseParams = { ...p.poseParams, headYaw, headPitch }
  }
}

function penalty(c: Ctx): Pt & { y: number } {
  const { r, sign, team, add, crowd } = c
  const [att, def] = team()
  const g = sign()
  const dive = sign()
  const aim = sign() * r(1.4, 3.3)
  const spot = { x: g * (HL - SPOT), z: 0 }
  const t = r(0.49, 0.76)
  const ball = {
    x: spot.x + g * SPOT * t,
    y: BALL_R + (r(0.4, 1.9) - BALL_R) * t,
    z: aim * t,
  }
  const toGoal = faceDir(g, 0)
  const shotAngle = faceTo(spot, ball)
  const plant = r(0.23, 0.32)
  add(att, 'outfield', spot.x - g * r(0.1, 0.25), g * plant, shotAngle, 'kickFollowThrough', { mirror: false })
  add(def, 'gk', g * (HL - r(0.45, 0.85)), dive * r(0.78, 1.35), faceDir(-g, 0), 'gkDive', { lift: r(0.29, 0.58), mirror: dive !== g })
  add(att, 'gk', -g * (HL - r(2, 5)), r(-4, 4), toGoal, 'stand')
  const out = (x: number, z: number) =>
    (Math.abs(x) < HL - BOX.depth - 0.4 || Math.abs(z) > BOX.half + 0.5) && Math.hypot(x - spot.x, z) > 9.6
  const c0 = { x: g * 32, z: 0 }
  crowd(att, 9, c0, 6, 20, ['run', 'run', 'walk', 'stand', 'crouchHandsOnKnees', 'pointing'], nearBall(ball), out)
  crowd(def, 10, c0, 6, 20, ['run', 'walk', 'stand', 'stand', 'handsOnHead', 'crouchHandsOnKnees'], nearBall(ball), out)
  aimHeads(c.players, ball)
  return ball
}

function kickoff(c: Ctx): Pt & { y: number } {
  const { r, pick, sign, team, add, shape } = c
  const [a, b] = team()
  const d = sign()
  const idle: PoseName[] = ['stand', 'stand', 'stand', 'stand', 'walk', 'pointing']
  add(a, 'gk', -d * (HL - r(1, 2.5)), r(-1.5, 1.5), faceDir(d, 0), 'gkReady')
  shape(a, d, [...DEF, ...MID4], idle, faceDir(d, 0))
  const kicker = { x: -d * 0.39, z: d * 0.15 }
  const mate = { x: -d * 0.7, z: -d * 1.35 }
  add(a, 'outfield', kicker.x, kicker.z, faceTo(kicker, CENTRE), 'stand', { mirror: false })
  add(a, 'outfield', mate.x, mate.z, faceTo(mate, CENTRE), 'stand')
  add(b, 'gk', d * (HL - r(1, 2.5)), r(-1.5, 1.5), faceDir(-d, 0), 'gkReady')
  shape(b, -d, [...DEF, ...pick([[...MID4, ...FWD2], [...MID3, ...FWD3]])], idle, faceDir(-d, 0))
  const ball = { ...CENTRE, y: BALL_R }
  aimHeads(c.players, ball)
  return ball
}

function cross(c: Ctx): Pt & { y: number } {
  const { r, pick, sign, team, add, free, crowd } = c
  const [att, def] = team()
  const g = sign()
  const w = sign()
  const winger = { x: g * (HL - r(2, 4.5)), z: w * r(24, 29) }
  const target = { x: g * r(44, 47.8), z: w * r(0, 3.2) }
  const heading = faceTo(target, winger)
  const header = {
    x: target.x - 0.34 * Math.sin(heading),
    z: target.z - 0.34 * Math.cos(heading),
  }
  const ball = { ...target, y: 0 }
  const look = nearBall(ball)
  add(att, 'outfield', winger.x, winger.z, faceTo(winger, target), 'cross', { mirror: false })
  const winsHeader = pick([att, def])
  const lift = r(0.49, 0.67)
  const touch = add(winsHeader, 'outfield', header.x, header.z, heading, 'jumpHeader', { lift })
  ball.y = lift + touch.height * 0.90
  const support: PoseName[] = ['run', 'run', 'stand', 'pointing']
  const recover: PoseName[] = ['run', 'walk', 'stand']
  const box = { x: g * 43, z: 0 }
  const marker = free(header.x - g * 0.7, header.z - w * 0.5, 1.7, 2.2, undefined, 1.15)
  add(winsHeader === att ? def : att, 'outfield', marker.x, marker.z, look(marker), 'run')
  add(def, 'gk', g * (HL - r(1, 2)), w * r(0.5, 1.6), look({ x: g * HL, z: 0 }), 'gkReady')
  add(att, 'gk', -g * (HL - r(2, 5)), r(-4, 4), faceDir(g, 0), 'stand')
  crowd(att, 4, box, 6, 13, support, look)
  crowd(att, 2, { x: g * 32, z: 0 }, 4, 16, recover, look)
  crowd(att, 2, { x: g * 16, z: 0 }, 9, 23, recover, look)
  crowd(def, 5, box, 6, 14, support, look)
  crowd(def, 2, { x: g * 32, z: 0 }, 5, 16, recover, look)
  crowd(def, 2, { x: g * 24, z: 0 }, 6, 23, recover, look)
  aimHeads(c.players, ball)
  return ball
}

function buildup(c: Ctx): Pt & { y: number } {
  const { r, pick, sign, team, add, free } = c
  const [a, b] = team()
  const d = sign()
  const gkPass = c.rand() < 0.5
  const back: Shape = [[-31, -27], [-33, -10], [-33, 10], [-31, 27]]
  const mids: Shape = [[-15, -28], [-16, -10], [-16, 10], [-15, 28]]
  const fwd: Shape = [[-2, -15], [-2, 15]]
  const roster: Shape = [...back, ...mids, ...fwd]
  const cb = pick([1, 2])
  const passIdx = gkPass ? -1 : cb
  const recvIdx = gkPass ? cb : pick([3 - cb, cb === 1 ? 0 : 3])
  const gkPos = local(d, -48, r(-3, 3))
  const spots = roster.map(([u, v], i) => (i === passIdx || i === recvIdx ? local(d, u, v) : local(d, u + r(-1.2, 1.2), v + r(-1.5, 1.5))))
  const passer = gkPass ? gkPos : spots[passIdx]
  const recv = spots[recvIdx]
  const t = r(0.72, 0.85)
  const ball = { x: passer.x + (recv.x - passer.x) * t, y: BALL_R, z: passer.z + (recv.z - passer.z) * t }
  add(a, 'gk', gkPos.x, gkPos.z, gkPass ? faceTo(gkPos, recv) : faceDir(d, 0), gkPass ? 'pass' : 'stand', { mirror: false })
  spots.forEach((p, i) => {
    if (i === passIdx) add(a, 'outfield', p.x, p.z, faceTo(p, recv), 'pass', { mirror: false })
    else if (i === recvIdx) add(a, 'outfield', p.x, p.z, faceTo(p, ball), pick(['stand', 'walk']))
    else add(a, 'outfield', p.x, p.z, faceDir(d, 0) + r(-0.4, 0.4), pick(['stand', 'walk', 'walk', 'pointing']))
  })
  const bv = clamp((ball.z * d) * 0.6, 14)
  const block: Shape = [
    [-27, bv - 5], [-27, bv + 5],
    [-20, bv - 18], [-20, bv - 6], [-20, bv + 6], [-20, bv + 18],
    [-12, bv - 18], [-12, bv - 6], [-12, bv + 6], [-12, bv + 18],
  ]
  add(b, 'gk', d * (HL - r(1, 2.5)), r(-1.5, 1.5), faceDir(-d, 0), 'gkReady')
  for (const [u, v] of block) {
    const p = free(d * (u + r(-1, 1)), d * clamp(v + r(-1.2, 1.2), 30), 0.2, 0.2, undefined, 1.2)
    add(b, 'outfield', p.x, p.z, faceTo(p, ball) + r(-0.3, 0.3), pick(['run', 'run', 'sprint', 'stand']))
  }
  aimHeads(c.players, ball)
  return ball
}

function celebration(c: Ctx, seat: Pt): Pt & { y: number } {
  const { r, pick, team, add, free, crowd } = c
  const [win, lose] = team()
  const corners = [1, -1].flatMap((sx) => [1, -1].map((sz) => ({ sx, sz, x: sx * HL, z: sz * HW })))
  const { sx, sz } = corners.reduce((best, k) => (Math.hypot(k.x - seat.x, k.z - seat.z) < Math.hypot(best.x - seat.x, best.z - seat.z) ? k : best))
  const centre = { x: sx * (HL - 5), z: sz * (HW - 6) }
  const toSeat = (p: Pt) => faceTo(p, seat)
  add(win, 'outfield', centre.x, centre.z, toSeat(centre) + r(-0.18, 0.18), 'celebrateKneeSlide', { mirror: false })
  const follow = free(centre.x - sx * 2.8, centre.z - sz * 2.5, 1.2, 1.2, undefined, 2)
  add(win, 'outfield', follow.x, follow.z, faceTo(follow, centre), 'run')
  const h = free(centre.x - sx, centre.z - sz, 3, 3, undefined, 1.6)
  const phi = r(0, TAU)
  const pa = { x: h.x + 0.36 * Math.cos(phi), z: h.z + 0.36 * Math.sin(phi) }
  const pb = { x: h.x - 0.36 * Math.cos(phi), z: h.z - 0.36 * Math.sin(phi) }
  add(win, 'outfield', pa.x, pa.z, faceTo(pa, pb) - 0.24, 'celebrateHug', { mirror: false })
  add(win, 'outfield', pb.x, pb.z, faceTo(pb, pa) - 0.24, 'celebrateHug', { mirror: true })
  const rc = free(centre.x, centre.z, 3.5, 3.5, undefined, 2.2)
  const f = toSeat(rc)
  add(win, 'outfield', rc.x, rc.z, f, 'celebrateArmsUp')
  const jump = free(rc.x - 0.95 * Math.sin(f), rc.z - 0.95 * Math.cos(f), 0.24, 0.24, undefined, 0.85)
  add(win, 'outfield', jump.x, jump.z, faceTo(jump, rc), 'jumpOnTeammate', { lift: 0.27, mirror: false })
  crowd(win, 4, { x: centre.x - sx, z: centre.z - sz }, 5, 4.5, ['celebrateArmsUp', 'celebrateArmsUp', 'run'], nearBall(centre))
  add(win, 'gk', -sx * (HL - r(3, 6)), r(-6, 6), faceDir(sx, 0), 'celebrateArmsUp')
  const ball = { x: sx * (HL + r(0.4, 1.3)), y: BALL_R, z: r(-2.8, 2.8) }
  const sad: PoseName[] = ['lieFaceDown', 'sitDejected', 'handsOnHead', 'crouchHandsOnKnees']
  const gp = { x: sx * (HL - r(1, 3)), z: r(-2, 2) }
  add(lose, 'gk', gp.x, gp.z, faceDir(-sx, 0), pick(['lieFaceDown', 'sitDejected', 'handsOnHead']))
  for (let i = 0; i < 10; i++) {
    const p = free(sx * 36, 0, 14, 24, undefined, 2)
    const pose = pick(sad)
    const rot = pose === 'handsOnHead' || pose === 'crouchHandsOnKnees' ? faceTo(p, ball) + r(-0.5, 0.5) : r(0, TAU)
    add(lose, 'outfield', p.x, p.z, rot, pose)
  }
  aimHeads(c.players.filter((p) => p.team === win), { ...centre, y: 1.4 })
  aimHeads(c.players.filter((p) => p.team === lose), ball)
  return ball
}

export function buildScenario(id: ScenarioId, seat: { x: number; y: number; z: number }, rand: () => number): Scenario {
  const c = makeCtx(rand)
  const ball = { penalty: () => penalty(c), kickoff: () => kickoff(c), cross: () => cross(c), buildup: () => buildup(c), celebration: () => celebration(c, seat) }[id]()
  return { players: c.players, ball }
}

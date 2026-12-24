import { Object3D } from 'three'
import type { PoseName, PoseParams } from './spec'

export type V3 = [number, number, number]

/** s: forward swing, a: outward spread, b: elbow bend, t: twist that turns the bend toward the body */
export interface Arm {
  s: number
  a: number
  b: number
  t: number
}

/** s: forward swing, a: outward spread, b: knee bend (backward), f: foot pitch (toes down) */
export interface Leg {
  s: number
  a: number
  b: number
  f: number
}

/** index 0 = left (+X), 1 = right. tilt/torso/head are x (lean forward, look down), y (turn left), z (roll) */
export interface Pose {
  tilt: V3
  torso: V3
  head: V3
  arm: [Arm, Arm]
  leg: [Leg, Leg]
}

export const RIG = {
  hipX: 0.1,
  thigh: 0.44,
  shin: 0.42,
  torso: 0.52,
  shoulderX: 0.21,
  shoulderY: 0.42,
  upperArm: 0.3,
  foreArm: 0.3,
  headOffset: 0.24,
}

export const NOMINAL_HEIGHT = 1.95

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const A = (s = 0.05, a = 0.1, b = 0.22, t = 0.12): Arm => ({ s, a, b, t })
/** flat sole on ground when tiltX is accounted for: foot world pitch = tiltX - s + b + f = 0 */
const L = (s = 0, a = 0.05, b = 0.04, f = s - b): Leg => ({ s, a, b, f })
const flat = (s: number, a: number, b: number, tiltX = 0): Leg => ({ s, a, b, f: s - b - tiltX })
const P = (tilt: V3, torso: V3, head: V3, arm: [Arm, Arm], leg: [Leg, Leg]): Pose => ({ tilt, torso, head, arm, leg })
const both = <T,>(v: T): [T, T] => [v, v]

interface GaitSpec {
  stride: number
  stanceKnee: number
  swingKnee: number
  toeOff: number
  armSwing: number
  armBend: number
  armSpread: number
  tiltX: number
  torsoLean: number
  hipTwist: number
  torsoTwist: number
}

/**
 * biomechanically grounded gait cycle:
 * - stance leg (cos(p) >= 0) carries weight with modest shock-absorbing knee bend and flat planted sole,
 *   rolling onto the toe (plantarflexion) as the hip drives past mid-stance
 * - swing leg (cos(p) < 0) folds the knee cleanly in recovery, then extends for heel-strike
 * - arms swing opposite the legs with natural diagonal inward rotation and elbow flexion
 */
function gait(ph: number, g: GaitSpec): Pose {
  const leg = (p: number): Leg => {
    const s = g.stride * Math.sin(p)
    const stance = Math.max(0, Math.cos(p))
    const swing = Math.max(0, -Math.cos(p))
    // stance shock absorption + deep swing-phase heel recovery
    const b = g.stanceKnee * (0.45 + 0.55 * stance) + g.swingKnee * Math.sin(Math.min(1, swing) * Math.PI * 0.85)
    // planted sole stays flat during forward/mid-stance; heel lifts smoothly on back push-off
    const pushOff = Math.max(0, -Math.sin(p)) * (0.55 + 0.45 * stance)
    const heelStrike = Math.max(0, Math.sin(p)) * stance
    const f = (s - b - g.tiltX) + g.toeOff * pushOff - 0.14 * heelStrike
    return { s, a: 0.035, b, f }
  }
  const arm = (p: number): Arm => {
    const sw = -g.armSwing * Math.sin(p)
    // elbow bends more on forward upswing, opens slightly on backswing
    const b = g.armBend + 0.24 * Math.max(0, sw / Math.max(g.armSwing, 0.1)) - 0.14 * Math.max(0, -sw / Math.max(g.armSwing, 0.1))
    // natural diagonal swing across the body rather than stiff parallel rails
    const t = 0.22 + 0.14 * Math.max(0, sw / Math.max(g.armSwing, 0.1))
    return A(sw, g.armSpread, b, t)
  }
  const sinP = Math.sin(ph)
  const tilt: V3 = [g.tiltX, -g.hipTwist * sinP, 0.025 * Math.cos(ph)]
  const torso: V3 = [g.torsoLean, g.torsoTwist * sinP, -0.025 * Math.cos(ph)]
  const head: V3 = [-(g.tiltX + g.torsoLean) * 0.82, -g.torsoTwist * 0.35 * sinP, 0]
  return P(tilt, torso, head, [arm(ph), arm(ph + Math.PI)], [leg(ph), leg(ph + Math.PI)])
}

const POSES: Record<PoseName, (p: PoseParams) => Pose> = {
  // calm natural stance: weight slightly over left support leg, both soles flat and level on turf
  stand: ({ phase = 0 }) => {
    const sway = Math.sin(phase)
    return P(
      [0.02, 0.05 * sway, 0.022],
      [0.04, 0.08 * sway, -0.026],
      [-0.04, 0.10 * sway, 0],
      [A(0.04, 0.085, 0.20, 0.14), A(0.09, 0.095, 0.28, 0.18)],
      [flat(-0.06, 0.055, 0.08, 0.02), flat(0.10, 0.075, 0.14, 0.02)],
    )
  },

  walk: ({ phase = 0 }) =>
    gait(phase, {
      stride: 0.34, stanceKnee: 0.12, swingKnee: 0.44, toeOff: 0.34,
      armSwing: 0.28, armBend: 0.28, armSpread: 0.085,
      tiltX: 0.03, torsoLean: 0.03, hipTwist: 0.05, torsoTwist: 0.11,
    }),

  run: ({ phase = 0 }) =>
    gait(phase, {
      stride: 0.68, stanceKnee: 0.24, swingKnee: 0.96, toeOff: 0.52,
      armSwing: 0.62, armBend: 1.08, armSpread: 0.11,
      tiltX: 0.09, torsoLean: 0.12, hipTwist: 0.08, torsoTwist: 0.18,
    }),

  sprint: ({ phase = 0 }) =>
    gait(phase, {
      stride: 0.88, stanceKnee: 0.28, swingKnee: 1.24, toeOff: 0.64,
      armSwing: 0.84, armBend: 1.24, armSpread: 0.13,
      tiltX: 0.15, torsoLean: 0.20, hipTwist: 0.11, torsoTwist: 0.24,
    }),

  // planted left support leg flat on grass, right leg driving through follow-through, counter-rotated torso & balance arm
  kickFollowThrough: () =>
    P(
      [-0.06, -0.14, 0.10],
      [-0.06, 0.32, -0.06],
      [0.14, -0.14, -0.04],
      [A(0.46, 0.64, 0.48, 0.22), A(-0.34, 0.42, 0.56, 0.18)],
      [flat(-0.14, 0.06, 0.28, -0.06), L(1.06, 0.04, 0.34, 0.52)],
    ),

  // full-stretch horizontal goalkeeper dive with head turned up toward the outstretched gloves/ball
  gkDive: () =>
    P(
      [0.06, 0.08, -1.16],
      [-0.06, -0.08, -0.06],
      [-0.64, 0.06, 0.10],
      [A(2.45, 0.18, 0.14, -0.15), A(2.32, 0.22, 0.20, -0.15)],
      [L(-0.14, 0.10, 0.22, 0.42), L(0.18, 0.08, 0.56, 0.36)],
    ),

  // athletic goalkeeper set position: shoulder-width flat feet, balanced knees, hands ready in front of chest/hips
  gkReady: () =>
    P(
      [0.04, 0, 0],
      [0.34, 0, 0],
      [-0.34, 0, 0],
      [A(0.44, 0.24, 0.96, -0.22), A(0.44, 0.24, 0.96, -0.22)],
      [flat(0.42, 0.14, 0.78, 0.04), flat(0.42, 0.14, 0.78, 0.04)],
    ),

  // airborne leaping header with tucked legs and wide balance arms
  jumpHeader: () =>
    P(
      [0.01, 0, 0.04],
      [0.04, 0.08, -0.04],
      [0.02, -0.06, 0],
      [A(0.44, 0.86, 0.74, 0.18), A(0.18, 0.96, 0.78, 0.18)],
      [L(0.46, 0.07, 0.96, 0.34), L(0.16, 0.07, 0.74, 0.42)],
    ),

  // whipping cross: planted left foot flat, torso leaning away, right leg sweeping across
  cross: () =>
    P(
      [-0.05, 0.10, 0.15],
      [-0.06, -0.28, -0.06],
      [0.18, 0.16, -0.08],
      [A(0.32, 0.74, 0.46, 0.18), A(-0.32, 0.42, 0.54, 0.18)],
      [flat(-0.12, 0.06, 0.26, -0.05), L(0.82, 0.02, 0.36, 0.48)],
    ),

  // side-foot pass: grounded left foot flat, controlled right swing
  pass: () =>
    P(
      [0.02, -0.06, 0.04],
      [0.10, 0.14, -0.04],
      [0.14, -0.06, 0],
      [A(0.24, 0.28, 0.38, 0.18), A(-0.16, 0.30, 0.38, 0.18)],
      [flat(-0.08, 0.06, 0.18, 0.02), L(0.44, 0.06, 0.24, 0.16)],
    ),

  // hands on top/back of head in disbelief: grounded flat feet, elbows flared wide out, face fully clear
  handsOnHead: () =>
    P(
      [0.02, 0, 0],
      [0.06, 0, 0],
      [0.10, 0, 0],
      both(A(0.28, 2.02, 2.02, 1.38)),
      [flat(-0.04, 0.065, 0.09, 0.02), flat(0.08, 0.075, 0.14, 0.02)],
    ),

  // grounded kneeling reflection: knees & shins tucked cleanly without clipping, hands clasped at chest
  pray: () =>
    P(
      [0.04, 0, 0],
      [0.06, 0, 0],
      [-0.22, 0, 0],
      both(A(0.56, 0.10, 1.44, -0.58)),
      both(L(0.06, 0.08, 1.50, 0.85)),
    ),

  // winded footballer leaning weight onto knees: flat grounded feet, torso hinged forward, almost-straight arms with palms on knees
  crouchHandsOnKnees: () =>
    P(
      [0.04, 0, 0],
      [0.88, 0, 0],
      [-0.56, 0, 0],
      both(A(0.58, -0.02, 0.08, 0.14)),
      [flat(0.56, 0.12, 0.92, 0.04), flat(0.56, 0.12, 0.92, 0.04)],
    ),

  // joyful arms raised in natural V (clear of head/ears), grounded athletic stride
  celebrateArmsUp: ({ phase = 0 }) => {
    const sw = Math.sin(phase)
    return P(
      [0.02, 0, 0],
      [-0.08, 0.18 * sw, 0],
      [-0.22, 0.10 * sw, 0],
      [A(2.28 + 0.14 * sw, 0.56, 0.26, -0.15), A(2.18 - 0.14 * sw, 0.64, 0.34, -0.15)],
      [flat(0.10, 0.08, 0.18, 0.02), flat(-0.10, 0.08, 0.18, 0.02)],
    )
  },

  // iconic knee slide: knees folded back so shins sit on turf, chest proud, arms thrown wide
  celebrateKneeSlide: () =>
    P(
      [0.04, 0, 0],
      [-0.18, 0, 0],
      [-0.20, 0, 0],
      [A(0.34, 0.96, 0.62, 0.12), A(0.42, 0.88, 0.66, 0.12)],
      [L(0.08, 0.11, 1.54, 0.58), L(0.04, 0.11, 1.50, 0.54)],
    ),

  // teammate hug: grounded feet, gentle forward lean, arms wrapping forward without clipping torso
  celebrateHug: () =>
    P(
      [0.02, 0, 0],
      [0.14, 0, 0.06],
      [0.02, -0.12, 0],
      [A(1.06, 0.36, 0.86, -0.68), A(1.14, 0.42, 0.82, -0.64)],
      [flat(0.06, 0.075, 0.14, 0.02), flat(-0.06, 0.075, 0.14, 0.02)],
    ),

  // joyful hop onto teammate's back: airborne with arms forward and bent knees
  jumpOnTeammate: () =>
    P(
      [0.14, 0, 0],
      [0.08, 0, 0],
      [-0.16, 0, 0],
      [A(1.12, 0.36, 0.44, -0.20), A(0.98, 0.42, 0.52, -0.20)],
      [L(0.72, 0.22, 1.14, 0.28), L(0.28, 0.18, 0.96, 0.34)],
    ),

  // dejected player lying flat face down on grass (chest, hips, legs and bent arms all flush on turf)
  lieFaceDown: () =>
    P(
      [Math.PI / 2, 0, 0],
      [-0.04, 0, 0],
      [-0.12, 0.92, 0],
      [A(0.06, 1.48, 1.15, 1.48), A(0.08, 1.38, 1.05, 1.42)],
      [L(-0.02, 0.09, 0.08, 0.72), L(0.02, 0.08, 0.14, 0.68)],
    ),

  // dejected player actually sitting on the grass (pelvis and heels share ground level, knees raised, arms draped over knees)
  sitDejected: () =>
    P(
      [-0.18, 0, 0],
      [0.58, 0, 0],
      [0.36, 0, 0],
      [A(0.84, 0.14, 0.66, -0.22), A(0.88, 0.16, 0.70, -0.22)],
      [L(1.92, 0.15, 0.96, -0.22), L(1.86, 0.14, 0.86, -0.18)],
    ),

  // organising defence / calling for a pass: grounded flat feet, one arm pointing cleanly ahead
  pointing: () =>
    P(
      [0.02, 0, 0.02],
      [0.05, -0.16, -0.02],
      [-0.02, -0.14, 0],
      [A(0.08, 0.10, 0.26, 0.16), A(1.34, 0.16, 0.10, 0.12)],
      [flat(-0.06, 0.06, 0.08, 0.02), flat(0.10, 0.075, 0.14, 0.02)],
    ),
}

export const POSE_NAMES = Object.keys(POSES) as PoseName[]

const mirrorV = ([x, y, z]: V3): V3 => [x, -y, -z]

function mirror(p: Pose): Pose {
  return {
    tilt: mirrorV(p.tilt),
    torso: mirrorV(p.torso),
    head: mirrorV(p.head),
    arm: [p.arm[1], p.arm[0]],
    leg: [p.leg[1], p.leg[0]],
  }
}

const mk = (parent: Object3D | null, x: number, y: number, z: number) => {
  const o = new Object3D()
  o.position.set(x, y, z)
  parent?.add(o)
  return o
}

export const rig = (() => {
  const root = mk(null, 0, 0, 0)
  const torso = mk(root, 0, 0, 0)
  const head = mk(torso, 0, RIG.torso + RIG.headOffset, 0)
  const arms = [1, -1].map((sx) => {
    const sh = mk(torso, sx * RIG.shoulderX, RIG.shoulderY, 0)
    const el = mk(sh, 0, -RIG.upperArm, 0)
    const hand = mk(el, 0, -RIG.foreArm - 0.05, 0)
    return { sx, sh, el, hand }
  })
  const legs = [1, -1].map((sx) => {
    const hip = mk(root, sx * RIG.hipX, 0, 0)
    const knee = mk(hip, 0, -RIG.thigh, 0)
    const ankle = mk(knee, 0, -RIG.shin, 0)
    return { sx, hip, knee, ankle }
  })
  return { root, torso, head, arms, legs }
})()

/** turns the reference rig's joints to a pose */
export function poseRig(p: Pose) {
  rig.root.rotation.set(p.tilt[0], p.tilt[1], p.tilt[2], 'YXZ')
  rig.torso.rotation.set(p.torso[0], p.torso[1], p.torso[2], 'YXZ')
  rig.head.rotation.set(p.head[0], p.head[1], p.head[2], 'YXZ')
  rig.arms.forEach(({ sx, sh, el }, i) => {
    sh.rotation.set(-p.arm[i].s, sx * p.arm[i].t, sx * p.arm[i].a, 'XZY')
    el.rotation.set(-p.arm[i].b, 0, 0)
  })
  rig.legs.forEach(({ sx, hip, knee, ankle }, i) => {
    hip.rotation.set(-p.leg[i].s, 0, sx * p.leg[i].a, 'XZY')
    knee.rotation.set(p.leg[i].b, 0, 0)
    ankle.rotation.set(p.leg[i].f, 0, 0)
  })
  rig.root.updateMatrixWorld(true)
}

export function getPose(name: PoseName, params: PoseParams = {}): Pose {
  const base = POSES[name](params)
  const pose = params.mirror ? mirror(base) : base
  if (params.headYaw || params.headPitch) {
    return {
      ...pose,
      head: [
        clamp(pose.head[0] + (params.headPitch ?? 0), -0.65, 0.65),
        clamp(pose.head[1] + (params.headYaw ?? 0), -0.78, 0.78),
        pose.head[2],
      ],
    }
  }
  return pose
}

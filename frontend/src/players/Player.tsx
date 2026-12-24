import { Bone, BufferAttribute, BufferGeometry, Color, Matrix3, Matrix4, MeshStandardMaterial, Object3D, Quaternion, SkinnedMesh, Vector3 } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { NOMINAL_HEIGHT, getPose, poseRig, rig, type Pose } from './poses'
import { matchKits, numberColour, type MatchKits, type PlayerSpec } from './spec'

export const PLAYER_MODEL = '/assets/models/player.glb'

type Region = 'skin' | 'hair' | 'shirt' | 'shorts' | 'socks' | 'boots' | 'hands' | 'eyes'

const JOINTS: [string, Object3D][] = [
  ['hips', rig.root],
  ['spine', rig.torso],
  ['head', rig.head],
  ...(['L', 'R'] as const).flatMap((side, i): [string, Object3D][] => [
    [`upperArm${side}`, rig.arms[i].sh],
    [`foreArm${side}`, rig.arms[i].el],
    [`thigh${side}`, rig.legs[i].hip],
    [`shin${side}`, rig.legs[i].knee],
    [`foot${side}`, rig.legs[i].ankle],
  ]),
]

/** sleek athletic football shirt font: polylines in normalized [0..1] glyph space, rendered as thin rounded ribbons */
type Pt2 = readonly [number, number]
const STROKE = 0.155
const GLYPH_PATHS: Record<string, readonly (readonly Pt2[])[]> = {
  0: [
    [[0.26, 0.96], [0.74, 0.96], [0.90, 0.82], [0.90, 0.18], [0.74, 0.04], [0.26, 0.04], [0.10, 0.18], [0.10, 0.82], [0.26, 0.96]],
  ],
  1: [
    [[0.22, 0.78], [0.54, 0.96], [0.54, 0.04]],
  ],
  2: [
    [[0.12, 0.76], [0.26, 0.95], [0.74, 0.95], [0.89, 0.80], [0.89, 0.62], [0.12, 0.14], [0.12, 0.05], [0.90, 0.05]],
  ],
  3: [
    [[0.14, 0.82], [0.28, 0.96], [0.74, 0.96], [0.88, 0.82], [0.88, 0.64], [0.72, 0.52], [0.34, 0.52]],
    [[0.72, 0.52], [0.90, 0.39], [0.90, 0.18], [0.74, 0.04], [0.26, 0.04], [0.12, 0.18]],
  ],
  4: [
    [[0.72, 0.04], [0.72, 0.96], [0.10, 0.34], [0.92, 0.34]],
  ],
  5: [
    [[0.86, 0.95], [0.18, 0.95], [0.15, 0.56], [0.72, 0.56], [0.89, 0.42], [0.89, 0.18], [0.73, 0.04], [0.26, 0.04], [0.12, 0.18]],
  ],
  6: [
    [[0.84, 0.84], [0.70, 0.96], [0.28, 0.96], [0.12, 0.78], [0.12, 0.18], [0.28, 0.04], [0.74, 0.04], [0.89, 0.18], [0.89, 0.42], [0.73, 0.55], [0.26, 0.55], [0.12, 0.42]],
  ],
  7: [
    [[0.12, 0.95], [0.90, 0.95], [0.42, 0.04]],
  ],
  8: [
    [[0.28, 0.52], [0.14, 0.65], [0.14, 0.82], [0.28, 0.96], [0.72, 0.96], [0.86, 0.82], [0.86, 0.65], [0.72, 0.52], [0.28, 0.52]],
    [[0.28, 0.52], [0.11, 0.38], [0.11, 0.18], [0.27, 0.04], [0.73, 0.04], [0.89, 0.18], [0.89, 0.38], [0.72, 0.52]],
  ],
  9: [
    [[0.16, 0.16], [0.30, 0.04], [0.72, 0.04], [0.88, 0.22], [0.88, 0.82], [0.72, 0.96], [0.26, 0.96], [0.11, 0.82], [0.11, 0.58], [0.27, 0.45], [0.74, 0.45], [0.88, 0.58]],
  ],
}

const BACK_NUMBER = {
  centerY: 1.41,
  height: 0.22,
  digitW: 0.108,
  gap: 0.022,
  /** exact offset along the live posed shirt triangle normal (4 mm, flush with zero z-fighting) */
  offset: 0.004,
}

interface NumberMesh {
  pts: [number, number][]
  tris: [number, number, number][]
}

/** expands thin athletic polylines into clean subdivided 2D ribbon quads so digits hug the back curve */
function buildNumber2D(value: number): NumberMesh {
  const text = String(Math.max(1, Math.min(99, Math.round(value))))
  const count = text.length
  const totalW = count * BACK_NUMBER.digitW + (count - 1) * BACK_NUMBER.gap
  const hw = STROKE * 0.5
  const pts: [number, number][] = []
  const tris: [number, number, number][] = []

  for (let d = 0; d < count; d++) {
    const paths = GLYPH_PATHS[text[d]] ?? GLYPH_PATHS['0']
    const xStart = -totalW / 2 + d * (BACK_NUMBER.digitW + BACK_NUMBER.gap)
    const toBack = (u: number, v: number): [number, number] => [
      // looking at the player's back from -Z, left-to-right runs +X -> -X
      -(xStart + u * BACK_NUMBER.digitW),
      BACK_NUMBER.centerY - BACK_NUMBER.height / 2 + v * BACK_NUMBER.height,
    ]
    for (const path of paths) {
      for (let k = 0; k < path.length - 1; k++) {
        const [u0, v0] = path[k]
        const [u1, v1] = path[k + 1]
        const dx = u1 - u0
        const dy = v1 - v0
        const len = Math.hypot(dx, dy)
        if (len < 1e-4) continue
        // slight cap extension so adjacent mitered segments meet seamlessly without notches
        const ext = hw * 0.52
        const ux = dx / len
        const uy = dy / len
        const nx = -uy * hw
        const ny = ux * hw
        const steps = len > 0.35 ? 2 : 1
        const base = pts.length
        for (let s = 0; s <= steps; s++) {
          const t = s / steps
          const shift = s === 0 ? -ext : s === steps ? ext : 0
          const pu = u0 + dx * t + ux * shift
          const pv = v0 + dy * t + uy * shift
          pts.push(toBack(pu + nx, pv + ny))
          pts.push(toBack(pu - nx, pv - ny))
        }
        for (let s = 0; s < steps; s++) {
          const a = base + s * 2
          const b = a + 1
          const c = a + 2
          const e = a + 3
          // ensure CCW winding when viewed from behind (-Z)
          const [ax, ay] = pts[a]
          const [bx, by] = pts[b]
          const [cx, cy] = pts[c]
          const crossZ = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
          if (crossZ < 0) {
            tris.push([a, b, c], [b, e, c])
          } else {
            tris.push([a, c, b], [b, c, e])
          }
        }
      }
    }
  }
  return { pts, tris }
}

interface ShirtTri {
  i0: number
  i1: number
  i2: number
  x0: number; y0: number; z0: number
  x1: number; y1: number; z1: number
  x2: number; y2: number; z2: number
}

interface BoundPoint {
  i0: number
  i1: number
  i2: number
  w0: number
  w1: number
  w2: number
}

/** collects back-facing triangles of the rest-pose shirt mesh for exact barycentric digit attachment */
function collectBackShirtTriangles(position: BufferAttribute, normal: BufferAttribute, index: BufferAttribute): ShirtTri[] {
  const out: ShirtTri[] = []
  for (let i = 0; i < index.count; i += 3) {
    const i0 = index.getX(i)
    const i1 = index.getX(i + 1)
    const i2 = index.getX(i + 2)
    const nz = (normal.getZ(i0) + normal.getZ(i1) + normal.getZ(i2)) / 3
    if (nz > -0.22) continue
    const y0 = position.getY(i0), y1 = position.getY(i1), y2 = position.getY(i2)
    const ym = (y0 + y1 + y2) / 3
    if (ym < 1.10 || ym > 1.66) continue
    const x0 = position.getX(i0), x1 = position.getX(i1), x2 = position.getX(i2)
    if (Math.abs((x0 + x1 + x2) / 3) > 0.22) continue
    out.push({
      i0, i1, i2,
      x0, y0, z0: position.getZ(i0),
      x1, y1, z1: position.getZ(i1),
      x2, y2, z2: position.getZ(i2),
    })
  }
  return out
}

/** binds a rest-pose (x, y) point onto the exact back-facing shirt triangle underneath it */
function bindToShirt(x: number, y: number, tris: ShirtTri[]): BoundPoint {
  let bestHit: BoundPoint | null = null
  let bestHitZ = Infinity
  let bestFallback: BoundPoint | null = null
  let bestDistSq = Infinity

  for (const t of tris) {
    const det = (t.y1 - t.y2) * (t.x0 - t.x2) + (t.x2 - t.x1) * (t.y0 - t.y2)
    if (Math.abs(det) < 1e-9) continue
    const w0 = ((t.y1 - t.y2) * (x - t.x2) + (t.x2 - t.x1) * (y - t.y2)) / det
    const w1 = ((t.y2 - t.y0) * (x - t.x2) + (t.x0 - t.x2) * (y - t.y2)) / det
    const w2 = 1 - w0 - w1
    if (w0 >= -1e-4 && w1 >= -1e-4 && w2 >= -1e-4) {
      const z = w0 * t.z0 + w1 * t.z1 + w2 * t.z2
      if (z < bestHitZ) {
        bestHitZ = z
        bestHit = { i0: t.i0, i1: t.i1, i2: t.i2, w0, w1, w2 }
      }
    } else if (!bestHit) {
      const cx = (t.x0 + t.x1 + t.x2) / 3
      const cy = (t.y0 + t.y1 + t.y2) / 3
      const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy)
      if (d2 < bestDistSq) {
        bestDistSq = d2
        const cw0 = Math.max(0, w0)
        const cw1 = Math.max(0, w1)
        const cw2 = Math.max(0, w2)
        const sum = cw0 + cw1 + cw2 || 1
        bestFallback = { i0: t.i0, i1: t.i1, i2: t.i2, w0: cw0 / sum, w1: cw1 / sum, w2: cw2 / sum }
      }
    }
  }
  return bestHit ?? bestFallback ?? { i0: 0, i1: 0, i2: 0, w0: 1, w1: 0, w2: 0 }
}

function jointQuats(pose: Pose) {
  poseRig(pose)
  return JOINTS.map(([, joint]) => joint.getWorldQuaternion(new Quaternion()))
}

function regionColours(spec: PlayerSpec, kits: MatchKits): Record<Region, Color> {
  const kit = kits[spec.team][spec.role]
  return {
    skin: new Color(spec.skin).multiplyScalar(0.86),
    hair: new Color(spec.hair).multiplyScalar(0.62),
    shirt: new Color(kit.shirt).multiplyScalar(0.86),
    shorts: new Color(kit.shorts).multiplyScalar(0.84),
    socks: new Color(kit.socks).multiplyScalar(0.82),
    boots: new Color('#26282e'),
    hands: new Color(spec.role === 'gk' ? kit.gloves : spec.skin).multiplyScalar(0.85),
    eyes: new Color('#f2f0ec'),
  }
}

function clampByte(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)))
}

export function buildPlayerGeometry(model: Object3D, players: PlayerSpec[], kits: MatchKits = matchKits()) {
  // the tableaux are static. skin once, then draw the entire roster (including shirt-conformal back numbers) as one geometry.
  const root = clone(model)
  root.updateMatrixWorld(true)
  const meshes: SkinnedMesh[] = []
  const bones = new Map<string, Bone>()
  root.traverse((object) => {
    if (object instanceof Bone) bones.set(object.name, object)
    if (object instanceof SkinnedMesh) meshes.push(object)
  })

  const rigExtras = root.getObjectByName('rig')!.userData
  const arm = { s: 0, a: typeof rigExtras.armRestSpread === 'number' ? rigExtras.armRestSpread : 0.39, b: 0, t: 0 }
  const leg = { s: 0, a: typeof rigExtras.legRestSpread === 'number' ? rigExtras.legRestSpread : 0, b: 0, f: 0 }
  const inverse = jointQuats({ tilt: [0, 0, 0], torso: [0, 0, 0], head: [0, 0, 0], arm: [arm, arm], leg: [leg, leg] }).map((q) => q.invert())
  const joints = JOINTS.map(([name], i) => {
    const bone = bones.get(name)!
    return { bone, delta: inverse[i].multiply(bone.getWorldQuaternion(new Quaternion())) }
  })

  const parts = meshes.map((mesh) => ({
    mesh,
    region: (mesh.material as MeshStandardMaterial).name as Region,
    position: mesh.geometry.getAttribute('position') as BufferAttribute,
    normal: mesh.geometry.getAttribute('normal') as BufferAttribute,
    tint: mesh.geometry.getAttribute('color') as BufferAttribute | undefined,
    index: mesh.geometry.index!,
    joints: mesh.geometry.getAttribute('skinIndex'),
    weights: mesh.geometry.getAttribute('skinWeight'),
    transforms: mesh.skeleton.bones.map(() => ({ position: new Matrix4(), normal: new Matrix3() })),
  }))

  // bind each player's back number vertices onto the actual rest-pose back shirt triangles
  const shirtPart = parts.find((p) => p.region === 'shirt') ?? parts[0]
  const backTris = collectBackShirtTriangles(shirtPart.position, shirtPart.normal, shirtPart.index)
  const boundNumbers = players.map((spec, idx) => {
    const mesh2d = buildNumber2D(spec.number ?? (spec.role === 'gk' ? 1 : (idx % 10) + 2))
    return {
      bound: mesh2d.pts.map(([x, y]) => bindToShirt(x, y, backTris)),
      tris: mesh2d.tris,
    }
  })

  const digitVertCount = boundNumbers.reduce((total, n) => total + n.bound.length, 0)
  const digitIndexCount = boundNumbers.reduce((total, n) => total + n.tris.length * 3, 0)
  const bodyVertexCount = parts.reduce((total, part) => total + part.position.count, 0) * players.length
  const bodyIndexCount = parts.reduce((total, part) => total + part.index.count, 0) * players.length
  const vertexCount = bodyVertexCount + digitVertCount
  const indexCount = bodyIndexCount + digitIndexCount

  const positions = new Float32Array(vertexCount * 3)
  const normals = new Float32Array(vertexCount * 3)
  const colours = new Uint8Array(vertexCount * 3)
  const indices = vertexCount > 65536 ? new Uint32Array(indexCount) : new Uint16Array(indexCount)

  const point = new Vector3()
  const normal = new Vector3()
  const blendedPoint = new Vector3()
  const blendedNormal = new Vector3()
  const sample = new Vector3()
  const axis = new Vector3(0, 1, 0)
  const turn = new Quaternion()
  const parent = new Quaternion()
  let vertex = 0
  let index = 0

  for (let pIdx = 0; pIdx < players.length; pIdx++) {
    const spec = players[pIdx]
    const target = jointQuats(getPose(spec.pose, spec.poseParams))
    joints.forEach(({ bone, delta }, i) => {
      bone.parent!.getWorldQuaternion(parent).invert()
      bone.quaternion.copy(parent.multiply(target[i]).multiply(delta))
      bone.updateWorldMatrix(false, false)
    })
    root.updateMatrixWorld(true)
    const palette = regionColours(spec, kits)
    const start = vertex
    let shirtStart = start
    const scale = spec.height / NOMINAL_HEIGHT
    turn.setFromAxisAngle(axis, spec.rotY)
    let lowest = Infinity
    for (const part of parts) {
      if (part === shirtPart) shirtStart = vertex
      const colour = palette[part.region] ?? palette.skin
      const { mesh } = part
      const { bones, boneInverses } = mesh.skeleton
      part.transforms.forEach(({ position, normal }, i) => {
        position.copy(bones[i].matrixWorld).multiply(boneInverses[i]).multiply(mesh.bindMatrix)
        position.premultiply(mesh.bindMatrixInverse).premultiply(mesh.matrixWorld)
        normal.setFromMatrix4(position)
      })
      for (let i = 0; i < part.index.count; i++) indices[index++] = vertex + part.index.getX(i)
      for (let i = 0; i < part.position.count; i++, vertex++) {
        point.fromBufferAttribute(part.position, i)
        normal.fromBufferAttribute(part.normal, i)
        blendedPoint.set(0, 0, 0)
        blendedNormal.set(0, 0, 0)
        for (let j = 0; j < 4; j++) {
          const weight = part.weights.getComponent(i, j)
          if (weight === 0) continue
          const joint = part.transforms[part.joints.getComponent(i, j)]
          blendedPoint.addScaledVector(sample.copy(point).applyMatrix4(joint.position), weight)
          blendedNormal.addScaledVector(sample.copy(normal).applyMatrix3(joint.normal), weight)
        }
        blendedNormal.applyQuaternion(turn).normalize().toArray(normals, vertex * 3)
        blendedPoint.multiplyScalar(scale).applyQuaternion(turn)
        lowest = Math.min(lowest, blendedPoint.y)
        const offset = vertex * 3
        positions[offset] = blendedPoint.x + spec.x
        positions[offset + 1] = blendedPoint.y
        positions[offset + 2] = blendedPoint.z + spec.z
        const tr = (part.tint ? part.tint.getX(i) : 1) * 255
        const tg = (part.tint ? part.tint.getY(i) : 1) * 255
        const tb = (part.tint ? part.tint.getZ(i) : 1) * 255
        colours[offset] = clampByte(colour.r * tr)
        colours[offset + 1] = clampByte(colour.g * tg)
        colours[offset + 2] = clampByte(colour.b * tb)
      }
    }

    // place every squad-number vertex directly on the already-skinned shirt triangle + 4 mm along its live normal
    const { bound, tris } = boundNumbers[pIdx]
    const kit = kits[spec.team][spec.role]
    const numCol = new Color(numberColour(kit.shirt)).multiplyScalar(0.92)
    const nr = clampByte(numCol.r * 255)
    const ng = clampByte(numCol.g * 255)
    const nb = clampByte(numCol.b * 255)
    const baseV = vertex
    const liftOff = BACK_NUMBER.offset * scale

    for (const b of bound) {
      const a0 = (shirtStart + b.i0) * 3
      const a1 = (shirtStart + b.i1) * 3
      const a2 = (shirtStart + b.i2) * 3
      const nx = b.w0 * normals[a0] + b.w1 * normals[a1] + b.w2 * normals[a2]
      const ny = b.w0 * normals[a0 + 1] + b.w1 * normals[a1 + 1] + b.w2 * normals[a2 + 1]
      const nz = b.w0 * normals[a0 + 2] + b.w1 * normals[a1 + 2] + b.w2 * normals[a2 + 2]
      const nLen = Math.hypot(nx, ny, nz) || 1
      const ux = nx / nLen
      const uy = ny / nLen
      const uz = nz / nLen
      const px = b.w0 * positions[a0] + b.w1 * positions[a1] + b.w2 * positions[a2] + ux * liftOff
      const py = b.w0 * positions[a0 + 1] + b.w1 * positions[a1 + 1] + b.w2 * positions[a2 + 1] + uy * liftOff
      const pz = b.w0 * positions[a0 + 2] + b.w1 * positions[a1 + 2] + b.w2 * positions[a2 + 2] + uz * liftOff
      lowest = Math.min(lowest, py)
      const off = vertex * 3
      positions[off] = px
      positions[off + 1] = py
      positions[off + 2] = pz
      normals[off] = ux
      normals[off + 1] = uy
      normals[off + 2] = uz
      colours[off] = nr
      colours[off + 1] = ng
      colours[off + 2] = nb
      vertex++
    }
    for (const [t0, t1, t2] of tris) {
      indices[index++] = baseV + t0
      indices[index++] = baseV + t1
      indices[index++] = baseV + t2
    }

    const offset = (spec.lift ?? 0) - lowest
    for (let i = start; i < vertex; i++) positions[i * 3 + 1] += offset
  }

  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(positions, 3))
    .setAttribute('normal', new BufferAttribute(normals, 3))
    .setAttribute('color', new BufferAttribute(colours, 3, true))
    .setIndex(new BufferAttribute(indices, 1))
}

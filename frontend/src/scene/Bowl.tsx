import { useLayoutEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { BufferGeometry, Color, InstancedMesh, Mesh, MeshStandardMaterial, Object3D } from 'three'
import { COLORS } from '../colors'
import { MAX_SEATS, pickStanding, seatById, stadium, useStore } from '../store'
import { ownsPortal, rowDepth, rowHeight, slotLength } from '../stadium/geometry'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Block, Cutout, TierProfile } from '../stadium/types'
import { useConcrete } from './concrete'
import { SeatMaterial } from './SeatMaterial'
import { seatLight } from './bowlLight'
import { type Hole, type Terrace, blockGeometry, endCaps, terraceDetails } from './extrude'
import { koleja, look, nationalStadium, openAir, serviceDepth, serviceWidth, trackCut, trackCutSteps, tunnelHole } from './layout'

const CLICK_SLOP = 6
export const SEAT_MODEL = '/assets/models/seat.glb'
// blocks closer than this to your seat get the detailed chair in seat view
const DETAIL_RANGE = 45
useGLTF.preload(SEAT_MODEL)

type Chairs = { hi: BufferGeometry; lo: BufferGeometry }
type Concrete = ReturnType<typeof useConcrete>

const C = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, new Color(v)])) as Record<keyof typeof COLORS, Color>
const noRaycast = () => {}
// a slope offset on the aisle paint shows it through the wall beside a diagonal end or an open slot
const aislePaint = (b: Block) => b.profile.aislePaint ?? look.aisle(b.slot)
const paintOffset = (blocks: Block[]) => (blocks.some((b) => b.inset || b.profile.portal) ? 0 : -2)

type Part = Terrace & Pick<Block, 's0' | 's1'> & { hole: Hole | null; bare: boolean }

/** a block with an open slot at an edge: beside the slot only the rows below it and the rows over its roof are left */
function portalParts(block: Block): Part[] {
  const { profile, slot, s0, s1 } = block
  const { row, rows, half } = profile.portal!
  const width = half / slotLength(stadium.shape, slot, profile.d0)
  const entrances = block.edges!.map((edge) => edge === 'portal')
  // a notch down to the ground under a slot leaves only the rows over it
  const notch = block.cutouts?.find((c) => c.open)
  const cuts = [s0, s1].map((s) => (notch && notch.s0 <= s && s <= notch.s1 ? notch.rows : 0)) as [number, number]
  const [from, to] = [s0 + (entrances[0] ? width : 0), s1 - (entrances[1] ? width : 0)]
  const part = { slot, hole: null, bare: false, originalEdges: [] }
  const top = row + rows
  const beside = [
    { ...profile, rows: row, openBack: true },
    { ...profile, d0: rowDepth(profile, top), h0: rowHeight(profile, top), rows: profile.rows - top, fascia: profile.rise + 0.25 },
  ]
  // under the entrance level each block has its half; the rows over the slot go with their seats to one block
  const [below, over] = beside
  const under = (rows: number) => (rows ? { ...below, d0: rowDepth(profile, rows), h0: rowHeight(profile, rows), rows: row - rows, fascia: rowHeight(profile, rows) } : below)
  const strips = [[s0, from, under(cuts[0])], [to, s1, under(cuts[1])]] as [number, number, TierProfile][]
  if (entrances[0] && ownsPortal(s0, false)) strips.push([s0 - width, s0 + width, over])
  if (entrances[1] && ownsPortal(s1, true)) strips.push([s1 - width, s1 + width, over])
  return [
    { ...part, profile, s0: from, s1: to, originalEdges: [s0, s1], stairs: { s0, s1, edges: block.edges!, cuts } },
    ...strips.filter(([a, b, p]) => b > a && p.rows > 0).map(([a, b, p]) => {
      const raised = p !== over && p !== below
      return { ...part, profile: p, s0: a, s1: b, hole: raised ? { s0: a, s1: b, top: p.h0 } : null, bare: raised }
    }),
  ]
}

function terraceParts(block: Block): Part[] {
  const { profile, s0, s1, inset } = block
  if (profile.portal) return portalParts(block)
  // an inset edge has its own stair, drawn once along the diagonal
  const whole = { ...block, hole: tunnelHole(block), inset: undefined, bare: false, originalEdges: [s0, s1].filter((s) => s !== inset?.at) }
  const raise = ({ s0, s1, rows, open, top }: Cutout) => {
    if (top) return { ...whole, s0, s1, profile: { ...profile, rows: profile.rows - rows } }
    const h0 = rowHeight(profile, rows)
    return {
      ...whole, s0, s1, hole: open ? { s0, s1, top: h0 } : null, bare: !!block.cutouts,
      profile: { ...profile, d0: rowDepth(profile, rows), apron: 0, h0, rows: profile.rows - rows, fascia: h0 },
    }
  }
  let from = s0
  const parts = [...cutoutsIn(block).flatMap((cut) => {
    const before = { ...whole, s0: from, s1: cut.s0 }
    from = cut.s1
    return [before, raise(cut)]
  }), { ...whole, s0: from }].filter((part) => part.s0 < part.s1)
  return parts.map((part) => (part.profile === profile && inset ? { ...part, inset } : part))
}

/** the block's own cutouts, or the ones the national stadium's track and service entrance take */
function cutoutsIn(block: Block): Cutout[] {
  if (!nationalStadium) return block.cutouts ?? []
  if (trackCut && block.id === trackCut.block) return trackCutSteps
  if (block.slot !== 'S') return []
  const half = serviceWidth / (2 * slotLength(stadium.shape, block.slot, 0))
  const s0 = Math.max(block.s0, 0.5 - half)
  const s1 = Math.min(block.s1, 0.5 + half)
  return s0 < s1 ? [{ s0, s1, rows: serviceDepth }] : []
}

export function Bowl() {
  const { nodes } = useGLTF(SEAT_MODEL)
  const chairs: Chairs = { hi: (nodes.seat_hi as Mesh).geometry, lo: (nodes.seat_lo as Mesh).geometry }
  // one set of stairs per paint colour
  const details = useMemo(() => {
    const colors = [...new Set(stadium.blocks.map(aislePaint))]
    return colors.map((aisle) => {
      const blocks = stadium.blocks.filter((b) => aislePaint(b) === aisle)
      return { aisle, offset: paintOffset(blocks), ...terraceDetails(
        stadium.shape, blocks.flatMap(terraceParts),
        (b) => (b.bare ? { s0: b.s0, s1: b.s1, top: b.profile.fascia } : b.hole), openAir || koleja,
      ) }
    })
  }, [])
  const concrete = useConcrete()
  const { maps, color } = concrete
  return (
    <group>
      {details.map((detail) => <group key={detail.aisle}>
      <mesh geometry={detail.steps} raycast={noRaycast} receiveShadow>
        <meshLambertMaterial {...maps} color={color} vertexColors side={2} />
      </mesh>
      <mesh geometry={detail.edges} raycast={noRaycast}>
        <meshLambertMaterial color={detail.aisle} vertexColors side={2} polygonOffset polygonOffsetFactor={detail.offset} polygonOffsetUnits={-2} />
      </mesh>
      <mesh geometry={detail.panels} raycast={noRaycast}>
        {look.bareWalls
          ? <meshStandardMaterial {...maps} color={color} vertexColors roughness={0.95} side={2} />
          : koleja
            ? <meshStandardMaterial color="#d8a214" vertexColors roughness={0.68} side={2} />
            : <meshStandardMaterial color="#252936" vertexColors roughness={0.69} side={2} />}
      </mesh>
      <mesh geometry={detail.trim} raycast={noRaycast}>
        <meshStandardMaterial color={look.trim} metalness={0.35} side={2} />
      </mesh>
      </group>)}
      {stadium.blocks.map((b) => (
        <BlockMesh key={b.id} block={b} chairs={chairs} concrete={concrete} />
      ))}
    </group>
  )
}

function BlockMesh({ block, chairs, concrete }: { block: Block; chairs: Chairs; concrete: Concrete }) {
  const geom = useMemo(() => {
    const parts = terraceParts(block)
    const seatedRows = new Set(block.seats.map((s) => s.row))
    const surfaces = parts.map(({ profile, slot, s0, s1, hole, bare }) => {
      const offset = Math.round((profile.d0 - block.profile.d0) / profile.rowDepth)
      const noChairs = bare || block.standing
      return blockGeometry(stadium.shape, profile, slot, s0, s1, hole, noChairs, (r) => !noChairs && seatedRows.has(offset + r + 1))
    })
    if (parts.length === 1 && parts[0].profile === block.profile) return surfaces[0]
    const sides = parts.flatMap(({ profile, slot, s0, s1 }) => [{ tier: profile, slot, s: s0 }, { tier: profile, slot, s: s1 }])
    const cap = endCaps(stadium.shape, sides)
    const combined = mergeGeometries([...surfaces, cap])
    cap.dispose()
    for (const surface of surfaces) surface.dispose()
    return combined
  }, [block])
  const mat = useMemo(() => new MeshStandardMaterial({ ...concrete.maps, color: concrete.color, vertexColors: true, roughness: 0.98, side: 2 }), [concrete])
  const seatsRef = useRef<InstancedMesh>(null)
  const concreteRef = useRef<Mesh>(null)

  const level = useStore((s) => s.level)
  const focusBlock = useStore((s) => s.blockId)
  const seatId = useStore((s) => s.level === 'seat' ? s.seatId : null)
  const cart = useStore((s) => s.level === 'block' && s.blockId === block.id ? s.cart : null)
  const selected = useStore((s) => s.level === 'block' && s.blockId === block.id ? s.selected : null)
  const closed = useStore((s) => s.soldOut.has(block.id))
  // the seats' statuses live outside the store, this says when to paint them again
  const revision = useStore((s) => s.revisions[block.id])
  // a whole-sector hover tints sold-out blocks too; only the block hover inside a sector skips them
  const hovered = useStore(({ hover: h }) => !!h && ((h.kind === 'stand' && h.id === block.standId) || (!closed && h.kind === 'block' && h.id === block.id)))
  // per-block selectors, so moving over seats re-renders only the block under the pointer
  const hoverSeat = useStore(({ hover: h, blockId }) => (blockId === block.id && h?.kind === 'seat' ? h.id : ''))
  const focused = level !== 'overview' && level !== 'stand' && focusBlock === block.id
  // seat statuses only show on the block you are in; every other block keeps its real seat colours
  const picking = focused && level === 'block'
  const greyed = closed && level === 'stand'
  // rows seen almost level hide their concrete, so in its sector a block is picked by its seats too
  const inStand = useStore((s) => s.level === 'stand' && s.standId === block.standId)
  const seatHover = focused ? hoverSeat : ''
  const mine = seatId ? seatById.get(seatId)?.seat : undefined
  const near = level === 'seat' && !!mine && Math.hypot(block.centroid[0] - mine.x, block.centroid[2] - mine.z) < DETAIL_RANGE
  const chair = focused || near ? chairs.hi : chairs.lo
  const lift = picking || hovered || greyed
  const pool = useMemo(() => Float32Array.from(block.seats, (s) => seatLight(s.x, s.y, s.z)), [block])

  useLayoutEffect(() => {
    const m = seatsRef.current
    if (!m) return
    const o = new Object3D()
    block.seats.forEach((s, i) => {
      o.position.set(s.x, s.y, s.z)
      o.rotation.set(0, s.rotY, 0)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [block, chair])

  useLayoutEffect(() => {
    const m = seatsRef.current
    if (!m) return
    const c = new Color()
    block.seats.forEach((s, i) => {
      if (!cart || !selected) c.setHex(s.color)
      else if (cart.includes(s.id)) c.copy(C.mine)
      else if (s.status === 'sold') c.copy(C.sold)
      else if (s.status === 'held') c.copy(C.held)
      else if (selected.includes(s.id)) c.copy(C.selected)
      else {
        c.copy(C.available)
        if (seatHover === s.id) c.lerp(C.selected, 0.55)
      }
      if (hovered) c.lerp(C.accent, 0.7)
      if (greyed) c.lerp(C.dim, 0.8)
      if (!lift) c.multiplyScalar(pool[i])
      m.setColorAt(i, c)
    })
    m.instanceColor!.needsUpdate = true
  }, [block, chair, cart, selected, seatHover, hovered, greyed, lift, pool, revision])

  useLayoutEffect(() => {
    if (seatsRef.current) seatsRef.current.raycast = picking || inStand ? InstancedMesh.prototype.raycast : noRaycast
    concreteRef.current!.raycast = level === 'seat' ? noRaycast : Mesh.prototype.raycast
  }, [picking, inStand, level, chair])

  const store = useStore.getState
  const onConcreteMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const { level, standId } = store()
    if (level === 'block' && focusBlock === block.id) return store().setHover(null)
    const kind = level === 'overview' || (level === 'stand' && standId !== block.standId) ? 'stand' : 'block'
    if (kind === 'stand' && store().standSoldOut.has(block.standId)) return store().setHover(null)
    store().setHover({ kind, id: kind === 'stand' ? block.standId : block.id, x: e.clientX, y: e.clientY })
  }
  const onConcreteClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > CLICK_SLOP) return
    const { level, standId, blockId, goStand, goBlock } = store()
    if (picking && block.standing) return pickStanding(block, e.point)
    if (level === 'overview' || (level === 'stand' && standId !== block.standId)) goStand(block.standId)
    else if (blockId !== block.id && !closed) goBlock(block.id)
  }
  const onSeatMove = (e: ThreeEvent<PointerEvent>) => {
    if (!picking) return onConcreteMove(e)
    e.stopPropagation()
    const seat = block.seats[e.instanceId!]
    if (seat.status !== 'free' || !selected || !cart) return onOut()
    if (cart.length + selected.length >= MAX_SEATS && !selected.includes(seat.id) && !cart.includes(seat.id)) return onOut()
    store().setHover({ kind: 'seat', id: seat.id, x: e.clientX, y: e.clientY })
  }
  const onSeatClick = (e: ThreeEvent<MouseEvent>) => {
    if (!picking) return onConcreteClick(e)
    e.stopPropagation()
    if (e.delta > CLICK_SLOP) return
    const seat = block.seats[e.instanceId!]
    if (cart?.includes(seat.id)) store().viewFromSeat(seat.id)
    else store().selectSeat(seat.id)
  }
  // the canvas reports the pointer gone after the label it went to has set its own hover, which has no place on screen
  const onOut = () => (store().hover?.x ?? -1) >= 0 && store().setHover(null)

  return (
    <group>
      <mesh
        ref={concreteRef}
        geometry={geom}
        material={mat}
        material-emissive={hovered ? '#65253f' : '#000000'}
        castShadow
        receiveShadow
        onPointerMove={onConcreteMove}
        onPointerOut={onOut}
        onClick={onConcreteClick}
      />
      {!block.standing && <instancedMesh
        ref={seatsRef}
        args={[chair, undefined, block.seats.length]}
        userData={{ shadowless: true }}
        onPointerMove={onSeatMove}
        onPointerOut={onOut}
        onClick={onSeatClick}
      >
        <SeatMaterial lift={lift} />
      </instancedMesh>}
    </group>
  )
}

import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute } from 'three'
import { useConcrete } from './concrete'
import { buildInside } from './druzhbaYardInside'
import { buildOuter } from './druzhbaYardOuter'
import { barTexture, boardTexture, greenTarp, meshTexture, plainTarp, stoneTexture, trackTexture } from './druzhbaYardTex'
import { buildTrack } from './druzhbaYardTrack'
import { useGrain } from './grain'
import { Solid } from './LautaMainSolid'
import { clubBag } from './minyorClubKit'
import { useCrest } from './useCrest'

const PAINTED: Record<string, string> = {
  line: '#eceae2',
  concretePad: '#cdc8bc',
}

const FLAT: Record<string, string> = {
  greySteel: '#b4babf',
  yellowSteel: '#c8a83c',
  yellowTrim: '#dfb622',
  shelterGreen: '#195a36',
  shelterDark: '#103b23',
  seatGreen: '#1e864f',
  darkSteel: '#2c3330',
  boardBack: '#262d2a',
}

const BARS: Record<string, string> = {
  barsGrey: '#c2c8cc',
}

const MESHES: Record<string, string> = {
  meshYellow: '#cfb044',
}


function build() {
  const bag = clubBag()
  buildTrack(bag)
  buildInside(bag)
  buildOuter(bag)

  const tint = (table: Record<string, string>) =>
    Object.entries(table).flatMap(([name, hex]) => (bag.pieces[name] ?? []).map((g) => {
      const { r, g: gr, b } = new Color(hex)
      const count = g.getAttribute('position').count
      return g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, gr, b]).flat(), 3))
    }))

  return {
    pieces: bag.pieces,
    painted: tint(PAINTED),
    flat: tint(FLAT),
    bars: tint(BARS),
    meshes: tint(MESHES),
  }
}

/** track, infield grass, shelters, fences, curve tarps, scoreboard passage and outer ground */
export function DruzhbaYard() {
  const grain = useGrain()
  const { pieces, painted, flat, bars, meshes } = useMemo(build, [])
  const crest = useCrest()
  const concrete = useConcrete()
  const boards = useMemo(() => boardTexture(crest), [crest])
  const green = useMemo(() => greenTarp(crest), [crest])
  const tex = useMemo(() => ({
    track: trackTexture(),
    stone: stoneTexture(),
    bars: barTexture(),
    mesh: meshTexture(),
    plainTarp: plainTarp(),
  }), [])

  useEffect(() => () => boards.dispose(), [boards])
  useEffect(() => () => green.dispose(), [green])
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])

  return <>
    <Solid pieces={pieces.bank}>
      <meshLambertMaterial color="#4f6435" emissive="#ffffff" emissiveIntensity={0.14} {...grain('grass', true)} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={pieces.asphalt}>
      <meshLambertMaterial color="#837f77" {...grain('asphalt')} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
    </Solid>
    <Solid pieces={pieces.plaza}>
      <meshLambertMaterial color="#8d8c88" {...grain('concrete')} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
    </Solid>
    <Solid pieces={pieces.infieldGrass}>
      <meshLambertMaterial color="#65952d" {...grain('grass')} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.track}>
      <meshLambertMaterial map={tex.track} side={DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-8} />
    </Solid>
    <Solid pieces={pieces.techTurf}>
      <meshLambertMaterial color="#2d8538" {...grain('grass')} side={DoubleSide} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-14} />
    </Solid>
    <Solid pieces={painted}>
      <meshLambertMaterial vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-24} />
    </Solid>
    <Solid pieces={pieces.concrete}>
      <meshStandardMaterial {...concrete.maps} color="#c2bcb0" emissive="#c2bcb0" emissiveIntensity={0.13} roughness={0.96} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.stone}>
      <meshStandardMaterial map={tex.stone} emissive="#b5a688" emissiveIntensity={0.16} roughness={0.94} side={DoubleSide} />
    </Solid>
    <Solid pieces={flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.13} roughness={0.86} side={DoubleSide} {...grain('plaster', true)} />
    </Solid>
    <Solid pieces={pieces.clear}>
      <meshStandardMaterial color="#b2cfc0" transparent opacity={0.28} depthWrite={false} roughness={0.3} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.board}>
      <meshStandardMaterial map={boards} emissive="#ffffff" emissiveMap={boards} emissiveIntensity={0.18} roughness={0.86} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.tarpGreen}>
      <meshLambertMaterial map={green} emissive="#ffffff" emissiveMap={green} emissiveIntensity={0.07} side={DoubleSide} />
    </Solid>
    <Solid pieces={pieces.tarpPlain}>
      <meshLambertMaterial map={tex.plainTarp} emissive="#ffffff" emissiveMap={tex.plainTarp} emissiveIntensity={0.07} side={DoubleSide} />
    </Solid>
    <Solid pieces={bars}>
      <meshStandardMaterial map={tex.bars} vertexColors emissive="#ffffff" emissiveIntensity={0.14} transparent alphaTest={0.2} roughness={0.75} side={DoubleSide} {...grain('plaster', true)} />
    </Solid>
    <Solid pieces={meshes}>
      <meshStandardMaterial map={tex.mesh} vertexColors emissive="#ffffff" emissiveIntensity={0.14} transparent alphaTest={0.15} roughness={0.78} side={DoubleSide} {...grain('plaster', true)} />
    </Solid>
  </>
}
